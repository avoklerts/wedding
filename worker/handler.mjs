function json(status, data) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

const drinkOptions = ["Шампанское", "Красное вино", "Белое вино", "Коньяк", "Виски", "Водка", "Безалкогольные напитки"];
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
  if (data.party === "no") {
    if (data.drinks.length || data.lodging != null || data.transfer != null) return null;
    return ["no", null, null, null, null];
  }
  if (!yesNo.includes(data.lodging) || !yesNo.includes(data.transfer)) return null;
  return ["yes", companions, drinkOptions.filter(drink => data.drinks.includes(drink)).join(", "), data.lodging, data.transfer];
}

async function saveResponse(request, env) {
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
      "INSERT INTO guest_responses (submission_id, guest_name, attendance, companions, drinks, lodging, transfer) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(submission_id) DO NOTHING"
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
    return json(200, { saved: true });
  } catch {
    return json(503, { saved: false });
  }
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === "/api/rsvp") return saveResponse(request, env);
    if (!["GET", "HEAD"].includes(request.method)) return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
    const file = siteFiles[path === "/" ? "/index.html" : path];
    if (!file) return new Response("Страница не найдена", { status: 404 });
    const headers = { "Content-Type": file.type, "Cache-Control": "private, no-cache", ETag: file.etag };
    if (request.headers.get("If-None-Match") === file.etag) return new Response(null, { status: 304, headers });
    const bytes = request.method === "HEAD" ? null : Uint8Array.from(atob(file.bytes), char => char.charCodeAt(0));
    return new Response(bytes, { headers });
  }
};
