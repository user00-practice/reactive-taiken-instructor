# リアクティブWebアプリ体験（講師用リポジトリ）

「リアクティブWebアプリ体験」の教材一式です。同じ仕様の教室チャットアプリを、
①WebSocket版（`reactive_chat/`）と②HTTPポーリング版（`polling_chat/`）の2通りで用意し、
実際に動かして比較する体験です。どちらのアプリも実装済みで、受講者がコードを書く
演習はありません。

このリポジトリは**講師専用**で、`teacher/` フォルダには受講者に見せない内容
（進行シナリオ・ハンドアウト・講師用スライド・サーバー本体）が入っています。

## 仕組み：受講者用リポジトリへの自動同期

```
講師用リポジトリ（このリポジトリ）
      │ main へ push
      ▼
GitHub Actions（.github/workflows/sync-to-student-repo.yml）
      │ teacher/ を除外してコピー
      ▼
受講者用リポジトリ（自動で反映される。手動編集しない）
```

`teacher/` 以外のフォルダを main ブランチに push すると、GitHub Actions が自動的に
受講者用リポジトリへミラーリングします。セットアップ手順は [`SETUP.md`](./SETUP.md) を参照してください。

## フォルダ構成

| フォルダ | 内容 | 受講者用リポジトリへの同期 |
|---|---|---|
| `reactive_chat/` | ①WebSocket版チャット（完成済み、HTML/CSS/JS） | される |
| `polling_chat/` | ②HTTPポーリング版チャット（完成済み、HTML/CSS/JS） | される |
| `teacher/` | 講師専用。両アプリのサーバー本体（`server/`）・進行シナリオ・ハンドアウト・講師用スライド | **されない** |
| `README.md` / `SETUP.md`（この文書） | 講師向けの説明（除外フォルダの中身に言及） | **されない** |
| `STUDENT_README.md` | 受講者用リポジトリの `README.md` として配置される | される（`README.md`にリネームして） |

## サーバーの公開方法（telcation.f5.si）

2つの教室チャットサーバー（`teacher/server/reactive_app.py` と `teacher/server/polling_app.py`）は、
**telcation.f5.si上で授業の前から常時稼働**させておく運用です。教室当日にその場で起動するデモは行いません。

| | ①WebSocket版 | ②ポーリング版 |
|---|---|---|
| 外部公開URL | `https://telcation.f5.si/reactive-chat/` | `https://telcation.f5.si/polling-chat/` |
| 内部待受ポート | `127.0.0.1:5200` | `127.0.0.1:5201` |
| nginx設定例 | [`nginx_reactive-chat.conf`](./teacher/server/nginx_reactive-chat.conf) | [`nginx_polling-chat.conf`](./teacher/server/nginx_polling-chat.conf) |
| systemdユニット例 | [`reactive-chat.service`](./teacher/server/reactive-chat.service) | [`polling-chat.service`](./teacher/server/polling-chat.service) |

- ①はWebSocket(wss)のリバースプロキシ設定が必要（既存nginxで他サービスの実績あり）
- ②は通常のHTTPプロキシのみで済む（Upgrade/Connectionヘッダ不要）

## 動作確認環境

- Python 3.12（Flask 3.0.3 / Flask-SocketIO 5.3.6。ポーリング版はFlaskのみで動作）
- フロントエンドはどちらもバニラJS（CDN読み込み、ビルド不要）
- 受講者側はサーバーアドレスの入力不要（両アプリの`main.js`に`https://telcation.f5.si`を固定で埋め込み済み）
