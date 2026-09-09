// ============================================================
// リアクティブWebアプリ体験 - 教室チャット（WebSocket版）
// ============================================================
// このファイルは最初から完成しています。実装作業はありません。
// 動かしながら、コード中の解説コメントを読んで「リアクティブな
// 作り方」の仕組みを理解してください。
//
// このあと、同じ仕様をHTTPリクエスト・レスポンス（ポーリング）で
// 作った polling_chat/main.js と見比べます。
// ============================================================

const SERVER_URL = "https://telcation.f5.si";
const SOCKET_PATH = "/reactive-chat/socket.io";

let socket = null;
let myName = "";

const joinScreen = document.getElementById("join-screen");
const chatScreen = document.getElementById("chat-screen");
const connectionStatus = document.getElementById("connection-status");
const messageList = document.getElementById("message-list");
const onlineUserList = document.getElementById("online-user-list");

function appendChatMessage(name, text, time, isSelf) {
  const el = document.createElement("div");
  el.className = "chat-message" + (isSelf ? " self" : "");
  el.innerHTML = `<div class="meta">${name} - ${time}</div><div>${escapeHtml(text)}</div>`;
  messageList.appendChild(el);
  messageList.scrollTop = messageList.scrollHeight;
}

function appendSystemMessage(text, time) {
  const el = document.createElement("div");
  el.className = "system-message";
  el.textContent = `${text} (${time})`;
  messageList.appendChild(el);
  messageList.scrollTop = messageList.scrollHeight;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

document.getElementById("join-button").addEventListener("click", () => {
  const userName = document.getElementById("user-name").value.trim();

  if (!userName) {
    connectionStatus.textContent = "名前を入力してください。";
    return;
  }
  myName = userName;

  socket = io(SERVER_URL, { path: SOCKET_PATH });
  connectionStatus.textContent = "接続中...";

  // ------------------------------------------------------------
  // ポイント①：接続が完了した「瞬間」に、こちらから何も聞きに
  // 行かなくても自動でこの処理が動く（サーバー起点のイベント）
  // ------------------------------------------------------------
  socket.on("connect", () => {
    socket.emit("join", { name: myName });
    joinScreen.style.display = "none";
    chatScreen.style.display = "flex";
  });

  // ------------------------------------------------------------
  // ポイント②：誰かがメッセージを送ると、サーバーが「送ったよ」
  // というイベント（new_message）をこちらに送ってくる。
  // ブラウザ側は定期的に問い合わせたりしていない＝ポーリング不要。
  // ------------------------------------------------------------
  socket.on("new_message", (data) => {
    const isSelf = data.name === myName;
    appendChatMessage(data.name, data.text, data.time, isSelf);
  });

  // ------------------------------------------------------------
  // ポイント③：入退室・オンライン人数の変化も、変化があった
  // 「その瞬間」にサーバーから届く。こちらから確認しに行かない。
  // ------------------------------------------------------------
  socket.on("system_message", (data) => {
    appendSystemMessage(data.text, data.time);
  });

  socket.on("user_list_updated", (data) => {
    onlineUserList.textContent =
      data.users.length > 0 ? data.users.join("、") : "(まだ誰もいません)";
  });

  socket.on("connect_error", () => {
    connectionStatus.textContent =
      "接続できませんでした。ネットワーク状況を確認するか、講師に声をかけてください。";
  });
});

document.getElementById("message-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = document.getElementById("message-input");
  const text = input.value.trim();
  if (!text || !socket) return;

  socket.emit("chat_message", { text });
  input.value = "";
});
