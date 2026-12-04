import { readFileSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { documents } from "../src/worker/document.vibe";

it("writes the served shell for /secure-your-repo", async () => {
  const distIndex = readFileSync(new URL("../dist/index.html", import.meta.url), "utf8");
  const assets = {
    fetch: () => Promise.resolve(new Response(distIndex, { headers: { "content-type": "text/html; charset=utf-8" } })),
  };
  const response = await documents(assets as never, "local", undefined).fetch(new Request("https://slop.cash/secure-your-repo"));
  const html = await response.text();
  const out = process.env.SERVED_OUT ?? "served-secure.html";
  writeFileSync(out, html);
  const count = (part: string) => html.split(part).length - 1;
  console.log(`secure counts: homeHref=${count('href="https://slop.cash/"')} secureHref=${count('href="https://slop.cash/secure-your-repo"')} secureContent=${count('content="https://slop.cash/secure-your-repo"')}`);
  expect(html.length).toBeGreaterThan(0);
});
