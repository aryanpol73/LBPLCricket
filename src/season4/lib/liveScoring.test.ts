import { describe, expect, it } from "vitest";
import {
  LBPL_RULES, allowedWickets, ballLabel, bowlerBlocked, creaseAfter, inningsState, matchState, onlyPlaying, playerFigures, tookPart, withPlaying,
  type Ball, type Crease, type MatchRules,
} from "./liveScoring";

const A = "team-a", B = "team-b";
const names: Record<string, string> = { a1: "Amit", a2: "Raj", a3: "Sunil", b1: "Vikas", b2: "Om", b3: "Kiran", b4: "Dev", b5: "Neel", b6: "Yash", b7: "Ravi" };
const name = (id: string | null) => (id ? names[id] ?? id : "");

type Input = Partial<Ball>;

/** Plays balls the way the screen does: each ball starts from the crease the last one left. */
const play = (inputs: Input[], start: Crease, rules: MatchRules = LBPL_RULES, innings = 1, batting = A, bowling = B, prior: Ball[] = [], target: number | null = null) => {
  const balls: Ball[] = [...prior];
  let crease = start;
  for (const inp of inputs) {
    const before = inningsState(balls, innings, rules, { target });
    const ball: Ball = {
      innings, seq: before.balls.length + 1, batting_team_id: batting, bowling_team_id: bowling,
      striker_id: inp.striker_id ?? crease.striker_id!, non_striker_id: inp.non_striker_id ?? crease.non_striker_id!, bowler_id: inp.bowler_id ?? crease.bowler_id!,
      runs_bat: 0, runs_extra: 0, penalty: 0, extra_type: null, is_wicket: false, wicket_type: null, out_player_id: null, fielder_id: null,
      free_hit: before.freeHitNext, ...inp,
    };
    balls.push(ball);
    crease = creaseAfter(ball, inningsState(balls, innings, rules, { target }));
  }
  return { balls, crease, state: inningsState(balls, innings, rules, { target }) };
};
const open: Crease = { striker_id: "a1", non_striker_id: "a2", bowler_id: "b1" };

describe("runs and strike", () => {
  it("odd runs swap ends, even runs don't", () => {
    const { crease, state } = play([{ runs_bat: 1 }, { runs_bat: 4 }], open);
    expect(state.runs).toBe(5);
    expect(crease.striker_id).toBe("a2");
  });
  it("ends change after every over (D2.4) and the bowler must be picked again", () => {
    const { crease, state } = play(Array(6).fill({ runs_bat: 0 }), open);
    expect(state.overs).toBe("1.0");
    expect(crease).toEqual({ striker_id: "a2", non_striker_id: "a1", bowler_id: null });
  });
  it("a single off the last ball keeps the batter on strike for the next over", () => {
    const { crease } = play([...Array(5).fill({ runs_bat: 0 }), { runs_bat: 1 }], open);
    expect(crease.striker_id).toBe("a1");
  });
});

