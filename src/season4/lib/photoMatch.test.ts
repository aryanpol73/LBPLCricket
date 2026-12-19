import { describe, expect, it } from "vitest";
import { doubleChosen, guessPlayer, uploaderName } from "./photoMatch";

const people = [
  { id: "1", full_name: "Rahul Patil" },
  { id: "2", full_name: "Sarvesh Saoji" },
  { id: "3", full_name: "Shailesh Saoji" },
  { id: "4", full_name: "Gaurav Umalkar" },
  { id: "5", full_name: "Gaurav Umalkar" },
];

describe("uploaderName", () => {
  it("reads the name Google Forms adds after the last dash", () => {
    expect(uploaderName("IMG_2024 - Rahul Patil.jpg")).toBe("Rahul Patil");
    expect(uploaderName("me - cricket - Sarvesh Saoji.jpeg")).toBe("Sarvesh Saoji");
    expect(uploaderName("IMG_2024.jpg")).toBeNull();
  });
});

describe("guessPlayer", () => {
  it("is sure about an exact full name", () => {
    expect(guessPlayer("IMG_1 - Rahul Patil.jpg", people)).toEqual({ personId: "1", sure: true });
    expect(guessPlayer("IMG_1 - rahul  PATIL.png", people)).toEqual({ personId: "1", sure: true });
  });

  it("guesses a one-letter spelling slip but asks for a check", () => {
    expect(guessPlayer("photo - Sarvesh Saoaji.jpg", people)).toEqual({ personId: "2", sure: false });
  });

  it("does not mix up players who share a surname", () => {
    expect(guessPlayer("x - Saoji.jpg", people).personId).toBeNull();
  });

  it("leaves the same name in two squads for the admin", () => {
    expect(guessPlayer("x - Gaurav Umalkar.jpg", people)).toEqual({ personId: null, sure: false, sameName: true });
  });

  it("falls back to the whole file name when the uploader name does not fit", () => {
    expect(guessPlayer("Rahul Patil photo - Mom's Phone.jpg", people)).toEqual({ personId: "1", sure: true });
  });

  it("gives no guess for unknown names", () => {
    expect(guessPlayer("IMG_9 - Someone Else.jpg", people)).toEqual({ personId: null, sure: false });
  });
});

describe("doubleChosen", () => {
  it("finds players picked for two photos", () => {
    expect([...doubleChosen(["1", null, "2", "1", null])]).toEqual(["1"]);
  });
});
