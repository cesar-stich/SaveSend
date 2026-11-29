import type { Transaction } from "./wallet-store";

// Spending stats for the "Mis gastos" screen. Simulated history (consistent with the
// $640 monthly total) plus every real QR payment / transfer made during the demo.

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEKDAY_SHORT = ["D", "L", "M", "M", "J", "V", "S"];
const WEEKDAY_LONG = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** Simulated USD spent per day, from 6 days ago to today. Sums to 186. */
const BASE_LAST_7_DAYS = [18, 26, 14, 32, 22, 48, 26];
const BASE_MOVES_LAST_7_DAYS = [1, 2, 1, 2, 1, 3, 2];
/** Simulated USD per week of the month (oldest → current). Sums to 640. */
const BASE_WEEKS = [142, 158, 154, 186];

export type SpendCategory = "qr" | "transfer" | "swap" | "other";

export const CATEGORY_META: Record<SpendCategory, { label: string; emoji: string; color: string }> = {
  qr: { label: "Compras con QR", emoji: "🛒", color: "var(--primary)" },
  transfer: { label: "Envíos al exterior", emoji: "✈️", color: "var(--violet)" },
  swap: { label: "Cambios de moneda", emoji: "🔁", color: "var(--mint)" },
  other: { label: "Otros", emoji: "📦", color: "var(--lavender)" },
};

const BASE_CATEGORIES: Record<SpendCategory, number> = { qr: 210, transfer: 280, swap: 90, other: 60 };

export interface DayBar {
  label: string;
  longLabel: string;
  amount: number;
  moves: number;
  isToday: boolean;
}

export interface SpendingStats {
  week: DayBar[];
  weekTotal: number;
  previousWeekTotal: number;
  weekChangePct: number;
  dailyAverage: number;
  topDay: DayBar;
  month: { label: string; amount: number; isCurrent: boolean }[];
  monthTotal: number;
  categories: { key: SpendCategory; amount: number; pct: number }[];
  savedFeesPen: number;
}

function startOfDay(ms: number) {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function computeSpendingStats(transactions: Transaction[], nowMs: number): SpendingStats {
  const today = startOfDay(nowMs);
  const week: DayBar[] = BASE_LAST_7_DAYS.map((amount, i) => {
    const date = new Date(today - (6 - i) * DAY_MS);
    return {
      label: WEEKDAY_SHORT[date.getDay()] ?? "",
      longLabel: `${WEEKDAY_LONG[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`,
      amount,
      moves: BASE_MOVES_LAST_7_DAYS[i] ?? 0,
      isToday: i === 6,
    };
  });

  const categories = { ...BASE_CATEGORIES };
  let demoSpend = 0;
  for (const tx of transactions) {
    if (typeof tx.createdAt !== "number" || tx.usdImpact >= 0) continue;
    const amount = -tx.usdImpact;
    demoSpend += amount;
    const daysAgo = Math.floor((today - startOfDay(tx.createdAt)) / DAY_MS);
    const bar = week[6 - daysAgo];
    if (bar) {
      bar.amount += amount;
      bar.moves += 1;
    }
    categories[tx.type === "payment" ? "qr" : tx.type === "transfer" ? "transfer" : "other"] += amount;
  }

  const round = (n: number) => Math.round(n * 100) / 100;
  week.forEach((bar) => { bar.amount = round(bar.amount); });
  const weekTotal = round(week.reduce((s, b) => s + b.amount, 0));
  const previousWeekTotal = BASE_WEEKS[2] ?? 0;
  const monthAmounts = BASE_WEEKS.map((amount, i) => (i === BASE_WEEKS.length - 1 ? weekTotal : amount));
  const monthTotal = round(monthAmounts.reduce((s, n) => s + n, 0));
  const catTotal = Object.values(categories).reduce((s, n) => s + n, 0) || 1;

  return {
    week,
    weekTotal,
    previousWeekTotal,
    weekChangePct: Math.round(((weekTotal - previousWeekTotal) / previousWeekTotal) * 100),
    dailyAverage: round(weekTotal / 7),
    topDay: week.reduce((top, bar) => (bar.amount > top.amount ? bar : top), week[0]!),
    month: monthAmounts.map((amount, i) => ({ label: `Sem ${i + 1}`, amount: round(amount), isCurrent: i === monthAmounts.length - 1 })),
    monthTotal,
    categories: (Object.keys(categories) as SpendCategory[])
      .map((key) => ({ key, amount: round(categories[key]), pct: Math.round((categories[key] / catTotal) * 100) }))
      .sort((a, b) => b.amount - a.amount),
    // Traditional remittance ≈ 3 % fee vs ≈ 1.2 % via the stablecoin route.
    savedFeesPen: round(categories.transfer * 0.018 * 3.75),
  };
}

export function formatUsd(value: number) {
  return `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