describe("extras (international rules, D3.18)", () => {
  it("a wide is 1 run, not a ball, not faced, and gives no free hit", () => {
    const { state, balls } = play([{ extra_type: "wide", penalty: 1 }], open);
    expect(state.runs).toBe(1);
    expect(state.legalBalls).toBe(0);
    expect(state.freeHitNext).toBe(false);
    expect(playerFigures(balls, name).find((r) => r.person_id === "a1")!.bat_balls).toBe(0);
    expect(ballLabel(balls[0])).toBe("wd");
  });
  it("a no-ball is 1 run plus runs off the bat, counts as faced, and the next ball is a free hit (D3.13)", () => {
    const { state, balls } = play([{ extra_type: "noball", penalty: 1, runs_bat: 4 }], open);
    expect(state.runs).toBe(5);
    expect(state.legalBalls).toBe(0);
    expect(state.freeHitNext).toBe(true);
    const a1 = playerFigures(balls, name).find((r) => r.person_id === "a1")!;
    expect([a1.bat_runs, a1.bat_balls, a1.bat_fours]).toEqual([4, 1, 1]);
    const b1 = playerFigures(balls, name).find((r) => r.person_id === "b1")!;
    expect(b1.bowl_runs).toBe(5);
  });
  it("the free hit carries on after a wide or no-ball on the free-hit ball, and ends after a legal ball", () => {
    const s1 = play([{ extra_type: "noball", penalty: 1 }, { extra_type: "wide", penalty: 1 }], open).state;
    expect(s1.freeHitNext).toBe(true);
    const s2 = play([{ extra_type: "noball", penalty: 1 }, { extra_type: "wide", penalty: 1 }, { runs_bat: 2 }], open);
    expect(s2.balls[2].free_hit).toBe(true);
    expect(s2.state.freeHitNext).toBe(false);
  });
  it("byes and leg byes go to extras, not to the batter or bowler", () => {
    const { state, balls } = play([{ extra_type: "bye", runs_extra: 1 }, { extra_type: "legbye", runs_extra: 2 }], open);
    expect(state.runs).toBe(3);
    expect(state.extras).toMatchObject({ byes: 1, legbyes: 2, total: 3 });
    const figs = playerFigures(balls, name);
    expect(figs.find((r) => r.person_id === "b1")!.bowl_runs).toBe(0);
    expect(figs.find((r) => r.person_id === "a2")!.bat_balls).toBe(1); // a1 took a bye and swapped ends
  });
  it("on a free hit or no-ball the only way out is run out; on a wide run out or stumped; no LBW", () => {
    expect(allowedWickets({ extra: null, freeHit: true, rules: LBPL_RULES })).toEqual(["run_out"]);
    expect(allowedWickets({ extra: "noball", freeHit: false, rules: LBPL_RULES })).toEqual(["run_out"]);
    expect(allowedWickets({ extra: "wide", freeHit: false, rules: LBPL_RULES })).toEqual(["run_out", "stumped"]);
    expect(allowedWickets({ extra: null, freeHit: false, rules: LBPL_RULES })).not.toContain("lbw");
  });
});

describe("wickets", () => {
  it("caught: catch to the fielder, wicket to the bowler, new batter on strike", () => {
    const { balls, crease, state } = play([{ is_wicket: true, wicket_type: "caught", out_player_id: "a1", fielder_id: "b2" }], open);
    expect(state.wickets).toBe(1);
    expect(crease.striker_id).toBeNull();
    expect(crease.non_striker_id).toBe("a2");
    const figs = playerFigures(balls, name);
    expect(figs.find((r) => r.person_id === "a1")).toMatchObject({ is_out: true, how_out: "c Om b Vikas" });
    expect(figs.find((r) => r.person_id === "b1")!.bowl_wickets).toBe(1);
    expect(figs.find((r) => r.person_id === "b2")!.catches).toBe(1);
  });
  it("run out: no wicket for the bowler, runs completed still count", () => {
    const { balls, crease } = play([{ runs_bat: 1, is_wicket: true, wicket_type: "run_out", out_player_id: "a1", fielder_id: "b3" }], open);
    const figs = playerFigures(balls, name);
    expect(figs.find((r) => r.person_id === "b1")!.bowl_wickets).toBe(0);
    expect(figs.find((r) => r.person_id === "b3")!.run_outs).toBe(1);
    expect(figs.find((r) => r.person_id === "a1")!.how_out).toBe("run out (Kiran)");
    // they crossed: a2 is now the striker; a1 was out at the other end
    expect(crease).toMatchObject({ striker_id: "a2", non_striker_id: null });
  });
  it("10 wickets ends the innings: the last batter can't bat alone (D2.3)", () => {
    const rules = { ...LBPL_RULES };
    const wickets = Array.from({ length: 10 }, (_, i) => ({ striker_id: `x${i}`, non_striker_id: "a2", is_wicket: true, wicket_type: "bowled" as const, out_player_id: `x${i}` }));
    expect(play(wickets, open, rules).state.ended).toBe("all_out");
  });
});

