// ============================================================
// リアクティブWebアプリ体験 - 教室チャット（HTTPポーリング版）
// ============================================================
// reactive_chat/main.js（WebSocket版）と同じ仕様のチャットを、
// 昔ながらの「リクエスト・レスポンス」だけで作るとどうなるかを
// 見せるための比較用コードです。こちらも最初から完成しています。
//
// 仕組み：
//   - メッセージ送信は普通のfetch()のPOST
//   - 新着メッセージは、setIntervalで一定間隔ごとに
//     「新しいのある？」とGETリクエストを送り続けて確認する
//     （＝ポーリング。サーバーからの「知らせにいく」手段は無い）
// ============================================================

const SERVER_URL = "https://telcation.f5.si";
const API_BASE = `${SERVER_URL}/polling-chat/api`;
const POLL_INTERVAL_MS = 1500; // この間隔で「新しいメッセージある？」を聞きに行く

let myName = "";
let lastMessageId = 0;
let pollCount = 0;
let pollTimer = null;

const joinScreen = document.getElementById("join-screen");
const chatScreen = document.getElementById("chat-screen");
const connectionStatus = document.getElementById("connection-status");
const messageList = document.getElementById("message-list");
const onlineUserList = document.getElementById("online-user-list");
const pollCountEl = document.getElementById("poll-count");

function appendChatMessage(name, text, time, isSelf) {
  const el = document.createElement("div");
  el.className = "chat-message" + (isSelf ? " self" : "");
  el.innerHTML = `<div class="meta">${name} - ${time}</div><div>${escapeHtml(text)}</div>`;
  messageList.appendChild(el);
  messageList.scrollTop = messageList.scrollHeight;
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function bumpPollCounter() {
  pollCount += 1;
  pollCountEl.textContent = String(pollCount);
}

// ------------------------------------------------------------
// ポーリング本体：一定間隔で「新しいメッセージある？」を確認しにいく。
// 新しいものが無い回もリクエスト自体は毎回発生している点に注目。
// ------------------------------------------------------------
async function pollForUpdates() {
  try {
    const res = await fetch(`${API_BASE}/messages?since=${lastMessageId}`);
    bumpPollCounter();
    const data = await res.json();

    for (const msg of data.messages) {
      lastMessageId = Math.max(lastMessageId, msg.id);
      appendChatMessage(msg.name, msg.text, msg.time, msg.name === myName);
    }

    onlineUserList.textContent =
      data.users.length > 0 ? data.users.join("、") : "(まだ誰もいません)";
  } catch (err) {
    connectionStatus.textContent = "通信エラーが発生しました。";
  }
}

// ------------------------------------------------------------
// ハートビート：「まだオンラインです」も、こちらから定期的に
// 知らせにいく必要がある（WebSocket版なら接続が切れるまで自動）。
// ------------------------------------------------------------
async function sendHeartbeat() {
  try {
    await fetch(`${API_BASE}/heartbeat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: myName }),
    });
  } catch (err) {
    // ハートビート失敗は致命的ではないので黙って無視する
  }
}

document.getElementById("join-button").addEventListener("click", () => {
  const userName = document.getElementById("user-name").value.trim();
  if (!userName) {
    connectionStatus.textContent = "名前を入力してください。";
    return;
  }
  myName = userName;

  joinScreen.style.display = "none";
  chatScreen.style.display = "flex";

  sendHeartbeat();
  pollForUpdates();

  // 以降、ずっとこの間隔でポーリングし続ける
  pollTimer = setInterval(() => {
    pollForUpdates();
    sendHeartbeat();
  }, POLL_INTERVAL_MS);
});

document.getElementById("message-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("message-input");
  const text = input.value.trim();
  if (!text) return;

  await fetch(`${API_BASE}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: myName, text }),
  });
  input.value = "";

  // 送信してもすぐには画面に反映されない（次のポーリングまで待つ）のが
  // このやり方の特徴。ここではあえて即時追加せず、ポーリングに任せている。
});
