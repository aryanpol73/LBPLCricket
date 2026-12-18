import { describe, expect, it } from "vitest";
import { auroraAt, rowColour, rowGlow } from "./statsGlow";

describe("statsGlow", () => {
  it("runs blue → violet → ruby", () => {
    expect(auroraAt(0)).toBe("#2D55FF");
    expect(auroraAt(0.5)).toBe("#8A3FE0");
    expect(auroraAt(1)).toBe("#E0234E");
  });
  it("clamps odd input", () => {
    expect(auroraAt(-3)).toBe("#2D55FF");
    expect(auroraAt(9)).toBe("#E0234E");
    expect(auroraAt(NaN)).toBe("#2D55FF");
  });
  it("starts the list under the podium at violet and ends at ruby", () => {
    expect(rowColour(0, 4)).toBe("#8A3FE0");
    expect(rowColour(3, 4)).toBe("#E0234E");
    expect(rowColour(0, 1)).toBe("#8A3FE0");
    expect(rowColour(0, 5, 0)).toBe("#2D55FF");
  });
  it("builds the glow background", () => {
    expect(rowGlow("#8A3FE0")).toContain("#8A3FE0EE");
    expect(rowGlow("#8A3FE0")).toContain("#16123C");
  });
});
