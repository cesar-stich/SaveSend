import { describe, expect, it } from "vitest";
import { passwordMatches, WALLET_SESSION_COOKIE } from "@/lib/password.server";

describe("Shared wallet password", () => {
  it("supports embedded preview sessions without exposing the cookie to browser scripts", () => {
    expect(WALLET_SESSION_COOKIE).toEqual({
      httpOnly: true, secure: true, sameSite: "none", partitioned: true, path: "/",
    });
  });
  it("accepts the exact configured four-digit credential without storing it in source", () => {
    const password = process.env['SITE_PASSWORD'];
    if (!password) throw new Error("SITE_PASSWORD must be configured for this test");
    expect(password).toHaveLength(4);
    expect(passwordMatches(password, password)).toBe(true);
    expect(passwordMatches(`${password}1`, password)).toBe(false);
    expect(passwordMatches("", password)).toBe(false);
  });
});