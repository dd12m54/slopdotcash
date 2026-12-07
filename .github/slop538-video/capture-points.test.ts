import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { expect, it } from "vitest";
import { publishedFixture } from "./support/published.ts";

const FIXED_NOW = "2026-12-07T12:00:00.000Z";

const steward = { id: 1401, login: "octo-lin" } as const;

interface Listed {
  readonly id: string;
  readonly tier: "community" | "featured";
  readonly repositoryId: number;
  readonly description?: string;
  readonly reward?: Readonly<Record<string, unknown>>;
  readonly slopbot?: Readonly<Record<string, unknown>>;
  readonly repositories?: ReadonlyArray<string | { readonly id: string; readonly path: string }>;
}

const nameOf = (project: Listed) => `Project ${project.id}`;

function manifestOf(project: Listed) {
  const repository = `${steward.login}/${project.id}`;
  return {
    schemaVersion: "1",
    id: project.id,
    slug: project.id,
    name: nameOf(project),
    eyebrow: "Open-source project",
    headline: "Reproducible build tooling.",
    description: project.description ?? "Build and maintain reproducible build tooling.",
    listingTier: project.tier,
    status: "active",
    steward: { displayName: steward.login, kind: "individual", github: { actorId: String(steward.id), nodeId: `U_${steward.login}`, login: steward.login, type: "User", profileUrl: `https://github.com/${steward.login}` }, website: null },
    authority: { state: "unverified", reason: "missing-repository-proof", role: "project-steward", repositoryId: String(project.repositoryId), repositoryNodeId: `R_${project.repositoryId}`, proof: null },
    terms: {
      revision: "draft-1",
      effectiveAt: "2026-11-01T00:00:00.000Z",
      paymentTransfersIp: false,
      retroactive: false,
      receiptPolicy: { state: "pending-authority-activation", activatedAt: null, bindings: [] },
      copyright: { model: "unknown", claimedLegalHolder: null, notice: null, legalCapacity: null, governanceResolution: null },
      repositoryLicense: { state: "verified", spdx: "MIT", url: `https://github.com/${repository}/blob/main/LICENSE`, commitSha: "a".repeat(40), fileSha256: "b".repeat(64) },
      inbound: { mode: "unknown", termsUrl: null, commitSha: null, fileSha256: null, version: null, acceptance: null },
      assignment: null,
      externalPrize: null,
    },
    repositories: (project.repositories ?? [repository]).map((listed) => {
      const { id, path } = typeof listed === "string" ? { id: listed, path: listed } : listed;
      return { id, displayName: path, githubUrl: `https://github.com/${path}`, description: "Build tooling.", integrationBranch: "main" };
    }),
    skill: { id: `contribute-to-${project.id}`, publishAtRoot: false, sourcePath: "skills/project-contributor-template", publicPath: `/projects/${project.id}/skill.md` },
    reviewSkill: { id: `review-${project.id}-contributions`, sourcePath: "skills/project-reviewer-template" },
    reward: { kind: "monthly-pool", currency: "USDC", chain: "ethereum", rewardStartAt: "2026-11-01T00:00:00.000Z", cycle: "calendar-month-utc", monthlyCapMinor: "0", monthlyCapDisplay: "$0", committedMinor: "0", paymentMode: "disabled", feeBasisPoints: 100, unusedFunds: "rollover-without-cap-increase", fundingState: "pledged", ...project.reward },
    funding: { mode: "direct-noncustodial", disclosure: "Funds go directly to the project wallet.", recordsPath: `funding/${project.id}`, addresses: [] },
    modelPolicy: { mode: "open-declared", disclosureRequired: true },
    links: { repository: `https://github.com/${repository}`, issues: `https://github.com/${repository}/issues` },
    ...(project.slopbot === undefined ? {} : { slopbot: project.slopbot }),
  };
}

