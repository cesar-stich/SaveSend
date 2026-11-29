import { ChevronRight, Handshake, Zap } from "lucide-react";
import { BEST_RATE_WINDOW_S, merchantOffers, pickBestOffer } from "@/lib/best-rate";

export type SendMode = "normal" | "best";

const formatPen = (value: number) => `S/ ${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const formatPct = (rate: number) => `${(rate * 100).toLocaleString("en-US", { maximumFractionDigits: 2 })}%`;

/**
 * Content of the "¿Cómo quieres pagar?" window that opens after tapping Enviar:
 * pay right now at the current rate, or let the best-rate agent look for a cheaper merchant.
 */
export function SendModeChoice({
  basePen,
  normalTotalPen,
  normalFeeRate,
  onChoose,
}: {
  /** Amount before fees, in soles. */
  basePen: number;
  /** The "Total a pagar" already on screen, so both numbers always match. */
  normalTotalPen: number;
  normalFeeRate: number;
  onChoose: (mode: SendMode) => void;
}) {
  const bestFee = pickBestOffer(merchantOffers(normalFeeRate))?.feeRate ?? normalFeeRate;
  const options = [
    {
      mode: "normal" as const,
      icon: Zap,
      title: "Pagar al instante",
      detail: `Con la tasa actual · comisión ${formatPct(normalFeeRate)}`,
      timing: "Llega en segundos",
      total: formatPen(normalTotalPen),
      badge: null,
    },
    {
      mode: "best" as const,
      icon: Handshake,
      title: "Pagar con mejor tasa",
      detail: `Buscamos quién te cobra menos · comisión ~${formatPct(bestFee)}`,
      timing: `Puede demorar un poco más (hasta ${BEST_RATE_WINDOW_S} s)`,
      total: `~${formatPen(basePen * (1 + bestFee))}`,
      badge: `Ahorras ~${formatPen(Math.max(0, normalTotalPen - basePen * (1 + bestFee)))}`,
    },
  ];

  return (
    <div className="space-y-2.5">
      {options.map(({ mode, icon: Icon, title, detail, timing, total, badge }) => (
        <button
          key={mode}
          type="button"
          onClick={() => onChoose(mode)}
          className="group relative flex w-full items-center gap-3 rounded-2xl border border-border bg-card/70 p-3.5 text-left transition-all hover:border-primary/50 hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-primary">
            <Icon className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-bold">{title}</span>
            <span className="mt-0.5 block text-[11px] text-muted-foreground">{detail}</span>
            <span className="mt-0.5 block text-[11px] text-muted-foreground">{timing}</span>
            <span className="mt-1.5 flex flex-wrap items-center gap-2">
              <span className="text-sm font-extrabold tabular-nums">{total}</span>
              {badge && <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground">{badge}</span>}
            </span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
        </button>
      ))}
    </div>
  );
}
