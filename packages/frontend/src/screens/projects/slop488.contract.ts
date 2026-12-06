// spec/frontend/projections.md, "Pool funding is Funded, Withdrawn or points only"; spec/frontend/projections.md, "An owner's honor-system promise shows this month's amount as promised, never as vault-backed"
import { periodContaining } from "@repo/settlement/kernels/calendar";
import { promiseWarning } from "../../../gen/frontend__projections.ts";
import { projectRewardSummaries, type RewardSummary } from "../../kernels/rewardSummary.ts";
import { vectors } from "../../kernels/vectors.ts";
import { project } from "./fixtures.ts";
import type { ShownProject } from "./project.schema.ts";
import { type FundingVaults, projectFunding, projectPromiseOf, shownPool } from "./summary.ts";

interface Case {
  readonly cap: bigint;
  readonly cycleCaps: ShownProject["reward"]["cycleCaps"];
  readonly honor: boolean;
  readonly status: FundingVaults["status"];
  readonly vaults: FundingVaults["vaults"];
  readonly deployments?: ShownProject["deployments"];
  readonly pays: boolean;
  readonly nowMs: number;
}

interface Shown {
  readonly display: string;
  readonly warning: string;
  readonly summaries: RewardSummary[];
}

const dec = periodContaining(Date.parse("2026-12-01T00:00:00.000Z") / 1000);
const nov = periodContaining(Date.parse("2026-11-01T00:00:00.000Z") / 1000);
const dec10 = Date.parse("2026-12-10T12:00:00.000Z");
const beforeCutoff = Date.parse("2026-12-03T23:59:59.000Z");
const atCutoff = Date.parse("2026-12-04T00:00:00.000Z");
const at = (iso: string) => Date.parse(iso) / 1000;
const vaultA = { network: "base-mainnet", vault: "0x5e1f0000000000000000000000000000000000aa" };
const vaultB = { network: "base-mainnet", vault: "0x5e1f0000000000000000000000000000000000bb" };
const m = 1_000_000n;
const novStart = { period: nov, freeBalance: 600n * m, totalGrossWithdrawn: 0n, blockTime: at("2026-11-15T13:00:00.000Z") };
const start = (iso: string, free: bigint) => ({ period: dec, freeBalance: free, totalGrossWithdrawn: 0n, blockTime: at(iso) });
const free = (freeBalance: bigint, monthStarts: ReadonlyArray<ReturnType<typeof start>>, withdrawn = 0n) => ({ ...vaultA, freeBalance, totalGrossWithdrawn: withdrawn, monthStarts });

function shown({ cap, cycleCaps, honor, status, vaults, deployments, pays, nowMs }: Case): Shown {
  const shownProject: ShownProject = {
    ...project,
    reward: { ...project.reward, monthlyCapMinor: cap, monthlyCapDisplay: "$500", cycleCaps, ...(honor ? { honorSystem: true } : {}) },
    ...(deployments ? { deployments } : {}),
  };
  const read: FundingVaults = { status, vaults };
  const networkPays = () => pays;
  const funding = projectFunding({ project: shownProject, read, networkPays, nowMs });
  const promise = projectPromiseOf({ project: shownProject, funding, read, networkPays });
  return { display: funding.display, warning: promiseWarning(promise), summaries: projectRewardSummaries(shownPool(shownProject, funding, promise)) };
}

const funded500: Shown = { display: "PoolFunded", warning: "NoPromise", summaries: [{ kind: "monthly-pool", amount: "$500" }] };
const points: Shown = { display: "PointsOnly", warning: "NoPromise", summaries: [{ kind: "points-only" }] };
const base = { cap: 500n * m, cycleCaps: [], honor: false, status: "Current" as const, pays: true, nowMs: dec10 };

