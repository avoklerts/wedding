import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const dist = join(root, "dist");
const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml",
  ".webp": "image/webp", ".jpg": "image/jpeg", ".ico": "image/x-icon", ".png": "image/png", ".ttf": "font/ttf", ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8", ".mp3": "audio/mpeg", ".m4a": "audio/mp4"
};
const entries = await readdir(dist, { withFileTypes: true });
const files = new Set(entries.filter(entry => entry.isFile()).map(entry => entry.name));
files.add("assets/monogram.svg");
files.add("assets/monogram-180.png");
files.add("assets/font-license.txt");
files.add("assets/mulish-license.txt");
files.add("assets/spectral-license.txt");
const bundle = Object.create(null);
for (const name of files) {
  const bytes = await readFile(join(dist, name));
  const ext = extname(name);
  if ([".html", ".js", ".css"].includes(ext)) {
    for (const match of bytes.toString("utf8").matchAll(/\bassets\/[\w.-]+/g)) files.add(match[0]);
  }
  if (!types[ext]) throw new Error("Unknown asset type: " + name);
  bundle["/" + name] = {
    type: types[ext], bytes: bytes.toString("base64"),
    etag: '"' + createHash("sha256").update(bytes).digest("hex").slice(0, 24) + '"'
  };
}
const handler = await readFile(join(root, "worker/handler.mjs"), "utf8");
await mkdir(join(dist, "server"), { recursive: true });
await writeFile(join(dist, "server/index.js"), "const siteFiles = " + JSON.stringify(bundle) + ";\n" + handler);
console.log("Prepared " + files.size + " files and the RSVP handler.");
