from pathlib import Path
p=Path('packages/frontend/test/support/ui/protocol.ts')
s=p.read_text().replace('  | { readonly kind: "open";', '  | { readonly kind: "captureWanted"; readonly stage: "before" | "after" }\n  | { readonly kind: "open";').replace('  readonly open: Loaded;', '  readonly captureWanted: null;\n  readonly open: Loaded;')
p.write_text(s)
p=Path('packages/frontend/test/support/ui/site.ts')
s=p.read_text().replace('opened = await browser.newContext({ viewport: { width: 1280, height: 900 } });', 'opened = await browser.newContext({ viewport: { width: 1280, height: 900 }, recordVideo: { dir: join(repoRoot, ".cache", "wanted-link-recordings"), size: { width: 1280, height: 900 } } });')
s=s.replace('    case "open": {','''    case "captureWanted": {
      const evidence = join(repoRoot, "qa-evidence");
      mkdirSync(evidence, { recursive: true });
      const page = pageOf(session);
      await page.screenshot({ path: join(evidence, op.stage + ".png"), animations: "disabled" });
      const video = page.video();
      if (video === null) throw new Error("No Playwright video for the wanted link");
      await page.close();
      await video.saveAs(join(evidence, op.stage + ".webm"));
      return null;
    }
    case "open": {''')
p.write_text(s)
p=Path('packages/frontend/test/frontend-ui-public.browser.test.tsx')
s=p.read_text()
s=s.replace('import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";','import { afterAll, afterEach, beforeEach, describe, expect, it } from "vitest";\nimport { commands } from "vitest/browser";')
s=s.replace('it("opens a shared wanted item link even when its item is past the first ten", async () => {','for (const stage of ["before", "after"] as const) it("shared wanted link " + stage, async () => {')
s=s.replace('  await opened(linked, nameOf(project));\n  await shown(details).toMatchObject({ visible: true });\n  await expect.poll(async () => {','''  await opened(linked, nameOf(project));
  if (stage === "before") {
    await shown(showAll).toMatchObject({ visible: true });
    expect(await site.read(target)).toMatchObject({ count: 0 });
    expect(await site.read(details)).toMatchObject({ count: 0 });
    await site.reveal(showAll);
  } else {
    await shown(details).toMatchObject({ visible: true });
    await expect.poll(async () => {''')
s=s.replace('  }, { timeout: journeyMs }).toBe(true);\n});\n\nconst charter','''    }, { timeout: journeyMs }).toBe(true);
  }
  await new Promise<void>((resolve) => setTimeout(resolve, 1000));
  await commands.site({ kind: "captureWanted", stage });
});

const charter''')
assert 'await commands.site({ kind: "captureWanted", stage });' in s and s.count('if (stage === "before")') == 1
p.write_text(s)
