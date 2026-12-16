import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createDeliveryQueue } from "./telegram-queue.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(__dirname, "..", "data", "rsvps.jsonl");
const PORT = Number(process.env.PORT || 4314);
const HOST = "127.0.0.1";
const MAX = 16_384;
const deliver = createDeliveryQueue(DATA);

function send(res, code, body) {
  const raw = JSON.stringify(body);
  res.writeHead(code, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(raw),
  });
  res.end(raw);
}

function isStr(v, max = 300) {
  return typeof v === "string" && v.length <= max;
}

function valid(body) {
  if (!body || typeof body !== "object") return false;
  if (!isStr(body.id, 80) || !isStr(body.name, 160) || !body.name.trim()) return false;
  if (!["solo", "together", "no"].includes(body.party)) return false;
  if (!isStr(body.companions ?? "", 300)) return false;
  if (body.party === "together" && !String(body.companions || "").trim()) return false;
  if (body.party !== "no") {
    if (!["yes", "no"].includes(body.lodging)) return false;
    if (!["yes", "no"].includes(body.transfer)) return false;
    if (!Array.isArray(body.drinks)) return false;
    if (body.drinks.length > 20 || body.drinks.some((d) => !isStr(d, 80))) return false;
  }
  return true;
}

const server = http.createServer(async (req, res) => {
  if (req.method !== "POST" || req.url !== "/api/rsvp") {
    return send(res, 404, { error: "not_found" });
  }
  const chunks = [];
  let size = 0;
  try {
    for await (const chunk of req) {
      size += chunk.length;
      if (size > MAX) return send(res, 413, { error: "too_large" });
      chunks.push(chunk);
    }
    const body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!valid(body)) return send(res, 400, { error: "invalid" });
    const row = {
      ...body,
      name: body.name.trim(),
      companions: String(body.companions || "").trim(),
      receivedAt: new Date().toISOString(),
      ip: req.headers["x-real-ip"] || req.socket.remoteAddress || "",
    };
    fs.mkdirSync(path.dirname(DATA), { recursive: true });
    fs.appendFileSync(DATA, JSON.stringify(row) + "\n", { mode: 0o640 });
    void deliver();
    return send(res, 200, { saved: true });
  } catch {
    return send(res, 400, { error: "bad_request" });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`rsvp listening on ${HOST}:${PORT}`);
  void deliver();
  setInterval(deliver, 60_000).unref();
});
