import { describe, expect, it } from "vitest";
import { authFunctionError } from "./authErrors";

describe("Season 4 authentication refusals", () => {
  for (const text of [
    "OTP expired. Please request a new one.",
    "Invalid OTP. 3 attempts remaining.",
    "Too many failed attempts. This OTP has been locked. Please request a new OTP.",
  ]) {
    it(`preserves the service message: ${text}`, async () => {
      const context = new Response(JSON.stringify({ error: text }), { status: 400 });
      expect(await authFunctionError({ error: { context, message: "Generic HTTP error" } }, "Fallback"))
        .toBe(text);
      expect(context.bodyUsed).toBe(false);
    });
  }
  it("also handles JSON refusals returned with a successful HTTP status", async () => {
    expect(await authFunctionError({ data: { error: "Please wait before requesting another OTP" } }, "Fallback"))
      .toBe("Please wait before requesting another OTP");
  });
  it("handles non-JSON and network failures without throwing", async () => {
    expect(await authFunctionError({ error: { context: new Response("Unavailable") } }, "Try again"))
      .toBe("Try again");
    expect(await authFunctionError({ error: new Error("Failed to fetch") }, "Try again"))
      .toBe("Failed to fetch");
  });
  it("does not reject a verified code", async () => {
    expect(await authFunctionError({ data: { success: true, requiresPassword: true } }, "Fallback"))
      .toBeNull();
  });
});