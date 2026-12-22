## Summary

On an unfunded project page, **Contributors this month** ranked only GitHub merge rows. Tangled merges enter the journal as evaluated contributions, so the project could show “No results” even with accepted merges. The PRD’s “Discovery and public records” section (21 December decision) requires ranking by merged pull requests.

The owning rule in `spec/frontend/projections.md` (“A project's month shows shares while funded and merged pull requests otherwise”) now defines `monthlyMergeCount` and its law. The frontend uses the generated rule for counted, positive awards. It validates the canonical ticket URL, the digest in the external source ID and any recorded Tangled award identity. Only the selected project's official Charter or Slop copy qualifies. The landing and admission checks remain upstream in `spec/points/tangledAwards.md`. Points, funded shares and payment logic are unchanged.

## Evidence

<!-- evidence-head:3295eb62d1d35f3672980f33c0d9075aa72033e3 -->

- Change types: ui
- Test results: 16/16 standings tests passed on `3295eb6`. The new suite went from 5 failures on `8b0dac2` to 7/7 passing locally and in CI. `pnpm cli pr-gate` exited 0. Local `pnpm verify --continue --concurrency=1` was interrupted. Full CI is red on both revisions. See the paired logs below.
- Proof of change: Open `/projects/charter` for December 2026 with the same three Charter awards. Under “Merged PRs” the base shows “No results”. The head shows Rebornevo **2** and safwaankira **1**. Both [Chromium runs](https://github.com/dd12m54/slopdotcash/actions/runs/51050702575) asserted the rendered rows.
- <!-- evidence-row:walkthrough-video -->UI video: [Before and after in Chromium, 10 seconds](https://raw.githubusercontent.com/dd12m54/slopdotcash/7a3f595a63785d61f0d26f9a26228e4af3ff7542/evidence/captures/before-after.mp4)
- UI screenshots: <!-- evidence-row:before-screenshots -->[Before](https://raw.githubusercontent.com/dd12m54/slopdotcash/7a3f595a63785d61f0d26f9a26228e4af3ff7542/evidence/captures/before.png) · <!-- evidence-row:after-screenshots -->[After](https://raw.githubusercontent.com/dd12m54/slopdotcash/7a3f595a63785d61f0d26f9a26228e4af3ff7542/evidence/captures/after.png)
- <!-- evidence-row:frontend-logs -->Runtime logs: [Before](https://raw.githubusercontent.com/dd12m54/slopdotcash/7a3f595a63785d61f0d26f9a26228e4af3ff7542/evidence/captures/before.log) · [After](https://raw.githubusercontent.com/dd12m54/slopdotcash/7a3f595a63785d61f0d26f9a26228e4af3ff7542/evidence/captures/after.log)

The [Playwright scenario](https://github.com/dd12m54/slopdotcash/blob/f4091b2f7e9996dfeda81063d830e9c18e764805/evidence/scene.mjs) loads each revision’s production-mode Vite client for `apps/app` at 1240 × 840 with the clock fixed to 22 December. It supplies a project fixture and journal shards built from `evaluations/charter/award-tangled-{2,3,5}.json`. This reproduces the UI with controlled inputs. Unserved endpoints return 404 in both recordings, including funding, suggested work and payments. The screenshots cover the unfunded view, with no claim about live journal contents.

- <!-- evidence-row:backend-logs -->Backend logs: N/A – browser fixtures supply the responses.
- <!-- evidence-row:llm-trajectory -->Real-LLM trajectory: N/A – the projection calls no model.
- <!-- evidence-row:domain-artifacts -->Domain artifacts: [Projection and law](https://github.com/dd12m54/slopdotcash/blob/3295eb62d1d35f3672980f33c0d9075aa72033e3/spec/frontend/projections.md#L585-L608)

## Validation

- In `packages/frontend`, `pnpm exec vitest run --project node test/tangled-merged-standings.test.ts test/slop333-standings.test.ts` passed 7 + 9 cases. Coverage includes re-recording, withdrawal, joint units, both copy mismatches, inconsistent identities, ambiguous URLs, ordinary evaluations and GitHub merges.
- `pnpm gen --owner frontend`, `node formal/catalog.ts --check`, `node formal/check.ts` and `pnpm exec eslint packages/frontend/src/screens/points/standings.ts packages/frontend/test/tangled-merged-standings.test.ts` passed. The Quint law passed for all 12 tested input combinations.
- `pnpm cli pr-gate` reported unchanged totals (uncited 0, generatedOnly 1, dangling 4, driverImport 0, unformalized 1, ledger pending 190).

Required verification remains incomplete. The following failures also appear on the unmodified base. The frontend job passed the new file and failed a separate leaderboard assertion with the same two differences in both runs.

| Failure | 3295eb6 | 8b0dac2 |
|---|---|---|
| Frontend leaderboard, `frontend.test.vibe` (`monthNets`) | [PR](https://github.com/SlopDotCash/slopdotcash/actions/runs/51049238688/job/157617136410) | [Base](https://github.com/SlopDotCash/slopdotcash/actions/runs/50929540389/job/157218109294) |
| Settlement, `settlement-review-fund-report-decided-at.test.ts` | [PR](https://github.com/SlopDotCash/slopdotcash/actions/runs/51049238688/job/157617135572) | [Base](https://github.com/SlopDotCash/slopdotcash/actions/runs/50929540389/job/157218109097) |
| Operations, `operations-evidence.test.vibe` (release without agent-client records) | [PR](https://github.com/SlopDotCash/slopdotcash/actions/runs/51049238688/job/157617136233) | [Base](https://github.com/SlopDotCash/slopdotcash/actions/runs/50929540389/job/157218109282) |
| Lint, `settlement-pool-fee.test.ts:16` (`code/comments`) | [PR](https://github.com/SlopDotCash/slopdotcash/actions/runs/51049238688/job/157617136028) | [Base](https://github.com/SlopDotCash/slopdotcash/actions/runs/50929540389/job/157218108516) |

## Contribution provenance

- AI assistance: yes
- AI provider/model: Meta / Muse Spark and OpenAI / GPT-6
- Client / agent tooling: Muse and Codex
- Contribution skill revision: N/A
- Attribution status: self-reported

## Safety review

- [x] No private key, seed phrase, API token, raw private trajectory, or secret was added.
- [x] Untrusted project code is not executed with repository or deployment credentials.
- [x] New telemetry is bounded, disclosed, project-attributed, and covered by adversarial tests.
- [x] Money state is derived from validated manifests and recreated from finalized on-chain evidence, not a transaction signature alone.

Provider: Meta, OpenAI
Model: Muse Spark, GPT-6
Client: Muse, Codex

Made via @slopdotcash