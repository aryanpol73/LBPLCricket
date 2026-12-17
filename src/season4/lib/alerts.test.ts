import { describe, expect, it } from "vitest";
import { alertsForBall, defaultPrefs, wantsAlert, type InningsInfo } from "./alerts";

const inn = (o: Partial<InningsInfo> = {}): InningsInfo => ({ innings: 1, runs: 45, wickets: 3, overs: "5.2", legalBalls: 32, overJustEnded: false, ended: null, ...o });
const ball = { is_wicket: false, extra_type: null, out_player_id: null, wicket_type: null };
const ctx = { matchLabel: "Match 4: Risers vs Royals", battingTeam: "Risers", outName: () => "Aryan Pol", superOver: false };

describe("Season 4 match alerts", () => {
  it("sends a wicket alert with the score", () => {
    const a = alertsForBall({ ...ball, is_wicket: true, wicket_type: "caught", out_player_id: "p" }, inn(), ctx);
    expect(a).toEqual([{ kind: "wicket", title: "WICKET! Aryan Pol caught", body: "Risers 45/3 (5.2 ov) · Match 4: Risers vs Royals" }]);
  });

  it("sends an over alert at the end of an over", () => {
    const a = alertsForBall(ball, inn({ overJustEnded: true, legalBalls: 36, overs: "6.0" }), ctx);
    expect(a.map((x) => [x.kind, x.title])).toEqual([["over", "End of over 6"]]);
  });

  it("sends the innings break with the target instead of the last over", () => {
    const a = alertsForBall(ball, inn({ overJustEnded: true, legalBalls: 60, overs: "10.0", runs: 92, wickets: 6, ended: "overs" }), ctx);
    expect(a.map((x) => x.kind)).toEqual(["innings"]);
    expect(a[0].body).toContain("Target 93");
  });

  it("sends nothing for a retirement", () => {
    expect(alertsForBall({ ...ball, extra_type: "retired" }, inn({ overJustEnded: true }), ctx)).toEqual([]);
  });

  it("gives fans their team's wickets but not other matches' wickets", () => {
    const fan = defaultPrefs("t1");
    expect(wantsAlert(fan, "wicket", ["t1", "t2"])).toBe(true);
    expect(wantsAlert(fan, "wicket", ["t3", "t4"])).toBe(false);
    expect(wantsAlert(fan, "result", ["t3", "t4"])).toBe(true);
    expect(wantsAlert(fan, "over", ["t1", "t2"])).toBe(false); // off unless turned on
    expect(wantsAlert({ ...fan, over: true }, "over", ["t1", "t2"])).toBe(true);
    expect(wantsAlert({ ...fan, over: true }, "over", ["t3", "t4"])).toBe(false);
  });

  it("gives people who skipped only start and result, unless they turn every over on", () => {
    const all = defaultPrefs(null);
    expect(wantsAlert(all, "start", ["t1", "t2"])).toBe(true);
    expect(wantsAlert(all, "wicket", ["t1", "t2"])).toBe(false);
    expect(wantsAlert(all, "over", ["t1", "t2"])).toBe(false);
    expect(wantsAlert({ ...all, over: true }, "over", ["t1", "t2"])).toBe(true);
  });
});
