# セットアップ手順（講師用リポジトリ → 受講者用リポジトリ 自動同期）

このリポジトリには GitHub Actions のワークフロー（`.github/workflows/sync-to-student-repo.yml`）が
すでに用意されています。以下の手順で、実際に動くように設定してください。

## 全体像

```
講師用リポジトリ（このリポジトリ）
      │ main へ push
      ▼
GitHub Actions
      │ teacher/ を除外
      ▼
受講者用リポジトリへ自動反映
```

## 手順1：2つのリポジトリをGitHub上に作成する

1. GitHubで新規リポジトリを2つ作成します。
   - 講師用：例）`reactive-taiken-instructor`（**Private** 推奨）
   - 受講者用：例）`reactive-taiken-student`（Public / Private は運用に合わせて選択）
2. 受講者用リポジトリは、**必ず初回コミットを1つ入れた状態で作成する**
   （作成時に **Add a README file** にチェックを入れるのが一番簡単）。
   完全に空（コミット0件）のまま作成すると `main` ブランチ自体が存在せず、
   後述のワークフローが `couldn't find remote ref refs/heads/main` というエラーで確実に失敗する
   （実際に起きた事例あり）。初回コミットさえあれば中身はREADME.mdだけでよく、
   最初の同期実行時にGitHub Actionsが内容を丸ごと上書き・反映する。
3. 講師用リポジトリに、このフォルダの中身一式を push します。

```bash
cd reactive-taiken-instructor
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/<あなたのアカウント>/reactive-taiken-instructor.git
git push -u origin main
```

## 手順2：受講者用リポジトリへの書き込み権限を持つトークンを作る

1. GitHubの **Settings → Developer settings → Personal access tokens → Fine-grained tokens** を開く
2. **Generate new token** をクリック
3. 以下を設定する
   - Token name：`reactive-taiken-student-sync` など分かりやすい名前
   - Expiration：運用に合わせて設定（学期ごとに更新するなら90日など）
   - Repository access：**Only select repositories** → 受講者用リポジトリだけを選択
   - **Permissions** の設定方法（2025年8月のUI変更後、実機で確認済みの手順）：
     Permissionsセクション右上の **+ Add permissions** ボタンを押し、「Repositories」タブから
     **Contents** を選んで追加する。追加されたカードの右側に **Access: Read-only** という
     ドロップダウンが出るので、これを **Read and write** に変更する（初期値のままだと書き込めない）。
     `Metadata`（Required）というカードも自動で追加されるが、これはRead-onlyのままでよい。
     ※GitHubの画面デザインは今後も変わりうるので、固定のボタン名を鵜呑みにせず、
     「Contents権限をRead and writeにする」という目的で探すこと。見つからない場合は、
     利用者が実際に見ている画面のスクリーンショットをもらって案内し直す。
4. **Generate token** を押し、表示されたトークンをコピーしておく

## 手順3：講師用リポジトリにシークレットとして登録する

1. 講師用リポジトリの **Settings → Secrets and variables → Actions** を開く
2. **New repository secret** をクリック
3. Name：`STUDENT_REPO_TOKEN`、Secret：手順2でコピーしたトークンを貼り付け
4. **Add secret** を押す

## 手順4：ワークフローの宛先リポジトリ名を書き換える

`.github/workflows/sync-to-student-repo.yml` の中の次の行を、実際のアカウント名・リポジトリ名に書き換える。

```yaml
repository: YOUR_ACCOUNT/reactive-taiken-student # ← ここを書き換える
```

## 手順5：動作確認

**重要な既知の注意点**：手順1の「初回コミット」（このフォルダの中身一式を最初に1回で push する
コミット）は、ワークフローファイル（`.github/workflows/sync-to-student-repo.yml`）自体を初めて
追加するコミットでもあります。GitHubには、**ワークフローファイルがブランチにまだ存在しない状態で
行われたpush（＝そのワークフローファイル自身を追加する最初のpush）では、Actionsが実行されない
（＝ワークフローファイルが「存在した後」のpushから初めてトリガーされる）**、という広く報告されている
挙動があります。そのため、**手順1のpush直後にActionsタブを見ても、ワークフローが自動的には
実行されていないのが正常**です。慌てず、以下のいずれかの方法で最初の1回だけ手動でキックしてください。

