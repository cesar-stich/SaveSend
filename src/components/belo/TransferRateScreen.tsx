import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, Radar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { USD_RATES } from "@/lib/wallet-store";
import { CountryFlag, type TransferContact } from "./TransferContactsSheet";
import { ParticleField } from "./ParticleField";
import { PEN_PER_USD } from "@/lib/best-rate";

export { PEN_PER_USD };

export interface DestinationCurrencyMeta {
  code: string;
  symbol: string;
  label: string;
  perUsd: number;
  interestRate: number;
  interestPercent: string;
  savingsPercent: number;
  scanCosts: [string, string, string, string];
}

export const COUNTRY_CURRENCY_MAP: Record<TransferContact["countryCode"], DestinationCurrencyMeta> = {
  ES: {
    code: "EUR",
    symbol: "€",
    label: "Euros",
    perUsd: 1 / USD_RATES.EUR,
    interestRate: 0.012,
    interestPercent: "1.2%",
    savingsPercent: 65,
    scanCosts: ["0.12 EUR", "0.15 EUR", "0.18 EUR", "0.35 EUR"],
  },
  AR: {
    code: "ARS",
    symbol: "$",
    label: "Pesos ARS",
    perUsd: 1050,
    interestRate: 0.013,
    interestPercent: "1.3%",
    savingsPercent: 65,
    scanCosts: ["135 ARS", "170 ARS", "205 ARS", "390 ARS"],
  },
  MX: {
    code: "MXN",
    symbol: "$",
    label: "Pesos MXN",
    perUsd: 17.2,
    interestRate: 0.012,
    interestPercent: "1.2%",
    savingsPercent: 66,
    scanCosts: ["2.20 MXN", "2.80 MXN", "3.35 MXN", "6.40 MXN"],
  },
  BR: {
    code: "BRL",
    symbol: "R$",
    label: "Reales",
    perUsd: 1 / USD_RATES.BRL,
    interestRate: 0.013,
    interestPercent: "1.3%",
    savingsPercent: 66,
    scanCosts: ["0.65 BRL", "0.82 BRL", "0.98 BRL", "1.90 BRL"],
  },
  US: {
    code: "USD",
    symbol: "$",
    label: "Dólares",
    perUsd: 1,
    interestRate: 0.011,
    interestPercent: "1.1%",
    savingsPercent: 66,
    scanCosts: ["0.13 USD", "0.16 USD", "0.20 USD", "0.38 USD"],
  },
  CO: {
    code: "COP",
    symbol: "$",
    label: "Pesos COP",
    perUsd: 4100,
    interestRate: 0.013,
    interestPercent: "1.3%",
    savingsPercent: 65,
    scanCosts: ["530 COP", "660 COP", "790 COP", "1,520 COP"],
  },
};

