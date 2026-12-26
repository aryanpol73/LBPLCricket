import { describe, expect, it } from "vitest";
import { computeStandings, formatFromRules, netRunRate, tableName, TABLE_STAGES, type StandingsMatch } from "./standings";

const m = (no: number, a: string | null, b: string | null, extra: Partial<StandingsMatch> = {}): StandingsMatch => ({
  id: `m${no}`, match_no: no, team_a_id: a, team_b_id: b, status: "upcoming", winner_id: null, round_no: 1, match_phase: "league1", ...extra,
});

const done = (no: number, a: string, b: string, winner: string | null, aScore: [number, number, number], bScore: [number, number, number], extra: Partial<StandingsMatch> = {}) =>
  m(no, a, b, {
    status: "completed", winner_id: winner,
    team_a_runs: aScore[0], team_a_wickets: aScore[1], team_a_balls: aScore[2],
    team_b_runs: bScore[0], team_b_wickets: bScore[1], team_b_balls: bScore[2],
    ...extra,
  });

describe("Season 4 points table", () => {
  it("ranks every team of a stage in one table, whatever its group", () => {
    const rounds = computeStandings([
      done(1, "A1", "A2", "A1", [100, 5, 60], [80, 8, 60]),
      done(2, "B1", "B2", "B1", [120, 5, 60], [60, 8, 60]),
      m(3, "C1", "C2"),
    ]);
    expect(rounds).toHaveLength(1);
    // Both winners first (better net run rate on top), then the teams on 0: C has not played, B2 lost by more than A2
    expect(rounds[0].rows.map((r) => r.teamId)).toEqual(["B1", "A1", "C1", "C2", "A2", "B2"]);
  });

  it("can rank a group's third team above another group's runner-up", () => {
    // Group A: each team wins one, all by big margins against each other. Group B's runner-up won narrowly.
    const rows = computeStandings([
      done(1, "A1", "A2", "A1", [100, 1, 60], [60, 5, 60]),
      done(2, "A2", "A3", "A2", [100, 1, 60], [70, 5, 60]),
      done(3, "A3", "A1", "A3", [100, 1, 60], [90, 5, 60]),
      done(4, "B1", "B2", "B1", [150, 1, 60], [50, 5, 60]),
      done(5, "B2", "B3", "B2", [80, 1, 60], [79, 5, 60]),
      done(6, "B1", "B3", "B1", [100, 1, 60], [60, 5, 60]),
    ])[0].rows;
    expect(rows.map((r) => r.teamId)).toEqual(["B1", "A1", "A2", "A3", "B2", "B3"]);
  });

  it("names the two stages and how many teams go through", () => {
    expect([1, 2].map((r) => [tableName(r), TABLE_STAGES[r].qualify])).toEqual([["Stage 1", 12], ["Super 12", 4]]);
  });

  it("gives 2 points for a win and ranks by points, then net run rate", () => {
    const rounds = computeStandings([
      done(1, "A", "B", "A", [100, 5, 60], [80, 8, 60]),
      done(2, "B", "C", "B", [90, 4, 60], [50, 10, 40]),
      done(3, "A", "C", "C", [70, 10, 50], [71, 2, 45]),
    ]);
    const rows = rounds[0].rows;
    expect(rows.every((r) => r.p === 2 && r.w === 1 && r.l === 1 && r.pts === 2)).toBe(true);
    expect(rows.map((r) => r.teamId)).toEqual(["B", "A", "C"]);
    // All on 2 points: order follows net run rate
    expect(rows[0].nrr).toBeGreaterThan(rows[1].nrr);
    expect(rows[1].nrr).toBeGreaterThan(rows[2].nrr);
  });

  it("counts an all-out side as facing its full overs", () => {
    // A 100/5 in 10 overs beat B 50 all out in 5 overs: B's rate uses 10 overs
    const rounds = computeStandings([done(1, "A", "B", "A", [100, 5, 60], [50, 10, 30])]);
    const [a, b] = rounds[0].rows;
    expect(a.teamId).toBe("A");
    expect(a.nrr).toBeCloseTo(10 - 5, 3);
    expect(b.nrr).toBeCloseTo(5 - 10, 3);
  });

  it("uses the match's own overs (an 8-over match)", () => {
    const rounds = computeStandings([done(1, "A", "B", "A", [80, 2, 48], [40, 10, 30])], () => formatFromRules({ overs_per_innings: 8, players_per_side: 11 }));
    const b = rounds[0].rows.find((r) => r.teamId === "B")!;
    expect(b.ballsFaced).toBe(48);
  });

  it("a team that played with 10 is all out at 9 wickets, so its full overs count", () => {
    const format = formatFromRules({ overs_per_innings: 10, players_per_side: 11, side_sizes: { A: 11, B: 10 } });
    const faced = (wktsA: number, wktsB: number) =>
      Object.fromEntries(computeStandings([done(1, "A", "B", "A", [60, wktsA, 50], [50, wktsB, 30])], () => format)[0].rows.map((r) => [r.teamId, r.ballsFaced]));
    expect(faced(9, 9)).toEqual({ A: 50, B: 60 }); // B is all out; A still has a wicket left
    expect(faced(10, 8)).toEqual({ A: 60, B: 30 });
  });

  it("gives 1 point each when a finished match has no winner", () => {
    const rows = computeStandings([done(1, "A", "B", null, [0, 0, 0], [0, 0, 0])])[0].rows;
    expect(rows.map((r) => [r.t, r.pts])).toEqual([[1, 1], [1, 1]]);
  });

  it("ignores live and upcoming matches, semi-finals and final", () => {
    const rounds = computeStandings([
      m(1, "A", "B", { status: "live", team_a_runs: 50, team_a_balls: 30, team_a_wickets: 1 }),
      done(31, "A", "B", "A", [100, 1, 60], [90, 5, 60], { round_no: 3, match_phase: "semifinal" }),
    ]);
    expect(rounds).toHaveLength(1);
    expect(rounds[0].rows.every((r) => r.p === 0 && r.pts === 0)).toBe(true);
  });

  it("starts the Super 12 table from zero", () => {
    const rounds = computeStandings([
      done(1, "A", "B", "A", [100, 1, 60], [90, 5, 60]),
      done(19, "A", "C", "C", [100, 1, 60], [101, 5, 50], { round_no: 2, match_phase: "league2" }),
    ]);
    expect(rounds.map((r) => r.round)).toEqual([1, 2]);
    expect(rounds[1].rows[0].teamId).toBe("C");
    expect(rounds[1].rows[0].pts).toBe(2);
    // A's Stage 1 win does not count in the Super 12
    expect(rounds[1].rows.find((r) => r.teamId === "A")).toMatchObject({ p: 1, w: 0, l: 1, pts: 0 });
  });

  it("lets an admin correction replace a team's numbers", () => {
    const rounds = computeStandings(
      [done(1, "A", "B", "A", [100, 1, 60], [90, 5, 60])],
      undefined,
      [{ team_id: "A", round: 1, matches_played: 1, wins: 1, losses: 0, ties: 0, points: 0, net_run_rate: null }],
    );
    const rows = rounds[0].rows;
    expect(rows[0].teamId).toBe("A"); // NRR still decides when points are level
    expect(rows.find((r) => r.teamId === "A")!.pts).toBe(0);
    expect(rows.find((r) => r.teamId === "A")!.results).toHaveLength(1);
  });

  it("skips fixtures whose teams are not chosen yet", () => {
    expect(computeStandings([m(1, null, null), m(2, null, null)])).toEqual([]);
  });

  it("works out net run rate per over", () => {
    expect(netRunRate(120, 60, 60, 60)).toBe(6);
    expect(netRunRate(0, 0, 0, 0)).toBe(0);
  });
});
