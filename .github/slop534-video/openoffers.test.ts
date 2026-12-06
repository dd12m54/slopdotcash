import { expect, it } from "vitest";
import { community } from "../src/screens/home/fixtures.ts";
import { openOffers } from "../src/screens/home/listing.ts";

const offer = (patch: Record<string, unknown>) => ({
  ...community[0],
  id: "held-offer",
  slug: "held-offer",
  securityBounty: {
    rewardMode: "separate",
    status: "open",
    eligibility: "in-scope-security",
    amount: { grossMinor: 50_000_000_000n, decimals: 6 },
    funding: { state: "verified" },
    closesAt: null,
  },
  ...patch,
});

it("slop534 held offer leaves Home security offers", () => {
  expect(openOffers([offer({})] as never).map((project) => project.id)).toEqual(["held-offer"]);
  expect(openOffers([offer({ held: true })] as never)).toEqual([]);
  expect(openOffers([offer({ outOfRotation: true })] as never)).toEqual([]);
});
