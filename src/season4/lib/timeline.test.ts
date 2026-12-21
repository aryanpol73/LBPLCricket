import { describe, expect, it } from "vitest";
import { timelineOrder } from "./timeline";

describe("timelineOrder", () => {
  it("hides finished matches and puts the live one first", () => {
    const ms = [
      { match_no: 1, status: "completed" },
      { match_no: 2, status: "completed" },
      { match_no: 3, status: "upcoming" },
      { match_no: 4, status: "live" },
    ];
    expect(timelineOrder(6, ms)).toEqual([4, 3, 5, 6]);
  });
  it("shows nothing once every match is finished", () => {
    expect(timelineOrder(2, [{ match_no: 1, status: "completed" }, { match_no: 2, status: "completed" }])).toEqual([]);
  });
});
