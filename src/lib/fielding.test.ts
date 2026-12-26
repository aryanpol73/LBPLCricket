import { describe, expect, it } from "vitest";
import { fieldingFromScorecards, pickFielder } from "./fielding";

const card = (a: string[], b: string[] = []) => ({
  team_a_name: "Red",
  team_b_name: "Blue",
  team_a_batting: a.map((dismissal) => ({ dismissal })),
  team_b_batting: b.map((how_out) => ({ how_out })),
});
const row = (cards: ReturnType<typeof card>[], name: string, team = "Blue") => {
  const r = fieldingFromScorecards(cards).find((s) => s.name === name && s.team === team);
  return r && [r.catches, r.stumpings, r.runOuts, r.total];
};

describe("Season 3 fielding figures", () => {
  it("counts a catcher with a b in the name", () => {
    expect(row([card(["c Bagesh Sadawarte, Buldhana b Jitesh Sadavarte", "c Bagesh Sadawarte b Ketan"])], "Bagesh Sadawarte")).toEqual([2, 0, 0, 2]);
    expect(row([card(["c Shubham Sadavarte b Raghav Saoji"])], "Shubham Sadavarte")).toEqual([1, 0, 0, 1]);
  });
  it("keeps the keeper's full name on a stumping", () => {
    expect(row([card(["st †Mohit Vyawahare b Dr Santosh Saoji"])], "Mohit Vyawahare")).toEqual([0, 1, 0, 1]);
  });
  it("counts caught and bowled, and the first fielder of a run out", () => {
    const cards = [card(["c&b Aryan Pol", "run out Ojas Mahajan / Aryan Pol"])];
    expect(row(cards, "Aryan Pol")).toEqual([1, 0, 0, 1]);
    expect(row(cards, "Ojas Mahajan")).toEqual([0, 0, 1, 1]);
  });
  it("ignores dismissals without a fielder", () => {
    expect(fieldingFromScorecards([card(["b Aryan Pol", "not out", "retired hurt", "hit wkt b Aryan Pol", "lbw b Aryan Pol"])])).toEqual([]);
  });
  it("keeps two players with one name in different teams apart", () => {
    const cards = [card(["c Raghav Saoji b X", "c Raghav Saoji b X"], ["c Raghav Saoji b Y"])];
    expect(row(cards, "Raghav Saoji", "Blue")).toEqual([2, 0, 0, 2]);
    expect(row(cards, "Raghav Saoji", "Red")).toEqual([1, 0, 0, 1]);
  });
});

describe("the player behind a fielding row", () => {
  const malkapur = { name: "Raghav Saoji", teams: { name: "Malkapur Risers" } };
  const mumbai = { name: "Raghav Rajesh Saoji", teams: { name: "Dhamakedar Mumbai" } };
  it("is the one in the same team", () => {
    expect(pickFielder({ name: "Raghav Saoji", team: "Dhamakedar Mumbai" }, [malkapur, mumbai])).toBe(mumbai);
    expect(pickFielder({ name: "Raghav Saoji", team: "Malkapur Risers" }, [malkapur, mumbai])).toBe(malkapur);
  });
  it("still opens when the team is spelled differently on the scorecard", () => {
    const p = { name: "Mohit Vyawahare", teams: { name: "Chikhli Spartan" } };
    expect(pickFielder({ name: "Mohit Vyawahare", team: "Chikli Spartan" }, [p])).toBe(p);
  });
  it("is nobody when it could be more than one", () => {
    expect(pickFielder({ name: "Raghav Saoji", team: "Malkapur Risers" }, [])).toBeNull();
    expect(pickFielder({ name: "R Saoji", team: "Other" }, [malkapur, mumbai])).toBeNull();
  });
});
