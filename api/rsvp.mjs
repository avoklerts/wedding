const guestEndpoint = "https://aleksandr-arina-august.argentumgm2.chatgpt.site/api/rsvp";

export default {
  async fetch(request) {
    const reject = (status) => Response.json({ saved: false }, { status });
    if (request.method !== "POST") return reject(405);
    const origin = request.headers.get("Origin");
    if (origin && origin !== new URL(request.url).origin) return reject(403);
    if (request.headers.get("Content-Type")?.split(";")[0] !== "application/json") return reject(415);

    try {
      const result = await fetch(guestEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: await request.text(),
        redirect: "error",
        signal: AbortSignal.timeout(10000)
      });
      if (!result.headers.get("Content-Type")?.includes("application/json")) return reject(502);
      return Response.json(await result.json(), {
        status: result.status,
        headers: { "Cache-Control": "no-store" }
      });
    } catch {
      return reject(502);
    }
  }
};