describe("retired batter (D1.9)", () => {
  it("leaves the crease without a wicket and can come back later", () => {
    const r = play([{ runs_bat: 2 }, { extra_type: "retired", out_player_id: "a1" }], open);
    expect(r.state.wickets).toBe(0);
    expect(r.state.retired).toEqual(["a1"]);
    expect(r.crease.striker_id).toBeNull();
    expect(playerFigures(r.balls, name).find((x) => x.person_id === "a1")!.how_out).toBe("retired");
    const back = play([{ striker_id: "a1", runs_bat: 1 }], { ...r.crease, striker_id: "a1" }, LBPL_RULES, 1, A, B, r.balls);
    expect(back.state.retired).toEqual([]);
    expect(playerFigures(back.balls, name).find((x) => x.person_id === "a1")).toMatchObject({ bat_runs: 3, how_out: null });
  });
});

describe("bowlers (D3.14, D3.15)", () => {
  const over = (bowler: string) => Array(6).fill({ runs_bat: 1, bowler_id: bowler });
  it("no two overs in a row, max 2 overs each", () => {
    const s = play([...over("b1"), ...over("b2"), ...over("b1"), ...over("b3")], open).state;
    expect(bowlerBlocked("b1", s)).toBe("Has bowled 2 overs");
    expect(bowlerBlocked("b2", s)).toBeNull();
    const s2 = play(over("b1"), open).state;
    expect(bowlerBlocked("b1", s2)).toBe("Bowled the last over");
  });
  it("forces at least 6 bowlers: 2-2-2-2-1-1", () => {
    const s = play(["b1", "b2", "b3", "b4", "b1", "b2", "b3", "b4"].flatMap(over), open).state;
    expect(bowlerBlocked("b1", s)).toBe("Has bowled 2 overs");
    // after 4 bowlers with 2 overs, overs 9 and 10 must go to two new bowlers
    const s3 = play(["b1", "b2", "b3", "b4", "b5", "b1", "b2", "b3", "b4"].flatMap(over), open).state;
    expect(bowlerBlocked("b5", s3)).toMatch(/new bowler/);
    expect(bowlerBlocked("b6", s3)).toBeNull();
  });
  it("maidens", () => {
    const { balls } = play(Array(6).fill({ runs_bat: 0 }), open);
    expect(playerFigures(balls, name).find((r) => r.person_id === "b1")!.bowl_maidens).toBe(1);
  });
});

describe("the match", () => {
  it("chase, target, result by wickets; penalty runs count", () => {
    const first = play([{ runs_bat: 6 }, { runs_bat: 4 }], open).balls;
    const ms1 = matchState(first, LBPL_RULES, { "1": 5 }, 1, name);
    expect(ms1.current.runs).toBe(15);
    const second = play([{ runs_bat: 6 }, { runs_bat: 6 }, { runs_bat: 4 }], { striker_id: "b1", non_striker_id: "b2", bowler_id: "a1" }, LBPL_RULES, 2, B, A, first, 16).balls;
    const ms = matchState(second, LBPL_RULES, { "1": 5 }, 2, (t) => (t === A ? "Pune" : "Mumbai"));
    expect(ms.current.target).toBe(16);
    expect(ms.current.ended).toBe("target");
    expect(ms.result).toMatchObject({ winner_id: B, text: "Mumbai won by 10 wickets" });
  });
  it("a tie goes to a Super Over: 1 over, ends at 2 wickets, not in player stats", () => {
    const rules1 = { ...LBPL_RULES, overs_per_innings: 1 };
    const first = play([{ runs_bat: 4 }, ...Array(5).fill({ runs_bat: 0 })], open, rules1).balls;
    const both = play([{ runs_bat: 4 }, ...Array(5).fill({ runs_bat: 0 })], { striker_id: "b1", non_striker_id: "b2", bowler_id: "a1" }, rules1, 2, B, A, first, 5).balls;
    const tie = matchState(both, rules1, {}, 2, name);
    expect(tie.result).toMatchObject({ tied: true, text: "Match tied" });
    const so = play(
      [{ is_wicket: true, wicket_type: "bowled", out_player_id: "b1" }, { striker_id: "b3", is_wicket: true, wicket_type: "bowled", out_player_id: "b3" }],
      { striker_id: "b1", non_striker_id: "b2", bowler_id: "a1" }, LBPL_RULES, 3, B, A, both,
    );
    expect(so.state.ended).toBe("all_out");
    expect(so.state.rules.overs_per_innings).toBe(1);
    const figs = playerFigures(so.balls, name);
    expect(figs.find((r) => r.person_id === "a1")!.bowl_wickets).toBe(0);
  });
});

