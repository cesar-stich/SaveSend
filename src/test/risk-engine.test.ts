import { describe, expect, it } from "vitest";
import { assessRisk, baselineHistory } from "@/lib/risk-engine";

const NOON = new Date("2026-11-28T12:00:00");
const history = baselineHistory(NOON.getTime());

describe("Risk engine", () => {
  it("keeps a normal transfer to a known contact low risk", () => {
    const risk = assessRisk({ operation: "transfer", amountUsd: 40, balanceUsd: 2450, recipient: "@carlos", history, now: NOON });
    expect(risk.level).toBe("low");
    expect(risk.score).toBe(0);
  });

  it("flags an atypical amount to a new recipient as medium risk", () => {
    const risk = assessRisk({ operation: "transfer", amountUsd: 546, balanceUsd: 2450, recipient: "@lucia.es", history, now: NOON });
    expect(risk.score).toBe(55); // z ≥ 3 (+40) + new recipient (+15)
    expect(risk.level).toBe("medium");
    expect(risk.reasons.some((r) => r.includes("veces mayor a tu promedio"))).toBe(true);
  });

  it("flags a large share of the balance to a new recipient as high risk", () => {
    const risk = assessRisk({ operation: "transfer", amountUsd: 1516.5, balanceUsd: 2450, recipient: "@andres.us", history, now: NOON });
    expect(risk.score).toBe(75); // +40 z-score, +20 share ≥ 50 %, +15 new recipient
    expect(risk.level).toBe("high");
  });

  it("adds velocity and night-time points", () => {
    const night = new Date("2026-11-28T03:10:00");
    const recent = [
      ...baselineHistory(night.getTime()),
      { usdAmount: 20, createdAt: night.getTime() - 60_000, recipient: "@carlos" },
      { usdAmount: 25, createdAt: night.getTime() - 120_000, recipient: "@carlos" },
    ];
    const risk = assessRisk({ operation: "transfer", amountUsd: 30, balanceUsd: 2450, recipient: "@carlos", history: recent, now: night });
    expect(risk.score).toBe(35); // +25 velocity, +10 night
    expect(risk.level).toBe("medium");
    expect(risk.reasons).toContain("3 operaciones en menos de 5 minutos");
  });

  it("does not apply the new-recipient rule to QR payments", () => {
    const risk = assessRisk({ operation: "payment", amountUsd: 20, balanceUsd: 2450, history, now: NOON });
    expect(risk.score).toBe(0);
  });
});