type RegisteredRepository = {
  readonly id: string;
  readonly aliases: ReadonlyArray<string>;
  readonly displayName: string;
  readonly githubUrl: string;
  readonly description: string;
  readonly integrationBranch: string;
  readonly nodeId: string;
  readonly projectId: string;
};

function pointsManifest(projectId: string, repositories: ReadonlyArray<RegisteredRepository>, skillSourcePath?: string) {
  const manifest = manifestOf({ id: projectId, tier: "community", repositoryId: 0 });
  return {
    ...manifest,
    authority: { ...manifest.authority, repositoryNodeId: repositories[0]?.nodeId ?? "" },
    repositories: repositories.map(({ id, aliases, displayName, githubUrl, description, integrationBranch, nodeId }) => ({ id, aliases, displayName, githubUrl, description, integrationBranch, nodeId })),
    skill: { ...manifest.skill, ...(skillSourcePath === undefined ? {} : { sourcePath: skillSourcePath }) },
  };
}

const censusCounts = { merged: 17, open: 3, closed: 2 } as const;
const profileOnly = { id: "MDQ6VXNlcjEyMzQ1Njc=", login: "profile-only-contributor", avatarUrl: "https://avatars.githubusercontent.com/u/1234567", counts: { merged: 0, open: 3, closed: 2 } } as const;

it("writes the static data for the contributor profile recording", async () => {
  const out = process.env.CAPTURE_OUT;
  expect(out).toBeTruthy();
  if (out === undefined) throw new Error("CAPTURE_OUT is required");
  const fixture = await publishedFixture();
  for (const file of fixture.files) {
    const target = join(out, file.path.slice(1));
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, file.bytes);
  }
  const { registered, projects: registeredProjects } = fixture.registry;
  const projectIds = [...new Set(registered.map((repository) => repository.projectId))];
  const skillPaths = new Map(registeredProjects.map((project) => [project.id, project.skillSourcePath]));
  const projectsBody = { schemaVersion: "1", projects: projectIds.map((id) => pointsManifest(id, registered.filter((repository) => repository.projectId === id), skillPaths.get(id))) };
  writeFileSync(join(out, "api-v1-projects.json"), JSON.stringify(projectsBody));
  const leaders = fixture.leaderboard.snapshot.leaders.map(({ actor }) => ({ id: actor.id, login: actor.login, avatarUrl: actor.avatarUrl }));
  const [leader, absent] = leaders;
  const [primary] = registered;
  expect(leaders.length).toBeGreaterThanOrEqual(2);
  if (leader === undefined || absent === undefined || primary === undefined) throw new Error("the published Points fixture has no second leader");
  const profilesBody = {
    schemaVersion: "1",
    startedAt: FIXED_NOW,
    generatedAt: FIXED_NOW,
    repositories: registered.map((repository) => ({ repository: repository.id, count: repository.id === primary.id ? [censusCounts, profileOnly.counts].reduce((sum, counts) => sum + counts.merged + counts.open + counts.closed, 0) : 0, excluded: 0 })),
    people: [
      { id: leader.id, login: leader.login, avatarUrl: leader.avatarUrl, repositories: [{ repository: primary.id, ...censusCounts }] },
      { id: profileOnly.id, login: profileOnly.login, avatarUrl: profileOnly.avatarUrl, repositories: [{ repository: primary.id, ...profileOnly.counts }] },
    ],
  };
  mkdirSync(join(out, "data/cycles"), { recursive: true });
  writeFileSync(join(out, "data/profiles.json"), JSON.stringify(profilesBody));
  writeFileSync(join(out, "data/cycles/index.json"), JSON.stringify({ schemaVersion: "1", generatedAt: FIXED_NOW, cycles: [] }));
  writeFileSync(join(out, "meta.json"), JSON.stringify({ absentLogin: absent.login, absentId: absent.id, leaderLogin: leader.login, leaderId: leader.id }));
  console.log(JSON.stringify({ files: fixture.files.length, projects: projectIds, leader: leader.login, absent: absent.login }));
  expect(fixture.files.length).toBeGreaterThan(0);
});
