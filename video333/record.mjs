import { createServer } from "node:http";
import { existsSync, readFileSync, renameSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { chromium } from "playwright";

const [dir, outWebm, expectAlice, expectBob] = process.argv.slice(2);
if (!dir || !outWebm || !expectAlice || !expectBob) throw new Error("usage: record.mjs <storybook-dir> <out.webm> <alice-pts> <bob-pts>");

const indexPath = join(dir, "index.json");
if (!existsSync(indexPath)) throw new Error(`no storybook index at ${indexPath}`);
const index = JSON.parse(readFileSync(indexPath, "utf8"));
const entries = Object.values(index.entries ?? {});
const entry = entries.find((e) => String(e.title).includes("ContributorStandings") && e.name === "Compact")
  ?? entries.find((e) => String(e.title).includes("ContributorStandings") && e.name === "Default")
  ?? entries.find((e) => String(e.title).includes("Standings"));
if (!entry) throw new Error(`no standings story; titles: ${entries.map((e) => `${e.title}:${e.name}`).join(", ")}`);
console.log(`story: ${entry.title} / ${entry.name} (${entry.id})`);

const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".woff2": "font/woff2", ".woff": "font/woff", ".map": "application/json", ".txt": "text/plain" };
const server = createServer((req, res) => {
  const path = normalize(join(dir, decodeURIComponent(new URL(req.url, "http://x").pathname)));
  if (!path.startsWith(dir) || !existsSync(path)) { res.writeHead(404); res.end("not found"); return; }
  res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" });
  res.end(readFileSync(path));
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;
const url = `http://127.0.0.1:${port}/iframe.html?id=${encodeURIComponent(entry.id)}&viewMode=story`;
console.log(`recording ${url}`);

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, recordVideo: { dir: join(dir, "..", "video-raw"), size: { width: 1280, height: 800 } } });
const page = await context.newPage();
await page.goto(url, { waitUntil: "networkidle" });
await page.getByText("alice", { exact: true }).waitFor({ timeout: 30000 });
await page.getByText(expectAlice, { exact: true }).waitFor({ timeout: 30000 });
await page.getByText(expectBob, { exact: true }).waitFor({ timeout: 30000 });
await page.waitForTimeout(2500);
const videoPath = await page.video().path();
await context.close();
await browser.close();
server.close();
renameSync(videoPath, outWebm);
console.log(`saved ${outWebm}`);
