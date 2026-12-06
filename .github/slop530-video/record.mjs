import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { extname, join } from "node:path";
import { chromium } from "playwright";

const distDir = process.argv[2];
const servedFile = process.argv[3];
const outDir = process.argv[4];
const label = process.argv[5] ?? "run";
const served = readFileSync(servedFile, "utf8");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".ico": "image/x-icon", ".txt": "text/plain", ".md": "text/markdown" };
const server = createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  const file = join(distDir, url.pathname);
  if (url.pathname !== "/" && existsSync(file) && extname(file)) {
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" });
    res.end(readFileSync(file));
    return;
  }
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(served);
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const port = server.address().port;
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, recordVideo: { dir: outDir, size: { width: 1280, height: 800 } } });
const page = await context.newPage();
const pageErrors = [];
page.on("pageerror", (error) => pageErrors.push(String(error)));
await page.addInitScript(() => {
  const fixed = Date.parse("2026-12-07T12:00:00Z");
  const RealDate = Date;
  class FixedDate extends RealDate {
    constructor(...args) {
      super(...(args.length > 0 ? args : [fixed]));
    }
    static now() {
      return fixed;
    }
  }
  globalThis.Date = FixedDate;
});
await page.route("**/api/v1/projects", (route) => route.fulfill({ status: 503, contentType: "text/plain", body: "registry unavailable" }));
await page.route("**/data/project-registry.json", (route) => route.fulfill({ status: 503, contentType: "text/plain", body: "registry unavailable" }));
await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "load" });
await page.getByText("Projects are unavailable").first().waitFor({ timeout: 60000 });
await page.waitForTimeout(4000);
await page.screenshot({ path: join(outDir, `${label}-top.png`) });
const noticePresent = (await page.getByText("Entries close 11 December").count()) > 0;
const unavailablePresent = (await page.getByText("Projects are unavailable").count()) > 0;
await page.mouse.wheel(0, 600);
await page.waitForTimeout(2000);
await page.mouse.wheel(0, -600);
await page.waitForTimeout(1500);
console.log(JSON.stringify({ label, unavailablePresent, noticePresent, pageErrors: pageErrors.length }));
await context.close();
await browser.close();
server.close();
console.log("recorded");
