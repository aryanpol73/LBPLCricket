import { describe, expect, it } from "vitest";
import { chaseInfo, chaseRates, chaseSentence } from "./chase";
import { LBPL_RULES, type Ball } from "./liveScoring";

let seq = 0;
const ball = (p: Partial<Ball>): Ball => ({
  innings: 1, seq: ++seq, batting_team_id: "A", bowling_team_id: "B", striker_id: "s", non_striker_id: "n", bowler_id: "b",
  runs_bat: 0, runs_extra: 0, penalty: 0, extra_type: null, is_wicket: false, wicket_type: null, out_player_id: null, fielder_id: null, free_hit: false,
  ...p,
});
const scoring = (current_innings: number, finished = false) => ({ rules: LBPL_RULES, penalties: {}, current_innings, finished });
// 1st innings: 60 legal balls, 111 runs (37 threes and 23 dots)
const first = () => [...Array.from({ length: 37 }, () => ball({ runs_bat: 3 })), ...Array.from({ length: 23 }, () => ball({}))];

describe("chaseInfo", () => {
  it("is empty in the 1st innings and once the match is finished", () => {
    seq = 0;
    expect(chaseInfo(first(), scoring(1))).toBeNull();
    expect(chaseInfo(first(), scoring(2, true))).toBeNull();
    expect(chaseInfo([], null)).toBeNull();
  });

  it("works out runs needed, balls left and both rates", () => {
    seq = 0;
    const second = [
      ...Array.from({ length: 19 }, () => ball({ innings: 2, batting_team_id: "B", bowling_team_id: "A", runs_bat: 4 })),
      ball({ innings: 2, batting_team_id: "B", bowling_team_id: "A", runs_bat: 2 }),
      ...Array.from({ length: 20 }, () => ball({ innings: 2, batting_team_id: "B", bowling_team_id: "A" })),
      ball({ innings: 2, batting_team_id: "B", bowling_team_id: "A", extra_type: "wide", penalty: 1 }),
    ];
    const c = chaseInfo([...first(), ...second], scoring(2))!;
    // 79 scored off 40 legal balls; target 112
    expect(c.runsNeeded).toBe(33);
    expect(c.ballsLeft).toBe(20);
    expect(c.currentRate).toBeCloseTo(11.85, 2);
    expect(c.requiredRate).toBeCloseTo(9.9, 2);
  });

  it("shows the full chase before the first ball, without a current rate", () => {
    seq = 0;
    const c = chaseInfo(first(), scoring(2))!;
    expect(c).toMatchObject({ runsNeeded: 112, ballsLeft: 60, currentRate: null });
    expect(chaseRates(c)).toBe("RRR 11.20 per over");
  });

  it("goes away when the target is reached", () => {
    seq = 0;
    const win = Array.from({ length: 19 }, () => ball({ innings: 2, batting_team_id: "B", bowling_team_id: "A", runs_bat: 6 }));
    expect(chaseInfo([...first(), ...win], scoring(2))).toBeNull();
  });
});

describe("chase text", () => {
  it("reads naturally", () => {
    expect(chaseSentence("Malkapur Risers", { runsNeeded: 34, ballsLeft: 20 })).toBe("Malkapur Risers need 34 runs from 20 balls");
    expect(chaseSentence("Risers", { runsNeeded: 1, ballsLeft: 1 })).toBe("Risers need 1 run from 1 ball");
    expect(chaseRates({ currentRate: 11.7, requiredRate: 10.2 })).toBe("CRR 11.70 · RRR 10.20 per over");
  });
});
