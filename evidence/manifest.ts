const steward = {id:1401,login:"drew-dot-com"}; const nameOf = () => "Charter";
export function manifestOf(project: Listed) {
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

