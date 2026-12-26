import { describe, expect, it } from "vitest";
import { getMatchPhase } from "./matchUtils";

describe("getMatchPhase", () => {
  it("uses the Season 4 stage names for the 33 matches (18 + 12 + 2 + 1)", () => {
    expect([1, 18, 19, 30, 31, 32, 33].map((no) => getMatchPhase(no))).toEqual([
      "Stage 1", "Stage 1", "Super 12", "Super 12", "Semi Final", "Semi Final", "Grand Final",
    ]);
  });
  it("keeps the Season 3 names for Season 3 matches on a player's page", () => {
    expect([1, 18, 19, 30, 33].map((no) => getMatchPhase(no, 3))).toEqual(["League Stage", "League Stage", "Round 2", "Round 2", "Grand Final"]);
  });
});
