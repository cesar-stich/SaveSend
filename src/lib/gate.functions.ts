import { createServerFn } from "@tanstack/react-start";
import { getRequestIP, useSession, setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { passwordMatches, WALLET_SESSION_COOKIE } from "./password.server";
import {
  checkSecurityCode,
  guardPassword,
  issueSecurityCode,
  operationsLockedFor,
  type PasswordCheck,
} from "./security.server";

// Demo defaults so the project runs on any host (e.g. Vercel) without configuring anything.
// The demo password is shown on the entry screen on purpose; real deployments should set
// SESSION_SECRET and SITE_PASSWORD, which always take priority over these values.
const DEMO_SESSION_SECRET = "safesend-demo-session-secret-for-hackathon-belo-2026";
const DEMO_SITE_PASSWORD = "0000";

async function gateSession() {
  const configured = process.env['SESSION_SECRET'];
  // The session library needs at least 32 characters; a shorter value falls back to the demo secret.
  const password = configured && configured.length >= 32 ? configured : DEMO_SESSION_SECRET;
  setResponseHeader("Cache-Control", "no-store");
  return useSession<{ unlocked?: boolean }>({
    password,
    name: "safesend-site-gate",
    maxAge: 60 * 60 * 8,
    cookie: WALLET_SESSION_COOKIE,
  });
}

function checkPassword(password: string) {
  const expected = process.env['SITE_PASSWORD'] || DEMO_SITE_PASSWORD;
  return passwordMatches(password, expected);
}

/** Identifies the client for attempt limits (IP; falls back to a shared bucket). */
function clientKey() {
  return getRequestIP({ xForwardedFor: true }) ?? "unknown";
}

function minutes(seconds: number) {
  return Math.max(1, Math.ceil(seconds / 60));
}

/** User-facing result: `message` explains failures (attempts left, lock, expired session). */
export type GateResult = { ok: boolean; message?: string };

function passwordResult(check: PasswordCheck): GateResult {
  if (check.ok) return { ok: true };
  if (check.locked) {
    return { ok: false, message: `Demasiados intentos. Por seguridad bloqueamos la clave por ${minutes(check.lockedForSec)} min.` };
  }
  return {
    ok: false,
    message: `Clave incorrecta. Te ${check.attemptsLeft === 1 ? "queda 1 intento" : `quedan ${check.attemptsLeft} intentos`} antes del bloqueo.`,
  };
}

const SESSION_EXPIRED: GateResult = { ok: false, message: "Tu sesión expiró. Recarga la página y vuelve a entrar." };

const passwordInput = z.object({ password: z.string().max(128) });
const codeInput = z.object({ code: z.string().regex(/^\d{6}$/) });

export const getWalletAccess = createServerFn({ method: "GET" }).handler(async () => {
  const session = await gateSession();
  return { unlocked: session.data.unlocked === true };
});

export const unlockWallet = createServerFn({ method: "POST" })
  .inputValidator((input) => passwordInput.parse(input))
  .handler(async ({ data }): Promise<GateResult> => {
    const session = await gateSession();
    const result = passwordResult(guardPassword(clientKey(), () => checkPassword(data.password)));
    if (result.ok) await session.update({ unlocked: true });
    return result;
  });

export const lockWallet = createServerFn({ method: "POST" }).handler(async () => {
  const session = await gateSession();
  await session.clear();
  return { ok: true };
});

// Each transfer, payment or card reveal rechecks the encrypted session, the operations
// lock and the password (with attempt limits). No real money is moved by this function.
export const authorizeWalletTransfer = createServerFn({ method: "POST" })
  .inputValidator((input) => passwordInput.parse(input))
  .handler(async ({ data }): Promise<GateResult> => {
    const session = await gateSession();
    if (!session.data.unlocked) return SESSION_EXPIRED;
    const locked = operationsLockedFor(clientKey());
    if (locked) return { ok: false, message: `Envíos bloqueados por seguridad. Inténtalo en ${minutes(locked)} min.` };
    return passwordResult(guardPassword(clientKey(), () => checkPassword(data.password)));
  });

/** Simulated SMS: the server generates and stores the code; the demo shows it on screen. */
export const requestSecurityCode = createServerFn({ method: "POST" }).handler(async () => {
  const session = await gateSession();
  if (!session.data.unlocked) return { ok: false as const, message: SESSION_EXPIRED.message };
  const locked = operationsLockedFor(clientKey());
  if (locked) return { ok: false as const, message: `Envíos bloqueados por seguridad. Inténtalo en ${minutes(locked)} min.` };
  return { ok: true as const, ...issueSecurityCode(clientKey()) };
});

export const verifySecurityCode = createServerFn({ method: "POST" })
  .inputValidator((input) => codeInput.parse(input))
  .handler(async ({ data }) => {
    const session = await gateSession();
    if (!session.data.unlocked) return { ok: false, blocked: false, message: SESSION_EXPIRED.message };
    const check = checkSecurityCode(clientKey(), data.code);
    if (check.ok) return { ok: true, blocked: false };
    switch (check.reason) {
      case "locked":
        return { ok: false, blocked: true, message: `Código incorrecto 3 veces. Bloqueamos los envíos y pagos por ${minutes(check.lockedForSec)} min.` };
      case "wrong":
        return { ok: false, blocked: false, message: `Código incorrecto. Te ${check.attemptsLeft === 1 ? "queda 1 intento" : `quedan ${check.attemptsLeft} intentos`}.` };
      case "expired":
        return { ok: false, blocked: false, message: "El código venció. Pide uno nuevo." };
      default:
        return { ok: false, blocked: false, message: "Pide un código nuevo." };
    }
  });
