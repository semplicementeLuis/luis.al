// Fills the "Progetti" list in site/index.html (between <!-- github:start --> and <!-- github:end -->)
// with public, non-fork repos from GitHub, newest push first. Run by deploy/publish.sh; safe to re-run.
// Baked into the HTML so visitors never hit the GitHub API (no rate limits, no CSP change, works without JS).
import { readFile, writeFile } from "node:fs/promises";

const USER = "semplicementeLuis";
const HIDE = new Set([]);          // repo names to leave out
const NOTES = {};                  // name -> description to use when the repo has none, e.g. { SnowBall: "..." }
const COLORS = { TypeScript: "#3178c6", JavaScript: "#e0b81f", Python: "#3572a5", Rust: "#dea584", Go: "#00add8", HTML: "#e34c26", CSS: "#663399", Swift: "#f05138" };
const MONTHS = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
const FILE = new URL("../site/index.html", import.meta.url);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

const res = await fetch(`https://api.github.com/users/${USER}/repos?sort=pushed&per_page=100`, {
  headers: { accept: "application/vnd.github+json", "user-agent": "luis.al-build" },
});
if (!res.ok) console.error(`[build] GitHub API ${res.status}: keeping the current list`);
const repos = res.ok ? (await res.json()).filter((r) => !r.fork && !r.private && !HIDE.has(r.name)) : null;

const items = (repos ?? []).map((r) => {
  const d = new Date(r.pushed_at);
  const desc = r.description || NOTES[r.name];
  const lang = r.language ? `<i style="--c:${COLORS[r.language] ?? "#999"}"></i>${esc(r.language)} · ` : "";
  return `      <li><a href="${esc(r.html_url)}"><b>${esc(r.name)}</b><small>${lang}${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}</small>` +
    (desc ? `<p>${esc(desc)}</p>` : "") + `</a></li>`;
});

const html = await readFile(FILE, "utf8");
const out = !repos ? html : html.replace(/(<!-- github:start -->)[\s\S]*?(<!-- github:end -->)/, `$1\n${items.join("\n")}\n$2`);
await writeFile(FILE, out);
if (repos) console.log(`[build] ${items.length} repos written`);

// Cache-busting: CSS/JS are cached for a day, so stamp each reference with a hash of the file content.
import { createHash } from "node:crypto";
let page = await readFile(FILE, "utf8");
for (const asset of ["style.css", "sky.js"]) {
  const hash = createHash("sha256").update(await readFile(new URL(`../site/${asset}`, import.meta.url))).digest("hex").slice(0, 10);
  page = page.replace(new RegExp(`/${asset.replace(".", "\\.")}(\\?v=[0-9a-f]+)?"`), `/${asset}?v=${hash}"`);
}
await writeFile(FILE, page);
console.log("[build] asset versions stamped");
