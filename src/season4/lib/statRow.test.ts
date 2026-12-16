import { describe, expect, it } from "vitest";
import { STAT_ROW_KEY, buildStatRow, emptyStatForm, statRowToForm } from "./statRow";

const key = { match_id: "m1", person_id: "p1", team_id: "t1" };

describe("one stats row per player per match", () => {
  it("a correction is saved under the same match + player key, so it replaces the old entry", () => {
    expect(STAT_ROW_KEY).toBe("match_id,person_id");
    const first = buildStatRow({ ...emptyStatForm(), batted: true, bat_runs: "30", bat_balls: "20" }, key);
    const corrected = buildStatRow({ ...emptyStatForm(), batted: true, bat_runs: "42", bat_balls: "25" }, key);
    expect([corrected.match_id, corrected.person_id]).toEqual([first.match_id, first.person_id]);
    // the corrected row carries the full new figures, not a difference to add
    expect(corrected.bat_runs).toBe(42);
    expect(corrected.bat_balls).toBe(25);
  });

  it("stores bowling overs as legal balls", () => {
    const row = buildStatRow({ ...emptyStatForm(), bowl_overs: "1.3", bowl_runs: "12", bowl_wickets: "1" }, key);
    expect(row.bowl_balls).toBe(9);
    expect(statRowToForm(row).bowl_overs).toBe("1.3");
  });

  it("a player who did not bat has no batting figures", () => {
    const row = buildStatRow({ ...emptyStatForm(), batted: false, bat_runs: "15", is_out: true, catches: "2" }, key);
    expect(row).toMatchObject({ batted: false, bat_runs: 0, is_out: false, catches: 2 });
  });

  it("refuses figures that don't add up", () => {
    expect(() => buildStatRow({ ...emptyStatForm(), batted: true, bat_runs: "5", bat_fours: "2" }, key)).toThrow(/more than the runs/);
    expect(() => buildStatRow({ ...emptyStatForm(), bowl_overs: "1.7" }, key)).toThrow(/Overs/);
    expect(() => buildStatRow({ ...emptyStatForm(), bowl_runs: "10" }, key)).toThrow(/overs bowled/);
    expect(() => buildStatRow({ ...emptyStatForm(), batted: true, bat_runs: "x" }, key)).toThrow(/whole number/);
  });
});
