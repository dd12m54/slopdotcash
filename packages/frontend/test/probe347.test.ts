// spec/frontend/projections.md, "Monthly and lifetime standings sum the same accepted-work history"; spec/points/journal.md, "Public totals are views of the latest revisions, with penalties bounded by the month's credit"; spec/points/journal.md, "A penalty revision records the debit applied against the month's credit"
import { describe, expect, it } from "vitest";
import { type JournalRow, standingHistory, standingRows } from "../src/screens/points/standings.ts";

const nowMs = Date.parse("2026-12-15T12:00:00.000Z");
const row = (key: string, id: string, login: string, category: string, amount: number, occurredAt: string): JournalRow => ({
  recordedAt: occurredAt,
  award: { key, actor: { id, login }, projectId: "slop", category, amount, occurredAt },
});
const rowsOf = (revisions: ReadonlyArray<JournalRow>) =>
  standingRows(standingHistory({ generatedAt: "2026-12-15T00:00:00.000Z", revisions }, "slop"), "month", nowMs).map((entry) => [entry.rank, entry.actor.login, entry.points]);

describe("probe347 project monthly points (spec/frontend/projections.md, \"Monthly and lifetime standings sum the same accepted-work history\")", () => {
  it("applies a recorded penalty debit bounded by counted credit that includes evidence points", () => {
    const revisions = [
      row("a1", "U1", "alice", "merged-pull-request", 10, "2026-12-05T10:00:00.000Z"),
      row("b1", "U2", "bob", "merged-pull-request", 10, "2026-12-05T10:00:00.000Z"),
      row("b2", "U2", "bob", "evidence", 2, "2026-12-06T10:00:00.000Z"),
      row("b3", "U2", "bob", "slopbot-penalty", -12, "2026-12-07T10:00:00.000Z"),
    ];
    expect(rowsOf(revisions)).toEqual([[1, "alice", 10]]);
  });

  it("keeps the accepted-work-only penalty bound unchanged", () => {
    const revisions = [
      row("a1", "U1", "alice", "merged-pull-request", 10, "2026-12-05T10:00:00.000Z"),
      row("b1", "U2", "bob", "merged-pull-request", 30, "2026-12-05T10:00:00.000Z"),
      row("b2", "U2", "bob", "slopbot-penalty", -50, "2026-12-06T10:00:00.000Z"),
    ];
    expect(rowsOf(revisions)).toEqual([[1, "alice", 10]]);
  });

  it("keeps evidence points visible when no penalty consumes them", () => {
    const revisions = [
      row("a1", "U1", "alice", "merged-pull-request", 10, "2026-12-05T10:00:00.000Z"),
      row("b1", "U2", "bob", "evidence", 2, "2026-12-06T10:00:00.000Z"),
    ];
    expect(rowsOf(revisions)).toEqual([
      [1, "alice", 10],
      [2, "bob", 2],
    ]);
  });

  it("does not let payout recognition raise the penalty bound", () => {
    const revisions = [
      row("b1", "U2", "bob", "merged-pull-request", 10, "2026-12-05T10:00:00.000Z"),
      row("b2", "U2", "bob", "payout-received", 25, "2026-12-06T10:00:00.000Z"),
      row("b3", "U2", "bob", "slopbot-penalty", -10, "2026-12-07T10:00:00.000Z"),
    ];
    expect(rowsOf(revisions)).toEqual([[1, "bob", 25]]);
  });
});
