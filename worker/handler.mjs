function json(status, data) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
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
  if (!name || name.length > 160 || !["yes", "no"].includes(data?.attendance) ||
      typeof data.id !== "string" || !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(data.id)) {
    return json(422, { saved: false });
  }
  try {
    const insert = await env.DB.prepare(
      "INSERT INTO guest_responses (submission_id, guest_name, attendance) VALUES (?, ?, ?) ON CONFLICT(submission_id) DO NOTHING"
    ).bind(data.id, name, data.attendance).run();
    if (insert.meta.changes === 0) {
      const previous = await env.DB.prepare(
        "SELECT guest_name, attendance FROM guest_responses WHERE submission_id = ?"
      ).bind(data.id).first();
      if (previous?.guest_name !== name || previous?.attendance !== data.attendance) {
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
