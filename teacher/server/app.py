# ============================================================
# 【講師専用】リアクティブWebアプリ体験 - 教室内チャットサーバー
# ============================================================
# このサーバーは telcation.f5.si の nginx リバースプロキシ経由で
# https://telcation.f5.si/reactive-chat/ として公開する前提です。
#
# このプロセス自体は講師PC/サーバー上で「授業の前に」起動しておき、
# 常時稼働させておきます（教室当日にその場で起動するデモは行いません）。
# 継続稼働のさせ方は teacher/server/reactive-chat.service（systemdユニット例）
# と SETUP.md を参照してください。
#
# 公開URL・パスの前提:
#   - 外部公開URL: https://telcation.f5.si/reactive-chat/
#   - このFlaskアプリ自体は 127.0.0.1:5001 でのみ待ち受ける
#     （インターネットに直接晒さず、必ずnginx経由でアクセスさせる）
#   - Socket.IOのパスも /reactive-chat/socket.io に合わせてある
#     （nginx側のプロキシ設定は teacher/server/nginx_reactive-chat.conf 参照）
# ============================================================

from flask import Flask
from flask_socketio import SocketIO, emit
from datetime import datetime

# 外部公開時のURLサブパス（nginx側の location と一致させること）
URL_PREFIX = "/reactive-chat"
SOCKET_IO_PATH = f"{URL_PREFIX}/socket.io"

# 内部で待ち受けるポート（nginxからのみアクセスされる想定）
LISTEN_HOST = "127.0.0.1"
LISTEN_PORT = 5001

app = Flask(__name__)
app.config["SECRET_KEY"] = "taiken-reactive-app-demo"  # 体験用のため簡易設定

socketio = SocketIO(
    app,
    cors_allowed_origins="*",
    path=SOCKET_IO_PATH,
    async_mode="threading",  # 教室規模（数十人程度）であれば十分。大規模公開はしない前提
)

# 現在接続中のユーザー名を保持する（キー: セッションID、値: 表示名）
connected_users = {}


def now_str():
    return datetime.now().strftime("%H:%M:%S")


@app.route(f"{URL_PREFIX}/")
@app.route(URL_PREFIX)
def index():
    # 動作確認用ページ（受講者は student_start/index.html を使う。ここは触らなくてよい）
    return "リアクティブWebアプリ体験サーバーは稼働中です。受講者は配布されたページから接続してください。"


@socketio.on("connect")
def handle_connect():
    print(f"[{now_str()}] 新しい接続がありました: {request_sid()}")


@socketio.on("disconnect")
def handle_disconnect():
    sid = request_sid()
    name = connected_users.pop(sid, None)
    if name:
        print(f"[{now_str()}] 退室: {name}")
        emit(
            "system_message",
            {"text": f"{name} さんが退室しました", "time": now_str()},
            broadcast=True,
        )
        emit("user_list_updated", {"users": list(connected_users.values())}, broadcast=True)


@socketio.on("join")
def handle_join(data):
    """受講者が名前を入力して参加したときに呼ばれる"""
    sid = request_sid()
    name = (data or {}).get("name", "名無しさん")
    connected_users[sid] = name
    print(f"[{now_str()}] 入室: {name}")

    emit("system_message", {"text": f"{name} さんとして参加しました", "time": now_str()})
    emit(
        "system_message",
        {"text": f"{name} さんが入室しました", "time": now_str()},
        broadcast=True,
        include_self=False,
    )
    emit("user_list_updated", {"users": list(connected_users.values())}, broadcast=True)


@socketio.on("chat_message")
def handle_chat_message(data):
    """受講者がメッセージを送信したときに呼ばれる"""
    sid = request_sid()
    name = connected_users.get(sid, "名無しさん")
    text = (data or {}).get("text", "")
    if not text.strip():
        return
    print(f"[{now_str()}] {name}: {text}")
    emit(
        "new_message",
        {"name": name, "text": text, "time": now_str()},
        broadcast=True,
    )


def request_sid():
    from flask import request
    return request.sid


if __name__ == "__main__":
    print("=" * 60)
    print("リアクティブWebアプリ体験 - 教室内チャットサーバーを起動します")
    print(f"内部待受: http://{LISTEN_HOST}:{LISTEN_PORT}{URL_PREFIX}")
    print("外部公開URL（nginx経由）: https://telcation.f5.si/reactive-chat/")
    print("このプロセスは授業当日を待たず、事前に起動・常駐させておいてください")
    print("=" * 60)
    socketio.run(app, host=LISTEN_HOST, port=LISTEN_PORT, debug=False, allow_unsafe_werkzeug=True)
