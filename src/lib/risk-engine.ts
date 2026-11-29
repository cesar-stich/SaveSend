// Rule-based risk scoring for outgoing money (transfers and QR payments).
// Pure math, no ML: every rule adds points and a human-readable reason.

export type RiskLevel = "low" | "medium" | "high";
export type RiskOperation = "transfer" | "payment";

export interface RiskHistoryItem {
  usdAmount: number;
  createdAt: number;
  recipient?: string | undefined;
}

export interface RiskInput {
  operation: RiskOperation;
  amountUsd: number;
  balanceUsd: number;
  recipient?: string | undefined;
  history: RiskHistoryItem[];
  now: Date;
}

export interface RiskAssessment {
  score: number;
  level: RiskLevel;
  reasons: string[];
}

export const RISK_THRESHOLDS = { medium: 30, high: 60 } as const;
const VELOCITY_WINDOW_MS = 5 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// The demo user's usual outgoing behaviour over the last weeks. It gives the
// z-score a realistic baseline from the first transfer of the demo.
const BASELINE: { usdAmount: number; daysAgo: number; recipient?: string }[] = [
  { usdAmount: 150, daysAgo: 2, recipient: "@carlos" },
  { usdAmount: 45, daysAgo: 4 },
  { usdAmount: 80, daysAgo: 6, recipient: "@sofia.safesend" },
  { usdAmount: 120, daysAgo: 9, recipient: "@carlos" },
  { usdAmount: 60, daysAgo: 12 },
  { usdAmount: 200, daysAgo: 15, recipient: "@sofia.safesend" },
  { usdAmount: 35, daysAgo: 18 },
  { usdAmount: 95, daysAgo: 21, recipient: "@carlos" },
];

export function baselineHistory(now: number): RiskHistoryItem[] {
  return BASELINE.map(({ usdAmount, daysAgo, recipient }) => ({
    usdAmount,
    recipient,
    createdAt: now - daysAgo * DAY_MS,
  }));
}

function mean(values: number[]) {
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function standardDeviation(values: number[], avg: number) {
  return Math.sqrt(values.reduce((sum, v) => sum + (v - avg) ** 2, 0) / values.length);
}

function money(value: number) {
  return `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function assessRisk(input: RiskInput): RiskAssessment {
  const { amountUsd, balanceUsd, history, now, recipient, operation } = input;
  let score = 0;
  const reasons: string[] = [];

  // 1. Unusual amount: z-score against past outgoing amounts.
  const amounts = history.map((h) => h.usdAmount).filter((v) => v > 0);
  if (amounts.length >= 3) {
    const avg = mean(amounts);
    const sd = standardDeviation(amounts, avg);
    const z = sd > 0 ? (amountUsd - avg) / sd : 0;
    if (z >= 2) {
      score += z >= 3 ? 40 : 25;
      reasons.push(`Monto ${(amountUsd / avg).toFixed(1)} veces mayor a tu promedio (${money(avg)})`);
    }
  }

  // 2. Share of the available balance.
  if (balanceUsd > 0) {
    const share = amountUsd / balanceUsd;
    if (share >= 0.5) {
      score += share >= 0.8 ? 35 : 20;
      reasons.push(`Usa el ${Math.round(share * 100)}% de tu saldo disponible`);
    }
  }

  // 3. Velocity: this would be the 3rd+ operation within 5 minutes.
  const recent = history.filter((h) => now.getTime() - h.createdAt <= VELOCITY_WINDOW_MS).length;
  if (recent >= 2) {
    score += 25;
    reasons.push(`${recent + 1} operaciones en menos de 5 minutos`);
  }

  // 4. First transfer to this recipient.
  if (operation === "transfer" && recipient) {
    const known = history.some((h) => h.recipient?.toLowerCase() === recipient.toLowerCase());
    if (!known) {
      score += 15;
      reasons.push(`Primera vez que le envías a ${recipient}`);
    }
  }

  // 5. Unusual hour (00:00 – 05:59).
  const hour = now.getHours();
  if (hour < 6) {
    score += 10;
    reasons.push(`Horario inusual (${String(hour).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")})`);
  }

  score = Math.min(100, score);
  const level: RiskLevel =
    score >= RISK_THRESHOLDS.high ? "high" : score >= RISK_THRESHOLDS.medium ? "medium" : "low";
  return { score, level, reasons };
}
