import { COUNTRY_CURRENCY_MAP, PEN_PER_USD } from "@/components/belo/TransferRateScreen";
import type { TransferContact } from "@/components/belo/TransferContactsSheet";

export type GuruInputMode = "recipient" | "pen";

export function parseGuruAmount(value: string) {
  const normalized = value.trim().replace(/\s/g, "").replace(",", ".");
  if (!/^\d*\.?\d{0,2}$/.test(normalized) || normalized === "" || normalized === ".") return 0;
  const amount = Number(normalized);
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
}

export function calculateGuruTransfer(
  amount: number,
  contact: TransferContact,
  inputMode: GuruInputMode,
) {
  const destination = COUNTRY_CURRENCY_MAP[contact.countryCode];
  const usdEquivalent = inputMode === "pen" ? amount / PEN_PER_USD : amount / destination.perUsd;
  const penTotal = inputMode === "pen" ? amount : usdEquivalent * PEN_PER_USD;
  const interestPen = penTotal * destination.interestRate;
  const totalToPayPen = penTotal + interestPen;
  const recipientAmount = inputMode === "recipient" ? amount : usdEquivalent * destination.perUsd;

  return {
    destination,
    usdEquivalent,
    penTotal,
    interestPen,
    totalToPayPen,
    totalUsd: totalToPayPen / PEN_PER_USD,
    recipientAmount,
  };
}
