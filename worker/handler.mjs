function json(status, data) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

const drinkOptions = ["Шампанское", "Красное вино", "Белое вино", "Коньяк", "Виски", "Водка", "Безалкогольные напитки"];
const wines = ["Красное вино", "Белое вино"];
const sweetness = ["сухое", "полусладкое", "сладкое"];
function guestAnswers(data) {
  const yesNo = ["yes", "no"];
  if (data.version === undefined && yesNo.includes(data.attendance)) {
    return [data.attendance, null, null, null, null];
  }
  if (data.version !== 2 || !["solo", "together", "no"].includes(data.party)) return null;
  const companions = typeof data.companions === "string" ? data.companions.trim() : "";
  if ((data.party === "together") !== Boolean(companions) || companions.length > 300) return null;
  if (!Array.isArray(data.drinks) || data.drinks.length > drinkOptions.length ||
      data.drinks.some(drink => !drinkOptions.includes(drink))) return null;
  const styles = data.wineStyles ?? {};
  if (typeof styles !== "object" || Array.isArray(styles)) return null;
  for (const [wine, choices] of Object.entries(styles)) {
    if (!wines.includes(wine) || !data.drinks.includes(wine) || !Array.isArray(choices) ||
        choices.length > sweetness.length || choices.some(choice => !sweetness.includes(choice))) return null;
  }
  if (data.party === "no") {
    if (data.drinks.length || data.lodging != null || data.transfer != null) return null;
    return ["no", null, null, null, null];
  }
  if (!yesNo.includes(data.lodging) || !yesNo.includes(data.transfer)) return null;
  const drinks = drinkOptions.filter(drink => data.drinks.includes(drink)).map(drink => {
    const choices = sweetness.filter(choice => styles[drink]?.includes(choice));
    return choices.length ? drink + " (" + choices.join(", ") + ")" : drink;
  });
  return ["yes", companions, drinks.join(", "), data.lodging, data.transfer];
}

function telegramMessage(row) {
  const lines = ["Свадьба Александра и Арины · Новая анкета", "", "Гость: " + row.guest_name,
    "Присутствие: " + (row.attendance === "yes" ? "придёт" : "не придёт")];
  if (row.attendance === "yes" && row.companions !== null) {
    lines.push("Спутники: " + (row.companions || "без спутников"));
    lines.push("Напитки: " + (row.drinks || "не выбраны"));
    lines.push("Размещение: " + (row.lodging === "yes" ? "нужно" : "не нужно"));
    lines.push("Трансфер: " + (row.transfer === "yes" ? "нужен" : "не нужен"));
  }
  return lines.join("\n");
}

async function deliverPending(env) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return;
  for (let i = 0; i < 5; i++) {
    // Reserve a due response atomically so concurrent requests cannot both send it.
    const row = await env.DB.prepare(
      "UPDATE guest_responses SET telegram_retry_at = unixepoch() + 90 WHERE submission_id = " +
      "(SELECT submission_id FROM guest_responses WHERE telegram_retry_at <= unixepoch() " +
      "ORDER BY telegram_retry_at, submitted_at LIMIT 1) RETURNING *"
    ).first();
    if (!row) return;
    let response;
    try {
      response = await fetch("https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/sendMessage", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: telegramMessage(row) }),
        signal: AbortSignal.timeout(6000)
      });
    } catch { return; }
    const result = await response.json().catch(() => null);
    if (!response.ok || !result?.ok) {
      const delay = Math.max(90, Number(result?.parameters?.retry_after) || 0);
      await env.DB.prepare("UPDATE guest_responses SET telegram_retry_at = unixepoch() + ? WHERE submission_id = ?")
        .bind(delay, row.submission_id).run();
      return;
    }
    await env.DB.prepare("UPDATE guest_responses SET telegram_retry_at = NULL WHERE submission_id = ?")
      .bind(row.submission_id).run();
  }
}

