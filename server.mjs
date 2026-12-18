// Tiny static server for luis.al, behind the Cloudflare tunnel (Cloudflare does TLS + compression).
// No dependencies; files are read per request, so publishing is just copying site/ — no restart.
// The one dynamic part is /chess2/api/ (rooms.mjs): rooms for playing Chess 2 with a friend, kept in memory.
import { createServer } from "node:http";
import { readFileSync, statSync } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { createRooms } from "./rooms.mjs";

const ROOT = resolve(process.env.SITE_DIR ?? new URL("./site", import.meta.url).pathname);
const PORT = Number(process.env.PORT ?? 8446);
const HOST = process.env.HOST ?? "127.0.0.1";

const TYPES = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
  ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".json": "application/json",
};
const SECURITY = {
  "content-security-policy":
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; " +
    "font-src https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
  "strict-transport-security": "max-age=31536000",
};

async function file(path) {
  try { const s = await stat(path); return s.isFile() ? path : s.isDirectory() ? file(join(path, "index.html")) : null; }
  catch { return null; }
}

// The rooms check every move with the same engine the page uses; a newly published engine serves the rooms opened after it.
const ENGINE = join(ROOT, "chess2", "engine.js");
let engine = null, stamp = 0;
const rooms = createRooms(() => {
  const t = statSync(ENGINE).mtimeMs;
  if (t !== stamp) { engine = new Function(`${readFileSync(ENGINE, "utf8")}\nreturn Engine;`)(); stamp = t; }
  return engine;
});

createServer(async (req, res) => {
  if (await rooms.handle(req, res, (req.url ?? "").split("?")[0], SECURITY)) return;
  if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405, { allow: "GET, HEAD" }).end(); return; }
  if ((req.headers.host ?? "").startsWith("www.")) {
    res.writeHead(301, { location: `https://luis.al${req.url}` }).end(); return;
  }
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url ?? "/", "http://x").pathname); }
  catch { res.writeHead(400).end(); return; }
  const target = normalize(join(ROOT, pathname));
  const found = target === ROOT || target.startsWith(ROOT + sep) ? await file(target) : null;
  const path = found ?? join(ROOT, "404.html");
  const ext = extname(path);
  const body = await readFile(path).catch(() => Buffer.from("not found"));
  res.writeHead(found ? 200 : 404, {
    ...SECURITY,
    "content-type": TYPES[ext] ?? "application/octet-stream",
    "content-length": body.length,
    // html revalidates so edits show up at once; assets cache for a day at the edge and in browsers
    "cache-control": ext === ".html" ? "public, max-age=0, must-revalidate" : "public, max-age=86400",
  });
  res.end(req.method === "HEAD" ? undefined : body);
}).listen(PORT, HOST, () => console.log(`luis.al on http://${HOST}:${PORT} serving ${ROOT}`));
