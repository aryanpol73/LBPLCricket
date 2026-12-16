import { describe, expect, it } from "vitest";
import { groupMatchesByDay, matchDayLabel, matchStartTime } from "./matchSchedule";

describe("saved Season 4 match schedule", () => {
  it("a changed fixture time and day override the original match slot", () => {
    expect(matchStartTime("2027-01-03T16:15:00+05:30")).toBe("4:15 PM");
    expect(matchDayLabel("2027-01-03T16:15:00+05:30")).toBe("Sun 3 Jan");
    expect(matchStartTime("2027-01-02T07:00:00+05:30")).toBe("7:00 AM");
  });
  it("uses India time, not the device timezone, including across midnight", () => {
    expect(matchDayLabel("2027-01-02T20:45:00Z")).toBe("Sun 3 Jan");
    expect(matchStartTime("2027-01-02T20:45:00Z")).toBe("2:15 AM");
  });
  it("groups moved matches by their saved day rather than their match number", () => {
    const matches = [{ match_no: 1, match_date: "2027-01-03T16:15:00+05:30" }, { match_no: 2, match_date: "2027-01-02T08:00:00+05:30" }, { match_no: 19, match_date: "2027-01-02T09:00:00+05:30" }];
    expect(groupMatchesByDay(matches).map(d => [d.key, d.matches.map(m => m.match_no)])).toEqual([["2027-01-02", [2, 19]], ["2027-01-03", [1]]]);
  });
  it("never invents a time when the saved date is missing or invalid", () => {
    expect(matchStartTime(null)).toBe("TBD");
    expect(matchDayLabel("bad-date")).toBe("Date TBD");
  });
});
