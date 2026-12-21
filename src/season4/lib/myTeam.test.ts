import { describe, expect, it } from "vitest";
import { ASK_AFTER_MS, nextMatchesFor, shouldAsk } from "./myTeam";

const base = { usedMs: ASK_AFTER_MS, asked: false, hasTeam: false, path: "/", dialogOpen: false };

describe("shouldAsk", () => {
  it("asks after 2 minutes on Home", () => expect(shouldAsk(base)).toBe(true));
  it("waits until 2 minutes have passed", () => expect(shouldAsk({ ...base, usedMs: ASK_AFTER_MS - 1 })).toBe(false));
  it("never asks again after Skip or Save", () => {
    expect(shouldAsk({ ...base, asked: true })).toBe(false);
    expect(shouldAsk({ ...base, hasTeam: true })).toBe(false);
  });
  it("waits while a match or other window is open", () => expect(shouldAsk({ ...base, dialogOpen: true })).toBe(false));
  it("only on Home, Matches, Points Table and Stats", () => {
    expect(shouldAsk({ ...base, path: "/stats" })).toBe(true);
    expect(shouldAsk({ ...base, path: "/admin" })).toBe(false);
    expect(shouldAsk({ ...base, path: "/teams" })).toBe(false);
  });
});

describe("nextMatchesFor", () => {
  const m = (id: string, a: string, b: string, date: string, status = "upcoming") => ({
    id, team_a_id: a, team_b_id: b, match_date: date, status, match_no: Number(id),
  });
  const all = [
    m("1", "x", "y", "2027-01-02T03:30:00Z", "completed"),
    m("2", "x", "z", "2027-01-03T03:30:00Z"),
    m("3", "w", "x", "2027-01-02T09:30:00Z"),
    m("4", "y", "z", "2027-01-02T05:00:00Z"),
    m("5", "x", "w", "2027-01-03T09:30:00Z"),
  ];
  it("gives the next 2 of the team's unfinished matches, soonest first", () =>
    expect(nextMatchesFor(all, "x").map((r) => r.id)).toEqual(["3", "2"]));
  it("puts a live match first", () =>
    expect(nextMatchesFor([...all, m("6", "x", "q", "2027-01-04T03:30:00Z", "live")], "x").map((r) => r.id)).toEqual(["6", "3"]));
  it("moves on when a match finishes", () =>
    expect(nextMatchesFor(all.map((r) => (r.id === "3" ? { ...r, status: "completed" } : r)), "x").map((r) => r.id)).toEqual(["2", "5"]));
});
