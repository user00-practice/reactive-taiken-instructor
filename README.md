# リアクティブWebアプリ体験（講師用リポジトリ）

「リアクティブWebアプリ体験」の教材一式です。このリポジトリは**講師専用**で、`answer/`・`teacher/` フォルダには
受講者に見せない内容（模範解答・進行シナリオ・スライド）が入っています。

## 仕組み：受講者用リポジトリへの自動同期

```
講師用リポジトリ（このリポジトリ）
      │ main へ push
      ▼
GitHub Actions（.github/workflows/sync-to-student-repo.yml）
      │ answer/ と teacher/ を除外してコピー
      ▼
受講者用リポジトリ（自動で反映される。手動編集しない）
```

`answer/`・`teacher/` 以外のフォルダを main ブランチに push すると、GitHub Actions が自動的に
受講者用リポジトリへミラーリングします。セットアップ手順は [`SETUP.md`](./SETUP.md) を参照してください。

## フォルダ構成

| フォルダ | 内容 | 受講者用リポジトリへの同期 |
|---|---|---|
| `student_start/` | 受講者が実装するスターターアプリ（HTML/CSS/JS） | される |
| `answer/` | 講師専用。模範解答（main_solved.js） | **されない** |
| `teacher/` | 講師専用。教室チャットサーバー（`server/`）・進行シナリオ・ハンドアウト・講師用スライド | **されない** |
| `README.md` / `SETUP.md`（この文書） | 講師向けの説明（除外フォルダの中身に言及） | **されない** |
| `STUDENT_README.md` | 受講者用リポジトリの `README.md` として配置される | される（`README.md`にリネームして） |

## サーバーの公開方法（telcation.f5.si）

教室チャットサーバー（`teacher/server/app.py`）は、**telcation.f5.si上で授業の前から常時稼働**させておく運用です。
教室当日にその場で起動するデモは行いません。

- 外部公開URL: `https://telcation.f5.si/reactive-chat/`
- Flaskアプリ自体は `127.0.0.1:5001` でのみ待ち受け、nginxのリバースプロキシ経由で公開する
  （設定例: [`teacher/server/nginx_reactive-chat.conf`](./teacher/server/nginx_reactive-chat.conf)）
- 既存のnginxでWebSocket(wss)プロキシの実績があるため、設定は新規追加のみで済む想定
- 常時稼働には systemd サービス化を推奨
  （テンプレート: [`teacher/server/reactive-chat.service`](./teacher/server/reactive-chat.service)）

## 動作確認環境

- Python 3.12（Flask 3.0.3 / Flask-SocketIO 5.3.6）
- フロントエンドはバニラJS + Socket.IOクライアント（CDN読み込み、ビルド不要）
- 受講者側はサーバーアドレスの入力不要（`student_start/main.js` に `https://telcation.f5.si` を固定で埋め込み済み）