export const projectPageFundedDisplayFollowsTheMonthStartRule = vectors<Case, Shown>(
  [
    [{ ...base, vaults: [free(600n * m, [start("2026-12-01T00:10:00.000Z", 600n * m)])] }, funded500],
    [{ ...base, vaults: [free(100n * m, [start("2026-12-01T00:10:00.000Z", 100n * m)])] }, points],
    [{ ...base, vaults: [free(1000n * m, [novStart, start("2026-12-01T00:59:59.000Z", 1000n * m)])] }, funded500],
    [{ ...base, vaults: [free(1000n * m, [novStart, start("2026-12-01T01:00:00.000Z", 1000n * m)])] }, points],
    [{ ...base, vaults: [free(600n * m, [start("2026-12-01T14:27:00.000Z", 600n * m)])] }, funded500],
    [{ ...base, nowMs: beforeCutoff, vaults: [free(600n * m, [novStart, start("2026-12-01T00:10:00.000Z", 1000n * m)])] }, points],
    [{ ...base, nowMs: atCutoff, vaults: [free(600n * m, [novStart, start("2026-12-01T00:10:00.000Z", 1000n * m)])] }, funded500],
    [{ ...base, vaults: [free(2000n * m, [novStart, start("2026-12-01T00:10:00.000Z", 600n * m)])] }, points],
    [{ ...base, vaults: [free(300n * m, [novStart, start("2026-12-01T00:10:00.000Z", 1000n * m)], 700n * m)] }, { display: "PoolWithdrawn", warning: "NoPromise", summaries: [{ kind: "points-only" }] }],
    [
      { ...base, honor: true, vaults: [free(300n * m, [novStart, start("2026-12-01T00:10:00.000Z", 1000n * m)], 700n * m)] },
      { display: "PoolWithdrawn", warning: "PromisedNotVaulted", summaries: [{ kind: "monthly-pool", amount: "$500" }] },
    ],
    [{ ...base, vaults: [{ ...vaultA, freeBalance: 0n, totalGrossWithdrawn: 0n, openPledgedGross: 500n * m, pledges: [{ period: dec, amount: 500n * m, open: true }] }] }, funded500],
    [{ ...base, vaults: [{ ...vaultA, freeBalance: 0n, totalGrossWithdrawn: 0n, openPledgedGross: 100n * m, pledges: [{ period: dec, amount: 100n * m, open: true }] }] }, points],
    [
      {
        ...base,
        deployments: [vaultA, vaultB],
        vaults: [
          { ...vaultA, freeBalance: 0n, totalGrossWithdrawn: 0n, openPledgedGross: 100n * m, pledges: [{ period: dec, amount: 100n * m, open: true }] },
          { ...vaultB, freeBalance: 1000n * m, totalGrossWithdrawn: 0n, monthStarts: [novStart, start("2026-12-01T00:10:00.000Z", 1000n * m)] },
        ],
      },
      funded500,
    ],
    [{ ...base, status: "Stale", vaults: [free(600n * m, [start("2026-12-01T00:10:00.000Z", 600n * m)])] }, points],
    [
      { ...base, honor: true, status: "Stale", vaults: [free(600n * m, [start("2026-12-01T00:10:00.000Z", 600n * m)])] },
      { display: "PointsOnly", warning: "PromisedUnverified", summaries: [{ kind: "monthly-pool", amount: "$500" }] },
    ],
    [
      { ...base, honor: true, status: "Failed", vaults: undefined },
      { display: "PointsOnly", warning: "PromisedUnverified", summaries: [{ kind: "monthly-pool", amount: "$500" }] },
    ],
    [
      { ...base, honor: true, vaults: [] },
      { display: "PointsOnly", warning: "PromisedUnverified", summaries: [{ kind: "monthly-pool", amount: "$500" }] },
    ],
    [
      { ...base, honor: true, vaults: [free(100n * m, [start("2026-12-01T00:10:00.000Z", 100n * m)])] },
      { display: "PointsOnly", warning: "PromisedNotVaulted", summaries: [{ kind: "monthly-pool", amount: "$500" }] },
    ],
    [
      { ...base, honor: true, status: "Loading", vaults: undefined },
      { display: "PointsOnly", warning: "PromisedUnverified", summaries: [{ kind: "monthly-pool", amount: "$500" }] },
    ],
    [{ ...base, pays: false, vaults: [free(600n * m, [start("2026-12-01T00:10:00.000Z", 600n * m)])] }, points],
    [
      { ...base, cycleCaps: [{ cycleId: "2026-12", monthlyCapMinor: 900n * m }], vaults: [free(900n * m, [start("2026-12-01T00:10:00.000Z", 900n * m)])] },
      { display: "PoolFunded", warning: "NoPromise", summaries: [{ kind: "monthly-pool", amount: "$900" }] },
    ],
    [{ ...base, cap: 0n, honor: true, vaults: [free(100n * m, [])] }, points],
  ],
  shown,
);
