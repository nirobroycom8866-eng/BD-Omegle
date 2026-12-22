const express = require("express");
const http = require("http");
const helmet = require("helmet");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: false } });

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.static("public"));

const waiting = [];
const partners = new Map();
const reports = [];
const messageTimes = new Map();
const blockedPairs = new Set();

function pairKey(a, b) { return [a, b].sort().join(":"); }

function removeFromQueue(id) {
  const i = waiting.indexOf(id);
  if (i !== -1) waiting.splice(i, 1);
}

function disconnectPair(id, notify = true) {
  const other = partners.get(id);
  partners.delete(id);
  if (other) {
    partners.delete(other);
    const peer = io.sockets.sockets.get(other);
    if (peer && notify) peer.emit("partner-left");
  }
  removeFromQueue(id);
  return other;
}

function findPartner(socket) {
  removeFromQueue(socket.id);
  for (let i = 0; i < waiting.length; i++) {
    const candidateId = waiting[i];
    const candidate = io.sockets.sockets.get(candidateId);
    if (!candidate || candidateId === socket.id) {
      waiting.splice(i--, 1);
      continue;
    }
    if (blockedPairs.has(pairKey(socket.id, candidateId))) continue;
    waiting.splice(i, 1);
    partners.set(socket.id, candidateId);
    partners.set(candidateId, socket.id);
    socket.emit("matched");
    candidate.emit("matched");
    return;
  }
  waiting.push(socket.id);
  socket.emit("searching");
}

io.on("connection", (socket) => {
  let acceptedAgeGate = false;

  socket.on("age-confirm", (confirmed) => {
    if (confirmed !== true) {
      socket.emit("age-required");
      return;
    }
    acceptedAgeGate = true;
    socket.emit("ready");
  });

  socket.on("find", () => {
    if (!acceptedAgeGate) return socket.emit("age-required");
    disconnectPair(socket.id);
    findPartner(socket);
  });

  socket.on("message", (raw) => {
    if (!acceptedAgeGate) return;
    const other = partners.get(socket.id);
    if (!other || typeof raw !== "string") return;
    const message = raw.trim();
    if (!message || message.length > 500) return;
    const now = Date.now();
    const previous = messageTimes.get(socket.id) || 0;
    if (now - previous < 700) return socket.emit("slow-down");
    messageTimes.set(socket.id, now);
    const peer = io.sockets.sockets.get(other);
    if (peer) peer.emit("message", { text: message, from: "stranger" });
  });

  socket.on("next", () => {
    disconnectPair(socket.id);
    if (acceptedAgeGate) findPartner(socket);
  });

  socket.on("report", (reason) => {
    const other = partners.get(socket.id);
    if (!other) return;
    reports.push({ reporter: socket.id, reported: other, reason: String(reason || "Other").slice(0, 80), at: new Date().toISOString() });
    // End the conversation immediately. Production: persist reports securely and review them.
    disconnectPair(socket.id);
    socket.emit("report-received");
  });

  socket.on("block", () => {
    const other = partners.get(socket.id);
    if (!other) return;
    blockedPairs.add(pairKey(socket.id, other));
    disconnectPair(socket.id);
    socket.emit("blocked");
  });

  socket.on("disconnect", () => disconnectPair(socket.id));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`BD OMEGLE running on http://localhost:${PORT}`));