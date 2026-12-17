import { describe, expect, it } from "vitest";
import { instagramHandle, instagramUrl, squareCrop } from "./profile";

describe("instagramUrl", () => {
  it("reads handles and links", () => {
    expect(instagramUrl("@aryan.pol")).toBe("https://instagram.com/aryan.pol");
    expect(instagramUrl(" aryan_pol ")).toBe("https://instagram.com/aryan_pol");
    expect(instagramUrl("https://www.instagram.com/aryan.pol/?igsh=abc")).toBe("https://instagram.com/aryan.pol");
    expect(instagramUrl("instagram.com/aryan")).toBe("https://instagram.com/aryan");
  });
  it("empty is allowed, junk is not", () => {
    expect(instagramUrl("  ")).toBe("");
    expect(instagramUrl("my insta is aryan")).toBeNull();
    expect(instagramUrl("https://facebook.com/aryan")).toBeNull();
  });
  it("shows the handle", () => {
    expect(instagramHandle("https://instagram.com/aryan.pol")).toBe("@aryan.pol");
    expect(instagramHandle(null)).toBeNull();
  });
});

describe("squareCrop", () => {
  it("crops tall photos near the top and wide photos in the middle", () => {
    expect(squareCrop(1000, 2000)).toEqual({ side: 1000, x: 0, y: 200 });
    expect(squareCrop(2000, 1000)).toEqual({ side: 1000, x: 500, y: 0 });
  });
});
