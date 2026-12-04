import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { extname, join } from "node:path";
import { chromium } from "playwright";

const distDir = process.argv[2];
const servedFile = process.argv[3];
const outDir = process.argv[4];
const served = readFileSync(servedFile, "utf8");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".ico": "image/x-icon" };
const server = createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  if (url.pathname === "/secure-your-repo" || url.pathname === "/secure-your-repo/") {
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(served);
    return;
  }
  const file = join(distDir, url.pathname);
  if (existsSync(file) && extname(file)) {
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
await page.goto(`http://127.0.0.1:${port}/secure-your-repo`, { waitUntil: "load" });
await page.waitForTimeout(4000);
await page.mouse.wheel(0, 600);
await page.waitForTimeout(2000);
await page.goto(`view-source:http://127.0.0.1:${port}/secure-your-repo`, { waitUntil: "load" });
await page.waitForTimeout(1500);
await page.evaluate(() => window.find("canonical"));
await page.waitForTimeout(3500);
await context.close();
await browser.close();
server.close();
console.log("recorded");
