import { describe, expect, it } from "vitest";
import { checkSecurityCode, guardPassword, issueSecurityCode, operationsLockedFor } from "@/lib/security.server";

describe("Server-side password attempt limit", () => {
  it("locks after 5 wrong passwords, even for the right one", () => {
    const key = "test-pw";
    for (let i = 1; i <= 4; i++) {
      expect(guardPassword(key, () => false)).toEqual({ ok: false, locked: false, attemptsLeft: 5 - i });
    }
    expect(guardPassword(key, () => false)).toMatchObject({ ok: false, locked: true });
    expect(guardPassword(key, () => true)).toMatchObject({ ok: false, locked: true });
  });

  it("resets the counter after a correct password", () => {
    const key = "test-reset";
    guardPassword(key, () => false);
    expect(guardPassword(key, () => true)).toEqual({ ok: true });
    expect(guardPassword(key, () => false)).toEqual({ ok: false, locked: false, attemptsLeft: 4 });
  });
});

describe("Server-side security code", () => {
  it("accepts the issued code once", () => {
    const key = "test-code";
    const { code } = issueSecurityCode(key);
    expect(checkSecurityCode(key, code)).toEqual({ ok: true });
    expect(checkSecurityCode(key, code)).toEqual({ ok: false, reason: "missing" });
  });

  it("blocks operations after 3 wrong codes", () => {
    const key = "test-block";
    const { code } = issueSecurityCode(key);
    const wrong = code === "111111" ? "222222" : "111111";
    expect(checkSecurityCode(key, wrong)).toEqual({ ok: false, reason: "wrong", attemptsLeft: 2 });
    expect(checkSecurityCode(key, wrong)).toEqual({ ok: false, reason: "wrong", attemptsLeft: 1 });
    expect(checkSecurityCode(key, wrong)).toMatchObject({ ok: false, reason: "locked" });
    expect(operationsLockedFor(key)).toBeGreaterThan(0);
    expect(checkSecurityCode(key, code)).toMatchObject({ ok: false, reason: "locked" });
  });
});