describe("Playing 11", () => {
  const eleven = (team: string, n = 11) => Array.from({ length: n }, (_, i) => `${team}${i + 1}`);

  it("everyone in the 11 gets a row, also those who did not bat, bowl or field", () => {
    const { balls } = play([{ runs_bat: 4 }, { is_wicket: true, wicket_type: "caught", out_player_id: "a1", fielder_id: "b2" }], open);
    const before = playerFigures(balls, name);
    const rows = playerFigures(balls, name, [], { [A]: eleven("a"), [B]: eleven("b") });
    expect(before).toHaveLength(4); // a1, a2, b1, b2
    expect(rows).toHaveLength(22);
    expect(rows.filter((r) => r.team_id === A)).toHaveLength(11);
    expect(rows.find((r) => r.person_id === "a11")).toMatchObject({ team_id: A, batted: false, batting_position: null, bat_runs: 0, bowl_balls: 0, catches: 0, how_out: null });
    // Nobody's figures change
    for (const r of before) expect(rows.find((x) => x.person_id === r.person_id)).toEqual(r);
  });

  it("a catch by a substitute counts as a wicket but gives nobody a catch or a match", () => {
    const { balls, state } = play([{ is_wicket: true, wicket_type: "caught", out_player_id: "a1", fielder_id: null }], open);
    const rows = playerFigures(balls, name, [], { [B]: eleven("b") });
    expect(state.wickets).toBe(1);
    expect(rows.find((r) => r.person_id === "a1")!.how_out).toBe("c sub b Vikas");
    expect(rows.reduce((n, r) => n + r.catches, 0)).toBe(0);
    expect(rows.filter((r) => r.team_id === B)).toHaveLength(11);
  });

  it("offers only the ticked players, and the whole squad when nothing was ticked", () => {
    const squad = eleven("a", 14).map((id) => ({ id }));
    const rules = withPlaying(LBPL_RULES, A, eleven("a"));
    expect(onlyPlaying(squad, rules, A)).toHaveLength(11);
    expect(onlyPlaying(squad, rules, B)).toHaveLength(14);
    expect(onlyPlaying(squad, LBPL_RULES, A)).toHaveLength(14);
    expect(onlyPlaying(squad, undefined, A)).toHaveLength(14);
  });

  it("a team with 10 players is all out at 9 wickets; the full team still at 10", () => {
    const rules = withPlaying(withPlaying(LBPL_RULES, A, eleven("a", 10)), B, eleven("b"));
    const wicketsBy = (batting: string, bowling: string, n: number) =>
      inningsState(
        Array.from({ length: n }, (_, i): Ball => ({
          innings: 1, seq: i + 1, batting_team_id: batting, bowling_team_id: bowling, striker_id: `x${i}`, non_striker_id: "y", bowler_id: "z",
          runs_bat: 0, runs_extra: 0, penalty: 0, extra_type: null, is_wicket: true, wicket_type: "bowled", out_player_id: `x${i}`, fielder_id: null, free_hit: false,
        })), 1, rules).ended;
    expect(wicketsBy(A, B, 8)).toBeNull();
    expect(wicketsBy(A, B, 9)).toBe("all_out");
    expect(wicketsBy(B, A, 9)).toBeNull();
    expect(wicketsBy(B, A, 10)).toBe("all_out");
  });

  it("knows who has taken part, so they can't be unticked", () => {
    const { balls } = play([{ is_wicket: true, wicket_type: "caught", out_player_id: "a1", fielder_id: "b2" }], open);
    expect([...tookPart(balls, { striker_id: "a3", non_striker_id: "a2", bowler_id: null })].sort()).toEqual(["a1", "a2", "a3", "b1", "b2"]);
  });
});
