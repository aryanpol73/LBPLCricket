import { describe, expect, it } from "vitest";
import { ballsToOvers, oversToBalls } from "./overs";

describe("overs are stored as legal balls", () => {
  it("1.3 overs = 9 balls", () => {
    expect(oversToBalls("1.3")).toBe(9);
    expect(ballsToOvers(9)).toBe("1.3");
  });
  it("whole overs and empty input", () => {
    expect(oversToBalls("10")).toBe(60);
    expect(oversToBalls("10.0")).toBe(60);
    expect(oversToBalls("")).toBe(0);
    expect(ballsToOvers(60)).toBe("10.0");
  });
  it("rejects values that are not overs", () => {
    expect(oversToBalls("1.6")).toBeNull();
    expect(oversToBalls("1.25")).toBeNull();
    expect(oversToBalls("abc")).toBeNull();
    expect(oversToBalls("-1")).toBeNull();
  });
});
