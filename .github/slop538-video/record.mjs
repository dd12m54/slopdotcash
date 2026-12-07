import { createServer } from "node:http";
import { readFileSync, existsSync } from "node:fs";
import { extname, join } from "node:path";
import { chromium } from "playwright";

const distDir = process.argv[2];
const servedFile = process.argv[3];
const dataDir = process.argv[4];
const outDir = process.argv[5];
const label = process.argv[6] ?? "run";
const served = readFileSync(servedFile, "utf8");
const meta = JSON.parse(readFileSync(join(dataDir, "meta.json"), "utf8"));
const projectsBody = readFileSync(join(dataDir, "api-v1-projects.json"), "utf8");
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".ico": "image/x-icon", ".txt": "text/plain", ".md": "text/markdown", ".part": "text/plain; charset=utf-8" };
const placeholder = '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="#777"/></svg>';
const server = createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  if (url.pathname.startsWith("/data/")) {
    const file = join(dataDir, url.pathname.slice(1));
    if (existsSync(file) && extname(file)) {
      res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream" });
      res.end(readFileSync(file));
      return;
    }
    res.writeHead(404, { "content-type": "application/json" });
    res.end(JSON.stringify({ error: "not_found" }));
    return;
  }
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
await page.route("**/api/v1/**", (route) => {
  const url = new URL(route.request().url());
  if (url.pathname === "/api/v1/projects") return route.fulfill({ status: 200, contentType: "application/json", body: projectsBody });
  return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "not_found" }) });
});
await page.route("**/avatars.githubusercontent.com/**", (route) => route.fulfill({ status: 200, contentType: "image/svg+xml", body: placeholder }));
await page.route("**/static.cloudflareinsights.com/**", (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: "" }));
await page.goto(`http://127.0.0.1:${port}/contributors/${meta.absentLogin}`, { waitUntil: "load" });
await page.getByRole("heading", { name: meta.absentLogin, level: 1 }).first().waitFor({ timeout: 60000 });
await page.getByRole("link", { name: `GitHub · @${meta.absentLogin}` }).first().waitFor({ timeout: 60000 });
await page.getByRole("region", { name: "Contributor profile" }).first().waitFor({ timeout: 60000 });
await page.waitForTimeout(6000);
await page.getByRole("region", { name: "Contributor profile" }).first().scrollIntoViewIfNeeded();
await page.waitForTimeout(1500);
await page.screenshot({ path: join(outDir, `${label}-profile.png`) });
const headingPresent = (await page.getByRole("heading", { name: meta.absentLogin, level: 1 }).count()) > 0;
const githubPresent = (await page.getByRole("link", { name: `GitHub · @${meta.absentLogin}` }).count()) > 0;
const pullRequestsHeading = await page.getByRole("heading", { name: "Pull requests" }).count();
const zeroMerged = await page.getByRole("link", { name: "0 Merged", exact: true }).count();
const zeroOpen = await page.getByRole("link", { name: "0 Open", exact: true }).count();
const zeroClosed = await page.getByRole("link", { name: "0 Closed", exact: true }).count();
const zeroTotal = zeroMerged + zeroOpen + zeroClosed;
console.log(JSON.stringify({ label, absentLogin: meta.absentLogin, headingPresent, githubPresent, pullRequestsHeading, zeroMerged, zeroOpen, zeroClosed, zeroTotal, pageErrors: pageErrors.length }));
await context.close();
await browser.close();
server.close();
console.log("recorded");