1. push後、Actionsタブの左メニューにワークフロー名（「受講者用リポジトリへ自動同期」）が
   表示されていることを確認する（表示されていれば、GitHubがワークフローファイル自体は認識できている）。
2. ワークフロー名をクリックして専用ページに移動し、右上の **Run workflow** ボタン
   （ブランチ選択つき）から手動実行する（`workflow_dispatch` 設定済みのため）。
   一覧ページ（「All workflows」）のままだとこのボタンは出てこないので注意。
3. これで実行されれば、以降は通常どおり `teacher/` 以外のファイルを含むpushで
   自動的にトリガーされるようになる（ワークフローファイルが既にブランチ上に存在するため）。
4. 受講者用リポジトリを開き、reactive_chat/・polling_chat/ は反映されているのに `teacher/` が
   **存在しないこと**、README.mdが受講者向けの内容（`STUDENT_README.md`の内容）になっていることを
   必ず目視で確認する。
5. 実行ログに「Node.js 20 is deprecated ...」という warning が出ることがあるが、
   これはActionsランナー側の情報メッセージで同期の成否とは無関係。無視してよい。

## 手順6：教室チャットサーバー（2つ）をtelcation.f5.siで常時稼働させる

このリポジトリのGitHub運用（受講者用コードの配布）とは別に、`teacher/server/reactive_app.py`
（①WebSocket版）と `teacher/server/polling_app.py`（②ポーリング版）の**両方**を
**telcation.f5.si 上で授業前から常時稼働** させておく必要があります。
以下は、ローカル（Windows PC）で作業しているこのリポジトリから、telcation.f5.siへ
サーバーの実体を配置していく手順です。

### 6-1. SSHでtelcation.f5.siに接続できることを確認する

他のセルフホストサービスで運用実績があるとのことなので、SSH鍵は設定済みの前提です。
PowerShellから接続できるか確認してください。

```powershell
ssh <ユーザー名>@telcation.f5.si
```

初回接続時はホスト鍵のフィンガープリント確認が出るので `yes` と答える。ログインできたら、
いったん `exit` でローカルに戻ってよい。

```bash
exit
```

### 6-2. サーバー上に配置先ディレクトリを作る

SSHで接続し、アプリを置くディレクトリを作成する（パスは以降の手順で使うので控えておく）。

```powershell
ssh <ユーザー名>@telcation.f5.si
```

```bash
mkdir -p ~/apps/reactive-taiken/teacher/server
exit
```

以降、このディレクトリ（例: `/home/<ユーザー名>/apps/reactive-taiken`）を
`<配置先の絶対パス>` として読み替えてください。`~`はSSHの非対話コマンドや
systemdユニットの中では展開されないことがあるため、`echo ~`等で絶対パスを
確認しておくと安全です。

### 6-3. teacher/server 一式をローカルからscpで転送する

このリポジトリの `teacher/server/` フォルダの中身一式
（`reactive_app.py`・`polling_app.py`・`requirements.txt`・両方のnginx設定例・
両方のsystemdユニット例）を転送する。講師専用リポジトリ全体を転送する必要はない
（`teacher/`の他ファイルまでサーバーに置く必要はないため）。

```powershell
cd C:\Users\keisuke\Documents\reactive-taiken-instructor
scp -r .\teacher\server\* <ユーザー名>@telcation.f5.si:~/apps/reactive-taiken/teacher/server/
```

コードを更新した際は、このscpコマンドを再実行して上書きすればよい
（systemdサービス自体は手順6-4で設定するので、転送後に該当サービスを
`sudo systemctl restart` で反映する）。

### 6-4. 以降はSSH接続した状態でサーバー上で作業する（両アプリ共通のvenvでよい）

```powershell
ssh <ユーザー名>@telcation.f5.si
cd ~/apps/reactive-taiken/teacher/server
```

1. 仮想環境を作って依存パッケージを入れる（`polling_app.py`はFlaskのみで動くが、
   同じvenvを共有してよい）
   ```bash
   python3 -m venv venv
   ./venv/bin/pip install -r requirements.txt
   ```
2. 動作確認のため、まず両方とも手動で一度起動してみる（別々のターミナル、または
   `&`でバックグラウンド起動して確認後Ctrl+Cで停止）
   ```bash
   ./venv/bin/python reactive_app.py
   ```
   `内部待受: http://127.0.0.1:5200/reactive-chat` と表示されればOK。
   ```bash
   ./venv/bin/python polling_app.py
   ```
   `内部待受: http://127.0.0.1:5201/polling-chat` と表示されればOK。
