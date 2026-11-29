import { createHash, randomInt } from "node:crypto";

// Server-side security state, kept in memory per client (IP). The browser never
// sees the stored code hash nor the lock timers, so clearing site data can't bypass them.

export const MAX_PASSWORD_ATTEMPTS = 5;
export const PASSWORD_LOCK_MS = 5 * 60 * 1000;
export const MAX_CODE_ATTEMPTS = 3;
export const CODE_TTL_MS = 60 * 1000;
export const OPERATIONS_LOCK_MS = 5 * 60 * 1000;

interface ClientSecurityState {
  passwordFails: number;
  passwordLockUntil: number;
  codeHash: string | null;
  codeExpiresAt: number;
  codeAttemptsLeft: number;
  operationsLockUntil: number;
}

const states = new Map<string, ClientSecurityState>();

function stateFor(key: string): ClientSecurityState {
  let state = states.get(key);
  if (!state) {
    state = { passwordFails: 0, passwordLockUntil: 0, codeHash: null, codeExpiresAt: 0, codeAttemptsLeft: 0, operationsLockUntil: 0 };
    states.set(key, state);
  }
  return state;
}

const hash = (value: string) => createHash("sha256").update(value, "utf8").digest("hex");
const secondsLeft = (until: number) => Math.max(1, Math.ceil((until - Date.now()) / 1000));

export type PasswordCheck =
  | { ok: true }
  | { ok: false; locked: true; lockedForSec: number }
  | { ok: false; locked: false; attemptsLeft: number };

/** Counts wrong passwords; 5 in a row lock this client for 5 minutes. */
export function guardPassword(key: string, matches: () => boolean): PasswordCheck {
  const state = stateFor(key);
  if (state.passwordLockUntil > Date.now()) {
    return { ok: false, locked: true, lockedForSec: secondsLeft(state.passwordLockUntil) };
  }
  if (matches()) {
    state.passwordFails = 0;
    return { ok: true };
  }
  state.passwordFails += 1;
  if (state.passwordFails >= MAX_PASSWORD_ATTEMPTS) {
    state.passwordFails = 0;
    state.passwordLockUntil = Date.now() + PASSWORD_LOCK_MS;
    return { ok: false, locked: true, lockedForSec: secondsLeft(state.passwordLockUntil) };
  }
  return { ok: false, locked: false, attemptsLeft: MAX_PASSWORD_ATTEMPTS - state.passwordFails };
}

export function operationsLockedFor(key: string) {
  const until = stateFor(key).operationsLockUntil;
  return until > Date.now() ? secondsLeft(until) : 0;
}

/** Issues a fresh 6-digit code. Returned only so the demo can show it as a simulated SMS. */
export function issueSecurityCode(key: string) {
  const state = stateFor(key);
  const code = String(randomInt(100000, 1000000));
  state.codeHash = hash(code);
  state.codeExpiresAt = Date.now() + CODE_TTL_MS;
  state.codeAttemptsLeft = MAX_CODE_ATTEMPTS;
  return { code, expiresInSec: CODE_TTL_MS / 1000, attemptsLeft: MAX_CODE_ATTEMPTS };
}

export type CodeCheck =
  | { ok: true }
  | { ok: false; reason: "expired" | "missing" }
  | { ok: false; reason: "wrong"; attemptsLeft: number }
  | { ok: false; reason: "locked"; lockedForSec: number };

export function checkSecurityCode(key: string, code: string): CodeCheck {
  const state = stateFor(key);
  if (state.operationsLockUntil > Date.now()) {
    return { ok: false, reason: "locked", lockedForSec: secondsLeft(state.operationsLockUntil) };
  }
  if (!state.codeHash) return { ok: false, reason: "missing" };
  if (state.codeExpiresAt < Date.now()) {
    state.codeHash = null;
    return { ok: false, reason: "expired" };
  }
  if (hash(code) === state.codeHash) {
    state.codeHash = null;
    return { ok: true };
  }
  state.codeAttemptsLeft -= 1;
  if (state.codeAttemptsLeft <= 0) {
    state.codeHash = null;
    state.operationsLockUntil = Date.now() + OPERATIONS_LOCK_MS;
    return { ok: false, reason: "locked", lockedForSec: secondsLeft(state.operationsLockUntil) };
  }
  return { ok: false, reason: "wrong", attemptsLeft: state.codeAttemptsLeft };
}
