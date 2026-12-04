// Scratch before/after recorder for the slop-320 static 404 brand fix.
// Runs only inside GitHub Actions on the fork's slot/slop-320-video branch.
import { createServer } from "node:http";
import { readFileSync, existsSync, mkdirSync, renameSync } from "node:fs";
import { join, extname } from "node:path";
import { chromium } from "playwright";

const baseDir = process.env.BASE_DIR;
const fixedDir = process.env.FIXED_DIR;
const outDir = process.env.VIDEO_OUT ?? "videos-raw";
mkdirSync(outDir, { recursive: true });

const types = { ".html": "text/html", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml" };

function serve(dir, port) {
  const server = createServer((req, res) => {
    const path = new URL(req.url, "http://localhost").pathname;
    const file = join(dir, path);
    if (path !== "/" && existsSync(file) && extname(path) !== "") {
      res.writeHead(200, { "content-type": types[extname(path)] ?? "application/octet-stream" });
      res.end(readFileSync(file));
      return;
    }
    res.writeHead(404, { "content-type": "text/html" });
    res.end(readFileSync(join(dir, "404.html")));
  });
  return new Promise((resolve) => server.listen(port, "127.0.0.1", () => resolve(server)));
}

const facts = [];

async function record(browser, label, visits) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: outDir, size: { width: 1280, height: 800 } },
  });
  const page = await context.newPage();
  for (const { url, expected } of visits) {
    const response = await page.goto(url, { waitUntil: "load" });
    await page.waitForTimeout(1200);
    const brand = await page.locator(".not-found-brand span").textContent();
    facts.push({ label, url, status: response.status(), brand, expected });
    if (brand !== expected) throw new Error(`${label}: ${url} brand=${brand} expected=${expected}`);
    await page.evaluate(() => {
      const el = document.querySelector(".not-found-brand");
      el.style.outline = "3px solid #e8b34b";
      el.style.outlineOffset = "6px";
    });
    await page.waitForTimeout(1800);
  }
  const videoPath = await page.video().path();
  await context.close();
  renameSync(videoPath, join(outDir, `${label}.webm`));
}

const baseServer = await serve(baseDir, 4173);
const fixedServer = await serve(fixedDir, 4174);
const browser = await chromium.launch({
  args: ["--host-resolver-rules=MAP slop.tech 127.0.0.1,MAP www.slop.tech 127.0.0.1,MAP slop.cash 127.0.0.1"],
});
try {
  await record(browser, "slop-320-before", [
    { url: "http://slop.tech:4173/does-not-exist", expected: "slop.cash" },
  ]);
  await record(browser, "slop-320-after", [
    { url: "http://slop.tech:4174/does-not-exist", expected: "slop.tech" },
    { url: "http://slop.cash:4174/does-not-exist", expected: "slop.cash" },
  ]);
} finally {
  await browser.close();
  baseServer.close();
  fixedServer.close();
}
console.log(JSON.stringify(facts, null, 2));
