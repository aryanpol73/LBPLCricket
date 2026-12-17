import { describe, expect, it } from "vitest";
import { computeAwards, type MatchFigures } from "./awards";

const row = (person: string, match: string, o: Partial<MatchFigures> = {}): MatchFigures => ({
  match_id: match, person_id: person, team_id: `team-${person}`,
  bat_runs: 0, bat_balls: 0, bat_fours: 0, bat_sixes: 0, is_out: false, batted: false,
  bowl_balls: 0, bowl_runs: 0, bowl_wickets: 0, catches: 0, stumpings: 0, run_outs: 0, ...o,
});

const rows = [
  row("A", "m1", { batted: true, bat_runs: 40, bat_balls: 20, bat_sixes: 4, bat_fours: 1, is_out: true }),
  row("A", "m2", { batted: true, bat_runs: 35, bat_balls: 25, bat_sixes: 1, bat_fours: 3 }),
  row("B", "m1", { batted: true, bat_runs: 62, bat_balls: 30, bat_sixes: 2, bat_fours: 6, is_out: true, catches: 2 }),
  row("C", "m1", { bowl_balls: 12, bowl_runs: 10, bowl_wickets: 3 }),
  row("C", "m2", { bowl_balls: 12, bowl_runs: 22, bowl_wickets: 1 }),
  row("D", "m2", { bowl_balls: 12, bowl_runs: 6, bowl_wickets: 2, stumpings: 1 }),
];
const by = (key: string) => computeAwards(rows, new Map([["B", 2], ["A", 1]])).find((a) => a.key === key)!;

describe("Season 4 awards", () => {
  it("gives the Orange Cap for most runs", () => {
    expect(by("runs").person_id).toBe("A");
    expect(by("runs").value).toBe("75 runs");
  });
  it("gives the Purple Cap for most wickets", () => {
    expect(by("wickets").person_id).toBe("C");
    expect(by("wickets").detail).toBe("4 overs · 32 runs given");
  });
  it("picks the MVP by runs + 25 a wicket + 10 a catch/stumping", () => {
    // A 75, B 62 + 20 = 82, C 100, D 50 + 10 = 60
    expect(by("mvp").person_id).toBe("C");
    expect(by("mvp").value).toBe("100 points");
  });
  it("finds the highest score and best bowling in one match", () => {
    expect(by("high-score").person_id).toBe("B");
    expect(by("high-score").value).toBe("62");
    expect(by("best-bowling").value).toBe("3/10");
  });
  it("needs 20 balls for strike rate and 2 overs for economy", () => {
    expect(by("strike-rate").person_id).toBe("B"); // 206.7 off 30; A is 166.7 off 45
    expect(by("economy").person_id).toBe("D"); // 3.00 off 2 overs
  });
  it("counts sixes, fielding and Player of the Match", () => {
    expect(by("sixes").person_id).toBe("A");
    expect(by("fielder").person_id).toBe("B");
    expect(by("potm").value).toBe("2 awards");
  });
  it("gives no awards before any match", () => {
    expect(computeAwards([])).toEqual([]);
  });
});
