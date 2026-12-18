import { describe, expect, it } from "vitest";
import { ballChip, buildCommentary, currentOver } from "./commentary";
import type { Ball } from "./liveScoring";

let seq = 0;
const ball = (p: Partial<Ball>): Ball => ({
  innings: 1, seq: ++seq, batting_team_id: "A", bowling_team_id: "B", striker_id: "pk", non_striker_id: "rm", bowler_id: "ys",
  runs_bat: 0, runs_extra: 0, penalty: 0, extra_type: null, is_wicket: false, wicket_type: null, out_player_id: null, fielder_id: null, free_hit: false,
  ...p,
});
const names: Record<string, string> = { pk: "Piyush Kherdikar", rm: "Rakesh Minase", ys: "Yash Saoji", cp: "Chetan Pol", ap: "Aryan Pol" };
const name = (id: string | null) => (id ? names[id] ?? "?" : "?");

describe("ballChip", () => {
  it("shows dots, runs, boundaries, wickets and extras", () => {
    expect(ballChip(ball({}))).toEqual({ text: "•", kind: "dot" });
    expect(ballChip(ball({ runs_bat: 2 }))).toEqual({ text: "2", kind: "run" });
    expect(ballChip(ball({ runs_bat: 4 })).kind).toBe("four");
    expect(ballChip(ball({ runs_bat: 6 })).kind).toBe("six");
    expect(ballChip(ball({ is_wicket: true, wicket_type: "bowled" }))).toEqual({ text: "W", kind: "wicket" });
    expect(ballChip(ball({ extra_type: "wide", penalty: 1 }))).toEqual({ text: "wd", kind: "extra" });
  });
});

describe("buildCommentary", () => {
  it("numbers balls like TV and splits overs after six legal balls", () => {
    seq = 0;
    const balls = [
      ball({ runs_bat: 1 }), ball({ extra_type: "wide", penalty: 1 }), ball({ runs_bat: 4 }), ball({}), ball({ runs_bat: 6 }), ball({ runs_bat: 2 }), ball({ runs_bat: 1 }),
      ball({ bowler_id: "cp", runs_bat: 4 }),
    ];
    const overs = buildCommentary(balls, name);
    expect(overs).toHaveLength(2);
    expect(overs[0].balls.map((b) => b.label)).toEqual(["0.1", "0.2", "0.2", "0.3", "0.4", "0.5", "0.6"]);
    expect(overs[0].runs).toBe(15);
    expect(overs[0].complete).toBe(true);
    expect(overs[1].number).toBe(2);
    expect(overs[1].balls[0].label).toBe("1.1");
    expect(overs[1].totalRuns).toBe(19);
    expect(overs[1].complete).toBe(false);
    expect(currentOver(overs)?.bowlerId).toBe("cp");
  });

  it("writes plain lines, with the batter's score on a wicket", () => {
    seq = 0;
    const overs = buildCommentary(
      [ball({ runs_bat: 4 }), ball({}), ball({ runs_bat: 1, is_wicket: true, wicket_type: "run_out", out_player_id: "rm", fielder_id: "ap" }), ball({ is_wicket: true, wicket_type: "caught", fielder_id: "ap" })],
      name,
    );
    const t = overs[0].balls.map((b) => b.text);
    expect(t[0]).toBe("Yash Saoji to Piyush Kherdikar, FOUR");
    expect(t[1]).toBe("Yash Saoji to Piyush Kherdikar, no run");
    expect(t[2]).toBe("Yash Saoji to Piyush Kherdikar, 1 run. OUT! Run out by Aryan Pol. Rakesh Minase 0 (0)");
    expect(t[3]).toBe("Yash Saoji to Piyush Kherdikar. OUT! Caught by Aryan Pol. Piyush Kherdikar 5 (4)");
    expect(overs[0].wickets).toBe(2);
  });

  it("starts again for the second innings", () => {
    seq = 0;
    const overs = buildCommentary([ball({ runs_bat: 2 }), { ...ball({ runs_bat: 1 }), innings: 2, seq: 1 }], name);
    expect(overs.map((o) => [o.innings, o.number, o.totalRuns])).toEqual([[1, 1, 2], [2, 1, 1]]);
    expect(overs[1].balls[0].label).toBe("0.1");
  });
});

describe("extras", () => {
  it("splits extras per batting team like the scorer's screen", async () => {
    const { extrasByTeam, extrasText } = await import("./commentary");
    seq = 0;
    const balls = [
      ball({ extra_type: "wide", penalty: 1 }),
      ball({ extra_type: "wide", penalty: 1, runs_extra: 2 }),
      ball({ extra_type: "noball", penalty: 1, runs_bat: 4 }),
      ball({ extra_type: "bye", runs_extra: 1 }),
      ball({ extra_type: "legbye", runs_extra: 2 }),
      { ...ball({ extra_type: "wide", penalty: 1 }), innings: 2, seq: 1, batting_team_id: "B" },
    ];
    const e = extrasByTeam(balls);
    expect(e.get("A")).toEqual({ wides: 4, noballs: 1, byes: 1, legbyes: 2, total: 8 });
    expect(e.get("B")?.total).toBe(1);
    expect(extrasText(e.get("A")!)).toBe("wd 4, nb 1, b 1, lb 2");
    expect(extrasText(e.get("B")!, 5)).toBe("wd 1, pen 5");
    expect(extrasText({ wides: 0, noballs: 0, byes: 0, legbyes: 0, total: 0 })).toBe("");
  });
});
