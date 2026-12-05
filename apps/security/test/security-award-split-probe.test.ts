// spec/security/terms.md, "Paid terms carry their split, funding policy, eligibility class and asset"
import { assert, describe, it } from "@effect/vitest";
import { awardSplit, limbsOf } from "../src/terms/asset.ts";

describe("awardSplit probe (slop-432)", () => {
  it('splits an approved gross exactly 75/25, or in full, at the reachable boundaries (spec/security/terms.md, "Paid terms carry their split, funding policy, eligibility class and asset")', () => {
    // Baseline: a normal standard award gross splits exactly.
    assert.deepStrictEqual(awardSplit("100", false), {
      kind: "split",
      shares: { grossMinor: "100", researcherMinor: "75", slopMinor: "25" },
    });
    // Smallest divisible standard gross.
    assert.deepStrictEqual(awardSplit("4", false), {
      kind: "split",
      shares: { grossMinor: "4", researcherMinor: "3", slopMinor: "1" },
    });
    // A standard gross that does not divide by four is refused, never rounded.
    assert.strictEqual(awardSplit("102", false).kind, "indivisible");
    assert.strictEqual(awardSplit("0", false).kind, "indivisible");
    // A full award pays the whole gross to the researcher at any positive amount.
    assert.deepStrictEqual(awardSplit("1", true), {
      kind: "split",
      shares: { grossMinor: "1", researcherMinor: "1", slopMinor: "0" },
    });
    assert.deepStrictEqual(awardSplit("101", true), {
      kind: "split",
      shares: { grossMinor: "101", researcherMinor: "101", slopMinor: "0" },
    });
    // The largest shape the award route accepts (39 digits) stays exact.
    const gross = `4${"0".repeat(38)}`;
    assert.deepStrictEqual(awardSplit(gross, false), {
      kind: "split",
      shares: { grossMinor: gross, researcherMinor: `3${"0".repeat(38)}`, slopMinor: `1${"0".repeat(38)}` },
    });
    assert.deepStrictEqual(limbsOf(gross), [...Array.from({ length: 12 }, () => 0), 400]);
  });
});