function formatCompactNumber(val: number) {
  return Number.isInteger(val)
    ? val.toLocaleString("en-US")
    : val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function TransferRateScreen({
  contact,
  amount,
  inputMode,
  onBack,
  onAccept,
}: {
  contact: TransferContact;
  amount: number;
  inputMode: "recipient" | "pen";
  onBack: () => void;
  onAccept: () => void;
}) {
  const [visibleLines, setVisibleLines] = useState(1);
  const [scanDone, setScanDone] = useState(false);
  const dest = COUNTRY_CURRENCY_MAP[contact.countryCode];

  useEffect(() => {
    const timers = [
      setTimeout(() => setVisibleLines(2), 140),
      setTimeout(() => setVisibleLines(3), 280),
      setTimeout(() => setVisibleLines(4), 420),
      setTimeout(() => setScanDone(true), 650),
    ];
    return () => timers.forEach(clearTimeout);
  }, []);

  const usdEquivalent = inputMode === "pen" ? amount / PEN_PER_USD : amount / dest.perUsd;
  const penTotal = inputMode === "pen" ? amount : usdEquivalent * PEN_PER_USD;
  const interestPen = penTotal * dest.interestRate;
  const totalToPayPen = penTotal + interestPen;
  const recipientAmount = inputMode === "recipient" ? amount : usdEquivalent * dest.perUsd;

  // Route costs come from the real fee of this transfer, so the winner's cost is exactly
  // the commission charged. Other routes are reference multiples (simulated quotes).
  const routeCost = (factor: number) => `S/ ${(interestPen * factor).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const TRADITIONAL_FACTOR = 2.9;
  const savingsPercent = Math.round((1 - 1 / TRADITIONAL_FACTOR) * 100);
  const scanSteps = [
    { label: `Analizando USDC en Solana... Costo: ${routeCost(1)}`, winner: true },
    { label: `Analizando USDT en Tron... Costo: ${routeCost(1.25)}`, winner: false },
    { label: `Analizando XRP... Costo: ${routeCost(1.6)}`, winner: false },
    { label: `Analizando transferencia tradicional... Costo: ${routeCost(TRADITIONAL_FACTOR)}`, winner: false },
  ];

  const intentText =
    inputMode === "recipient"
      ? `Quiero enviar ${formatCompactNumber(amount)} ${dest.code} a ${contact.countryName}`
      : `Quiero enviar S/ ${formatCompactNumber(amount)} PEN a ${contact.countryName}`;

  return (
    <AnimatePresence mode="wait">
      {!scanDone ? (
        <motion.div
          key="scanning"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.25 }}
          className="flex min-h-screen flex-col justify-between bg-transparent px-5 pt-6 pb-8 text-foreground sm:px-7"
        >
          <header className="flex items-center gap-3">
            <Button variant="secondary" size="icon" onClick={onBack} aria-label="Volver al monto" className="size-10 shrink-0 rounded-full">
              <ChevronLeft className="size-5" />
            </Button>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-bold leading-tight">Buscando mejor ruta</h1>
              <p className="truncate text-xs text-muted-foreground">{intentText}</p>
            </div>
          </header>

          <div className="my-auto space-y-5 py-6">
            <div className="flex flex-col items-center">
              <div className="glass-card relative flex size-24 items-center justify-center rounded-full">
                <motion.span
                  className="absolute inset-0 rounded-full border-2 border-electric-cyan/60"
                  initial={{ scale: 0.75, opacity: 0.9 }}
                  animate={{ scale: 1.55, opacity: 0 }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: "easeOut" }}
                />
                <motion.span
                  className="absolute inset-2 rounded-full border border-primary/40"
                  initial={{ scale: 0.8, opacity: 0.8 }}
                  animate={{ scale: 1.35, opacity: 0 }}
                  transition={{ duration: 1.5, delay: 0.45, repeat: Infinity, ease: "easeOut" }}
                />
                <motion.div
                  className="absolute inset-1 rounded-full"
                  style={{
                    background:
                      "conic-gradient(from 0deg, transparent 0deg, color-mix(in oklab, var(--electric-cyan) 42%, transparent) 75deg, transparent 90deg)",
                  }}
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }}
                />
                <div className="relative z-10 flex size-14 items-center justify-center rounded-full border border-border bg-card">
                  <Radar className="size-7 text-primary" />
                </div>
              </div>
              <p className="mt-3 text-xs font-semibold text-muted-foreground">
                Comparando opciones para pagar menos...
              </p>
            </div>

            <div className="glass-card relative overflow-hidden rounded-[26px] p-4" aria-live="polite">
              <ParticleField />
              <div className="space-y-2 font-mono text-xs">
                {scanSteps.slice(0, visibleLines).map((item) => (
                  <motion.p
                    key={item.label}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.28 }}
                    className="soft-inset relative rounded-xl px-3 py-2 text-muted-foreground"
                  >
                    <span className="mr-1.5 text-primary">&gt;</span>
                    {item.label}
                  </motion.p>
                ))}
              </div>
            </div>
          </div>

          <div className="h-13" aria-hidden="true" />
        </motion.div>
      ) : (
        <motion.div
          key="result"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.32, ease: "easeOut" }}
          className="flex min-h-screen flex-col justify-between bg-transparent px-5 pt-6 pb-8 text-foreground sm:px-7"
        >
          <header className="flex items-center justify-between gap-3">
            <Button variant="secondary" size="icon" onClick={onBack} aria-label="Volver al monto" className="size-10 shrink-0 rounded-full">
              <ChevronLeft className="size-5" />
            </Button>
            <div className="glass-card flex min-w-0 items-center gap-2 rounded-full px-3 py-2">
              <CountryFlag code={contact.countryCode} className="size-4" />
              <span className="truncate text-sm font-semibold">{contact.name}</span>
            </div>
            <div className="size-10 shrink-0" aria-hidden="true" />
          </header>

          <section className="my-auto py-4">
            <div className="route-winner-glow relative overflow-hidden rounded-[30px] bg-card p-6">
              <ParticleField />
              <div className="flex flex-col items-center text-center">
                <span className="rounded-full bg-mint/10 px-3 py-1 text-xs font-semibold text-mint">
                  Ahorras {savingsPercent}% frente a un banco
                </span>

                <p className="mt-5 text-xs font-medium text-muted-foreground">Envías</p>
                <div className="mt-1 flex items-center justify-center gap-2.5">
                  <CountryFlag code={contact.countryCode} className="size-8" />
                  <p className="text-5xl leading-none font-extrabold tracking-tight tabular-nums text-foreground">
                    {dest.symbol}{formatCompactNumber(recipientAmount)}
                  </p>
                  <span className="self-end pb-1 text-sm font-bold text-muted-foreground">{dest.code}</span>
                </div>
              </div>

              <div className="mt-7 space-y-2.5">
                <div className="soft-inset relative flex items-center justify-between rounded-2xl px-4 py-3.5">
                  <span className="text-sm font-medium text-muted-foreground">Comisión</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs text-muted-foreground tabular-nums">
                      S/ {interestPen.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                    <span className="text-lg font-extrabold tabular-nums text-mint">{dest.interestPercent}</span>
                  </div>
                </div>

                <div className="relative flex items-center justify-between rounded-2xl bg-accent/65 px-4 py-4 shadow-soft">
                  <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
                    <CountryFlag code="PE" className="size-4" />
                    Total a pagar
                  </span>
                  <span className="text-xl font-extrabold tabular-nums text-foreground">
                    S/ {totalToPayPen.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </div>
          </section>

          <Button type="button" onClick={onAccept} className="liquid-button h-13 w-full rounded-full text-base font-bold">
            Enviar
          </Button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}