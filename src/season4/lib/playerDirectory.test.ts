import { describe, expect, it } from "vitest";
import { directoryColour, filterDirectory, groupByLetter, playerLine, type DirectoryPlayer } from "./playerDirectory";

const p = (name: string, extra: Partial<DirectoryPlayer> = {}): DirectoryPlayer => ({
  id: name,
  name,
  team_id: "t1",
  team_name: "Puneri Yoddhas",
  matches_played: 0,
  runs_scored: 0,
  wickets_taken: 0,
  ...extra,
});

describe("playerLine", () => {
  it("shows the team and only the numbers that aren't zero", () => {
    expect(playerLine(p("A"))).toBe("Puneri Yoddhas");
    expect(playerLine(p("A", { matches_played: 1, runs_scored: 33 }))).toBe("Puneri Yoddhas · 1 match · 33 runs");
    expect(playerLine(p("A", { matches_played: 2, wickets_taken: 1 }))).toBe("Puneri Yoddhas · 2 matches · 1 wkt");
    expect(playerLine(p("A", { team_name: null }))).toBe("Team to be added");
  });
});

describe("filterDirectory", () => {
  const list = [p("Piyush Kherdikar"), p("Aryan Pol", { team_id: "t2", team_name: "Puneri Paltan" })];
  it("matches part of a name, ignoring case and extra spaces", () => {
    expect(filterDirectory(list, "  kher ", "all").map((x) => x.name)).toEqual(["Piyush Kherdikar"]);
  });
  it("matches the team name too", () => {
    expect(filterDirectory(list, "paltan", "all").map((x) => x.name)).toEqual(["Aryan Pol"]);
  });
  it("keeps only the chosen team", () => {
    expect(filterDirectory(list, "", "t1").map((x) => x.name)).toEqual(["Piyush Kherdikar"]);
    expect(filterDirectory(list, "", "all")).toHaveLength(2);
  });
});

describe("groupByLetter", () => {
  it("sorts A to Z and groups by first letter", () => {
    const g = groupByLetter([p("chetan Pol"), p("Aryan Pol"), p("Abhijeet Paturkar"), p("1st Guest")]);
    expect(g.map((x) => x.letter)).toEqual(["#", "A", "C"]);
    expect(g[1].players.map((x) => x.name)).toEqual(["Abhijeet Paturkar", "Aryan Pol"]);
  });
});

describe("directoryColour", () => {
  it("runs blue to ruby over 12 rows, then back", () => {
    expect(directoryColour(0)).toBe("#2D55FF");
    expect(directoryColour(11)).toBe("#E0234E");
    expect(directoryColour(12)).toBe("#E0234E");
    expect(directoryColour(23)).toBe("#2D55FF");
    expect(directoryColour(24)).toBe("#2D55FF");
  });
});
