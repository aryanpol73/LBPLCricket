import { describe, expect, it } from "vitest";
import { stageOf, stageRowBackground, STAGES } from "./resultStages";

describe("resultStages", () => {
  it("splits matches into stages like the fixtures", () => {
    expect(stageOf(1).key).toBe("stage1");
    expect(stageOf(18).key).toBe("stage1");
    expect(stageOf(19).key).toBe("super12");
    expect(stageOf(30).key).toBe("super12");
    expect(stageOf(31).key).toBe("semis");
    expect(stageOf(32).key).toBe("semis");
    expect(stageOf(33).key).toBe("final");
  });
  it("treats a missing number as Stage 1", () => {
    expect(stageOf(null).key).toBe("stage1");
    expect(stageOf(undefined).key).toBe("stage1");
  });
  it("lists the stages in order", () => {
    expect(STAGES.map((s) => s.key)).toEqual(["stage1", "super12", "semis", "final"]);
  });
  it("tints rows with the stage colour", () => {
    expect(stageRowBackground(stageOf(31))).toContain("#F2581C2E");
  });
});