async function saveResponse(request, env, ctx) {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST" } });
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) return json(403, { saved: false });
  if (request.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json") {
    return json(415, { saved: false });
  }
  let data;
  try { data = await request.json(); } catch { return json(400, { saved: false }); }
  const name = typeof data?.name === "string" ? data.name.trim() : "";
  if (!name || name.length > 160 ||
      typeof data.id !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(data.id)) {
    return json(422, { saved: false });
  }
  const answers = guestAnswers(data);
  if (!answers) return json(422, { saved: false });
  try {
    const insert = await env.DB.prepare(
      "INSERT INTO guest_responses (submission_id, guest_name, attendance, companions, drinks, lodging, transfer, telegram_retry_at) VALUES (?, ?, ?, ?, ?, ?, ?, unixepoch()) ON CONFLICT(submission_id) DO NOTHING"
    ).bind(data.id, name, ...answers).run();
    if (insert.meta.changes === 0) {
      const previous = await env.DB.prepare(
        "SELECT guest_name, attendance, companions, drinks, lodging, transfer FROM guest_responses WHERE submission_id = ?"
      ).bind(data.id).first();
      const columns = ["attendance", "companions", "drinks", "lodging", "transfer"];
      if (previous?.guest_name !== name || columns.some((column, i) => previous[column] !== answers[i])) {
        return json(409, { saved: false });
      }
    }
    const delivery = await env.DB.prepare(
      "SELECT telegram_retry_at IS NULL AS delivered FROM guest_responses WHERE submission_id = ?"
    ).bind(data.id).first();
    if (!delivery.delivered) ctx.waitUntil(deliverPending(env));
    return json(200, { saved: true, telegramDelivered: Boolean(delivery.delivered) });
  } catch {
    return json(503, { saved: false });
  }
}

function serveAudio(request, file, headers) {
  const encoded = file.bytes;
  const size = encoded.length / 4 * 3 - (encoded.endsWith("==") ? 2 : encoded.endsWith("=") ? 1 : 0);
  headers["Accept-Ranges"] = "bytes";
  headers["Content-Length"] = String(size);
  if (request.method === "HEAD") return new Response(null, { headers });
  let first = 0, last = size - 1;
  const range = /^bytes=(\d*)-(\d*)$/i.exec(request.headers.get("Range") || "");
  const partial = range && (range[1] || range[2]);
  if (partial) {
    first = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    if (range[1] && range[2]) last = Math.min(last, Number(range[2]));
    if (first > last) {
      headers["Content-Range"] = "bytes */" + size;
      headers["Content-Length"] = "0";
      return new Response(null, { status: 416, headers });
    }
    headers["Content-Range"] = `bytes ${first}-${last}/${size}`;
    headers["Content-Length"] = String(last - first + 1);
  }
  const block = Math.floor(first / 3);
  const decoded = atob(encoded.slice(block * 4, Math.ceil((last + 1) / 3) * 4));
  const start = first % 3;
  const bytes = new Uint8Array(last - first + 1);
  for (let i = 0; i < bytes.length; i++) bytes[i] = decoded.charCodeAt(start + i);
  return new Response(bytes, { status: partial ? 206 : 200, headers });
}

export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname;
    if (path === "/api/rsvp") return saveResponse(request, env, ctx);
    if (request.method === "GET" && (path === "/" || path === "/index.html")) ctx.waitUntil(deliverPending(env));
    if (!["GET", "HEAD"].includes(request.method)) return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
    const file = siteFiles[path === "/" ? "/index.html" : path];
    if (!file) return new Response("Страница не найдена", { status: 404 });
    const headers = { "Content-Type": file.type, "Cache-Control": "private, no-cache", ETag: file.etag };
    if (request.headers.get("If-None-Match") === file.etag) return new Response(null, { status: 304, headers });
    if (file.type.startsWith("audio/")) return serveAudio(request, file, headers);
    const bytes = request.method === "HEAD" ? null : Uint8Array.from(atob(file.bytes), char => char.charCodeAt(0));
    return new Response(bytes, { headers });
  }
};
