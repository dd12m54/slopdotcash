import { readFileSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { documents } from "../src/worker/document.vibe";

it("writes the served shell for /", async () => {
  const distIndex = readFileSync(new URL("../dist/index.html", import.meta.url), "utf8");
  const assets = {
    fetch: () => Promise.resolve(new Response(distIndex, { headers: { "content-type": "text/html; charset=utf-8" } })),
  };
  const response = await documents(assets as never, "local", undefined).fetch(new Request("https://slop.cash/"));
  const html = await response.text();
  const out = process.env.SERVED_OUT ?? "served-home.html";
  writeFileSync(out, html);
  console.log(`served home shell bytes: ${html.length}`);
  expect(html.length).toBeGreaterThan(0);
});
