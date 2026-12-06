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

const vault = "0x0000000000000000000000000000000000000001";
const bounty = {
  rewardMode: "separate",
  status: "open",
  eligibility: "critical-loss-of-funds",
  amount: { decimals: 6, grossMinor: "50000000000", asset: { kind: "stablecoin", symbol: "USDC" } },
  funding: { state: "verified" },
  capacity: { closesAt: null },
};
const project = (id, name, extra) => ({
  id,
  slug: id,
  name,
  description: `${name} fixture project for the Home security offers recording.`,
  status: "active",
  listingTier: "featured",
  steward: { displayName: "Demo Steward", github: { profileUrl: "https://github.com/demo" } },
  links: { repository: `https://github.com/demo/${id}` },
  repositories: [{ id: `demo/${id}` }],
  reward: { kind: "monthly-pool", monthlyCapMinor: "500000000", monthlyCapDisplay: "$500" },
  rewardAsset: { kind: "stablecoin", network: "base", address: "0x0000000000000000000000000000000000000002", symbol: "USDC", decimals: 6 },
  securityBounty: bounty,
  escrow: { deployments: [{ network: "base", vault }] },
  ...extra,
});
const registry = {
  schemaVersion: "1",
  projects: [
    project("held-bounty-demo", "Held Bounty Demo", { slopbot: { intakeCap: 5 } }),
    project("open-bounty-demo", "Open Bounty Demo", {}),
  ],
  restrictions: [],
};
const mergeRow = (repository, openOutside) => ({
  repository,
  observedAt: "2026-12-07T11:00:00Z",
  lastAttemptFailed: false,
  lastMergedAt: "2026-12-06T12:00:00Z",
  waitingOutside: 0,
  waitingCapped: false,
  mergedOutsideLast30Days: 3,
  medianHoursToMerge: 10,
  openOutside,
  openOutsideCapped: false,
});
const mergeActivity = {
  schema: "slop-merge-activity-v1",
  waitingDays: 14,
  medianWindowDays: 30,
  projects: [
    { projectId: "held-bounty-demo", repositories: [mergeRow("demo/held-bounty-demo", 9)] },
    { projectId: "open-bounty-demo", repositories: [mergeRow("demo/open-bounty-demo", 0)] },
  ],
};
const fundedVault = {
  network: "base",
  vault,
  freeBalance: "5000000000",
  totalGrossWithdrawn: "0",
  blockTime: "2026-12-07T11:00:00Z",
  observedAt: "2026-12-07T11:00:00Z",
  monthStarts: [{ period: "2026-12", freeBalance: "5000000000", totalGrossWithdrawn: "0", blockTime: "2026-12-07T11:00:00Z" }],
  openPledgedGross: null,
  pledges: [],
};
const poolFunding = {
  schema: "slop-pool-funding-v1",
  projects: [
    { projectId: "held-bounty-demo", vaults: [fundedVault] },
    { projectId: "open-bounty-demo", vaults: [fundedVault] },
  ],
};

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
await page.route("**/api/v1/projects", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(registry) }));
await page.route("**/api/v1/merge-activity", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(mergeActivity) }));
await page.route("**/api/v1/pool-funding", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(poolFunding) }));
await page.route("**/data/project-registry.json", (route) => route.fulfill({ status: 503, contentType: "text/plain", body: "registry unavailable" }));
await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: "load" });
const section = page.locator("#security-bounties");
await section.getByText("Open Bounty Demo").first().waitFor({ timeout: 60000 });
await page.waitForTimeout(2500);
await page.screenshot({ path: join(outDir, `${label}-top.png`) });
await section.scrollIntoViewIfNeeded();
await page.waitForTimeout(3000);
await page.screenshot({ path: join(outDir, `${label}-security.png`) });
const heldInSecurity = (await section.getByText("Held Bounty Demo").count()) > 0;
const openInSecurity = (await section.getByText("Open Bounty Demo").count()) > 0;
const heldTotal = await page.getByText("Held Bounty Demo").count();
const openTotal = await page.getByText("Open Bounty Demo").count();
console.log(JSON.stringify({ label, heldInSecurity, openInSecurity, heldTotal, openTotal, pageErrors: pageErrors.length }));
await page.waitForTimeout(2000);
await context.close();
await browser.close();
server.close();
console.log("recorded");
