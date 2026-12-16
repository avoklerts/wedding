import { appendFile, readFile } from "node:fs/promises";
import path from "node:path";

const endpoint = "https://wedding-red-one.vercel.app/api/rsvp";

async function readLines(file) {
  try {
    return (await readFile(file, "utf8")).split("\n").filter(Boolean);
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

export function createDeliveryQueue(dataFile) {
  const receipts = path.join(path.dirname(dataFile), "telegram-delivered.ids");
  let running = false;
  return async function deliver() {
    if (running) return;
    running = true;
    try {
      const delivered = new Set(await readLines(receipts));
      for (const line of await readLines(dataFile)) {
        const { id, version, name, party, companions, drinks, wineStyles, lodging, transfer } = JSON.parse(line);
        if (delivered.has(id)) continue;
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, version, name, party, companions, drinks, wineStyles, lodging, transfer }),
          redirect: "error",
          signal: AbortSignal.timeout(15_000)
        });
        if (!response.ok) {
          console.error("RSVP relay returned HTTP", response.status);
          if (response.status === 429 || response.status >= 500) break;
          continue;
        }
        const result = await response.json();
        if (result.saved && result.telegramDelivered === true) {
          await appendFile(receipts, id + "\n", { mode: 0o600 });
          delivered.add(id);
        }
      }
    } catch (error) {
      console.error("RSVP delivery will retry:", error.name);
    } finally {
      running = false;
    }
  };
}
