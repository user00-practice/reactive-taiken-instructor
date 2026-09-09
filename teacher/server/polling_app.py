# ============================================================
# 【講師専用】リアクティブWebアプリ体験 - 教室チャット（HTTPポーリング版）
# ============================================================
# reactive_app.py（WebSocket版）と同じ仕様のチャットを、
# 昔ながらの「リクエスト・レスポンス」だけで作るとどうなるかを
# 見せるための比較用サーバーです。
#
# 仕組み：
#   - メッセージ送信は普通のPOSTリクエスト
#   - 新着メッセージの受信は、ブラウザ側が一定間隔（数秒おき）で
#     「新しいのある？」とGETリクエストを送り続ける方式（ポーリング）
#   - サーバーからブラウザへ、こちらから知らせにいく手段は無い
#
# 公開URL: https://telcation.f5.si/polling-chat/
# 内部待受: 127.0.0.1:5201（nginx経由でのみアクセスさせる）
# ============================================================

from flask import Flask, request, jsonify
from datetime import datetime
import time

URL_PREFIX = "/polling-chat"
LISTEN_HOST = "127.0.0.1"
LISTEN_PORT = 5201

# オンライン扱いにする無通信の許容時間（秒）。
# この秒数だけハートビート（生存確認）が途切れたらオフライン扱いにする。
ONLINE_TIMEOUT_SECONDS = 8

app = Flask(__name__)


@app.after_request
def add_cors_headers(response):
    # polling_chat（受講者用アプリ）と同様、受講者はこのファイルをローカルで開く
    # （file:// や別オリジン）ため、CORSを許可しておく必要がある。
    response.headers["Access-Control-Allow-Origin"] = "*"
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type"
    return response

# メッセージ履歴（サーバー再起動で消える簡易実装）
messages = []
next_message_id = 1

# 最後にハートビート（またはメッセージ送信）があった時刻を名前ごとに記録
last_seen = {}


def now_str():
    return datetime.now().strftime("%H:%M:%S")


def online_users():
    cutoff = time.time() - ONLINE_TIMEOUT_SECONDS
    return sorted([name for name, ts in last_seen.items() if ts >= cutoff])


@app.route(f"{URL_PREFIX}/")
@app.route(URL_PREFIX)
def index():
    return "リアクティブWebアプリ体験（ポーリング版）サーバーは稼働中です。"


@app.route(f"{URL_PREFIX}/api/heartbeat", methods=["POST"])
def heartbeat():
    """『まだオンラインです』を伝えるための定期リクエスト（ポーリングの一種）"""
    data = request.get_json(silent=True) or {}
    name = data.get("name", "").strip()
    if name:
        last_seen[name] = time.time()
    return jsonify({"users": online_users()})


@app.route(f"{URL_PREFIX}/api/messages", methods=["GET"])
def get_messages():
    """『新しいメッセージある？』を聞きに行くリクエスト（ポーリング本体）"""
    since = request.args.get("since", default=0, type=int)
    new_messages = [m for m in messages if m["id"] > since]
    return jsonify({"messages": new_messages, "users": online_users()})


@app.route(f"{URL_PREFIX}/api/messages", methods=["POST"])
def post_message():
    """メッセージを送信するリクエスト（こちらは普通のHTTP POSTでよい）"""
    global next_message_id
    data = request.get_json(silent=True) or {}
    name = data.get("name", "名無しさん").strip() or "名無しさん"
    text = data.get("text", "").strip()
    if not text:
        return jsonify({"error": "text is required"}), 400

    message = {"id": next_message_id, "name": name, "text": text, "time": now_str()}
    messages.append(message)
    next_message_id += 1
    last_seen[name] = time.time()

    # 履歴が増えすぎないよう、直近500件に制限（授業1コマ分には十分な量）
    if len(messages) > 500:
        del messages[: len(messages) - 500]

    return jsonify({"ok": True, "message": message})


if __name__ == "__main__":
    print("=" * 60)
    print("リアクティブWebアプリ体験（ポーリング版）サーバーを起動します")
    print(f"内部待受: http://{LISTEN_HOST}:{LISTEN_PORT}{URL_PREFIX}")
    print("外部公開URL（nginx経由）: https://telcation.f5.si/polling-chat/")
    print("=" * 60)
    app.run(host=LISTEN_HOST, port=LISTEN_PORT, debug=False)
