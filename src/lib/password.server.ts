import { createHash, timingSafeEqual } from "node:crypto";

// CHIPS keeps the encrypted session scoped to the preview's top-level site.
export const WALLET_SESSION_COOKIE = {
  httpOnly: true,
  secure: true,
  sameSite: "none" as const,
  partitioned: true,
  path: "/",
};

export function passwordMatches(input: string, expected: string): boolean {
  const a = createHash("sha256").update(input, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b);
}