3. 常時稼働のため、両方ともsystemdサービス化する。手順は
   [`teacher/server/reactive-chat.service`](./teacher/server/reactive-chat.service) と
   [`teacher/server/polling-chat.service`](./teacher/server/polling-chat.service) の
   コメントを参照（`<実行ユーザー名>` と `<配置先の絶対パス>` を、手順6-2で確認した
   実際のユーザー名・絶対パスに書き換える）。
4. nginxのリバースプロキシ設定を両方とも追加する。設定例は
   [`teacher/server/nginx_reactive-chat.conf`](./teacher/server/nginx_reactive-chat.conf)（①WebSocket・wss必要）と
   [`teacher/server/nginx_polling-chat.conf`](./teacher/server/nginx_polling-chat.conf)（②通常のHTTPプロキシのみ）を参照。
   telcation.f5.siは他サービスで既にwssプロキシの実績があるとのことなので、①は既存の設定パターン
   （Upgrade/Connectionヘッダの扱いなど）に合わせるのが安全。
   ```bash
   sudo nginx -t
   sudo systemctl reload nginx
   ```
5. 外部から両方とも疎通確認する
   ```bash
   curl -I https://telcation.f5.si/reactive-chat/
   curl -I https://telcation.f5.si/polling-chat/
   ```
   どちらも `HTTP/1.1 200` が返ればOK。ブラウザで `reactive_chat/index.html` と
   `polling_chat/index.html` の両方を開き、実際に名前を入力して参加できることも確認しておく。
6. **授業前日〜当日朝には、必ずこの疎通確認を再度行う**（シナリオの事前準備チェックリスト参照）。

## トラブルシューティング

| 症状 | 主な原因・対処 |
|---|---|
| 初回コミット＆pushしたのにActionsが一切動かない | **既知の挙動**：ワークフローファイル自体を追加した最初のpushではトリガーされないことがある。Actionsタブでワークフロー名が表示されていることを確認し、上記手順5の手動実行（`workflow_dispatch`）で最初の1回をキックする |
| `couldn't find remote ref refs/heads/main`（Checkout student repo の段階） | 受講者用リポジトリにコミットが1つもなく`main`ブランチが存在しない。何かファイルを1つ追加してコミットしてから再実行する |
| Checkout student repo の段階で失敗（上記以外） | `STUDENT_REPO_TOKEN` が未設定、または権限不足。手順2・3を見直す |
| 「除外漏れがないことを確認」で失敗 | `teacher/` 以外の場所に「teacher」を含むファイルができている |
| Actionsタブにワークフロー自体が表示されない／2回目以降のpushでも動かない | (a) `on: push: branches: [main]` と実際のデフォルトブランチ名が一致しているか確認する。(b) リポジトリの **Settings → Actions → General → Actions permissions** で「Disable actions」になっていないか確認する（Organizationのポリシーで制限されている場合がある） |
| 反映されない（緑チェックだが変化なし） | `teacher/` だけを変更して push した可能性が高い（意図通り） |
| 受講者用リポジトリの不要ファイルが消えない／消えすぎる | `rsync --delete` によるミラーリングの仕様。受講者用リポジトリを手動編集しない運用にする |
| `https://telcation.f5.si/reactive-chat/` にアクセスできない | サーバープロセスが落ちていないか `systemctl status reactive-chat.service` で確認。nginxの設定が反映されているか `nginx -t` → `systemctl reload nginx` を再実行 |
| `https://telcation.f5.si/polling-chat/` にアクセスできない | 同様に `systemctl status polling-chat.service` を確認 |
| ページは開けるがチャットが動かない（WebSocketが繋がらない） | ブラウザの開発者ツールでエラーを確認。nginx側のUpgrade/Connectionヘッダ設定（`nginx_reactive-chat.conf`参照）が反映されているか確認 |
| ポーリング版でメッセージが送受信できない（CORSエラー） | `polling_app.py`の`add_cors_headers`が効いているか確認。ブラウザのConsoleに`CORS`関連のエラーが出ていないか確認 |

## 運用上の注意

- 受講者用リポジトリは**手動で直接編集しない**（次回の同期で上書き・削除される）。
- 両アプリとも教材作成時点のもの。配布前に必ずご自身の環境で一度動作確認すること。
