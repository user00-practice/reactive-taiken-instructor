// ============================================================
// リアクティブWebアプリ体験 - 教室チャット（受講者用スターターコード）
// ============================================================
// このファイルには TODO 1〜3 の3箇所の空欄があります。
// ハンドアウトの指示に従って、上から順に実装してください。
//
// ポイント：WebSocketでは「サーバーから来たイベントをきっかけに
// 画面を書き換える」処理を書きます。これが「リアクティブ（反応的）」
// と呼ばれる理由です。ページの再読み込みは一切発生しません。
// ============================================================

// 教室チャットサーバーは telcation.f5.si 上で常時稼働しています。
// 自分でアドレスを入力する必要はありません（固定です）。
const SERVER_URL = "https://telcation.f5.si";
const SOCKET_PATH = "/reactive-chat/socket.io";

let socket = null;
let myName = "";

const joinScreen = document.getElementById("join-screen");
const chatScreen = document.getElementById("chat-screen");
const connectionStatus = document.getElementById("connection-status");
const messageList = document.getElementById("message-list");
const onlineUserList = document.getElementById("online-user-list");

// ------------------------------------------------------------
// すでに実装済みの補助関数（自分で書く必要はありません）
// ------------------------------------------------------------

// チャットメッセージを1件、画面に追加する
function appendChatMessage(name, text, time, isSelf) {
  const el = document.createElement("div");
  el.className = "chat-message" + (isSelf ? " self" : "");
  el.innerHTML = `<div class="meta">${name} - ${time}</div><div>${escapeHtml(text)}</div>`;
  messageList.appendChild(el);
  messageList.scrollTop = messageList.scrollHeight;
}

// 「〇〇さんが入室しました」のようなシステムメッセージを画面に追加する
function appendSystemMessage(text, time) {
  const el = document.createElement("div");
  el.className = "system-message";
  el.textContent = `${text} (${time})`;
  messageList.appendChild(el);
  messageList.scrollTop = messageList.scrollHeight;
}

// HTMLとして解釈されると困る文字（<, > など）を無害化する
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// ------------------------------------------------------------
// 「参加する」ボタンが押されたときの処理（実装済み）
// ------------------------------------------------------------
document.getElementById("join-button").addEventListener("click", () => {
  const userName = document.getElementById("user-name").value.trim();

  if (!userName) {
    connectionStatus.textContent = "名前を入力してください。";
    return;
  }
  myName = userName;

  // サーバーに接続する（この時点ではまだチャット画面には切り替えない）
  socket = io(SERVER_URL, { path: SOCKET_PATH });
  connectionStatus.textContent = "接続中...";

  // TODO 1: 接続イベントを受け取る
  // ----------------------------------------------------------
  // socket.on("connect", () => { ... }) を使って、
  // サーバーとの接続が確立したときの処理を書いてください。
  // やること：
  //   1. socket.emit("join", { name: myName }) を送信して
  //      サーバーに自分の名前を伝える
  //   2. joinScreen を非表示にし、chatScreen を表示する
  //      （表示切り替えは要素の style.display を使う）
  //
  // ヒント：
  //   joinScreen.style.display = "none";
  //   chatScreen.style.display = "flex";
  //
  // socket.on("connect", () => {
  //   // ここに書く
  // });


  // 接続に失敗したときの処理（実装済み）
  socket.on("connect_error", () => {
    connectionStatus.textContent =
      "接続できませんでした。ネットワーク状況を確認するか、講師に声をかけてください。";
  });
});

// ------------------------------------------------------------
// TODO 2: サーバーから届いた「新しいメッセージ」を受け取る
// ------------------------------------------------------------
// サーバー側は、誰かがメッセージを送るたびに
//   emit("new_message", { name, text, time })
// を全員に送ってきます（自分のメッセージも含まれます）。
//
// やること：
//   socket.on("new_message", (data) => { ... }) を使って、
//   appendChatMessage(name, text, time, isSelf) を呼び出してください。
//   isSelf は「自分自身が送ったメッセージかどうか」を表す真偽値です
//   （data.name === myName で判定できます。自分のメッセージは
//   吹き出しの色を変えて右寄せにするために使います）。
//
// 注意：この socket.on は「参加する」ボタンの外（すぐ実行される場所）
// に書くとエラーになります。socket 変数は参加後に作られるため、
// TODO 1 の中（socket.on("connect", ...) のブロック内）に
// まとめて書くのがおすすめです。


// ------------------------------------------------------------
// メッセージ送信フォームの処理（実装済み）
// ------------------------------------------------------------
document.getElementById("message-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = document.getElementById("message-input");
  const text = input.value.trim();
  if (!text || !socket) return;

  socket.emit("chat_message", { text });
  input.value = "";
});

// ------------------------------------------------------------
// TODO 3（応用）: 入退室通知とオンライン人数の反映
// ------------------------------------------------------------
// サーバーは以下の2種類のイベントも送ってきます。
//
//   1. "system_message"  … { text, time }
//      例:「田中太郎さんが入室しました」
//      → appendSystemMessage(text, time) を呼び出す
//
//   2. "user_list_updated" … { users: ["田中太郎", "鈴木花子", ...] }
//      → onlineUserList.textContent に、users を
//        カンマ区切りで結合した文字列をセットする
//        （例: users.join("、")）
//        誰もいない場合は "(まだ誰もいません)" のままでOK
//
// この2つも TODO 1 の socket.on("connect", ...) ブロックの中で
// 登録してください。演習3は時間に余裕があれば実装する応用パートです。
