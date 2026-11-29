import { useMemo, useState } from "react";
import { ArrowLeft, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import { useWallet } from "@/lib/wallet-store";
import { CATEGORY_META, computeSpendingStats, formatUsd } from "@/lib/spending";

type Period = "week" | "month";

export function StatsScreen({ onBack }: { onBack: () => void }) {
  const { transactions } = useWallet();
  const stats = useMemo(() => computeSpendingStats(transactions, Date.now()), [transactions]);
  const [period, setPeriod] = useState<Period>("week");
  const [selected, setSelected] = useState<number | null>(null);

  const bars =
    period === "week"
      ? stats.week.map((d) => ({ label: d.label, amount: d.amount, highlight: d.isToday, detail: `${d.longLabel} · ${formatUsd(d.amount)} · ${d.moves} ${d.moves === 1 ? "movimiento" : "movimientos"}` }))
      : stats.month.map((w) => ({ label: w.label, amount: w.amount, highlight: w.isCurrent, detail: `${w.label}${w.isCurrent ? " (actual)" : ""} · ${formatUsd(w.amount)}` }));
  const max = Math.max(...bars.map((b) => b.amount), 1);
  const average = period === "week" ? stats.dailyAverage : stats.monthTotal / stats.month.length;
  const avgPct = (average / max) * 100;
  const up = stats.weekChangePct >= 0;
  const transferShare = stats.categories.find((c) => c.key === "transfer")?.pct ?? 0;

  return (
    <div className="space-y-5 px-5 pt-6 pb-32 animate-fade-slide">
      <header className="flex items-center gap-3">
        <button type="button" onClick={onBack} aria-label="Volver al inicio" className="soft-key flex size-10 items-center justify-center rounded-full text-foreground">
          <ArrowLeft className="size-5" strokeWidth={1.5} />
        </button>
        <div>
          <h1 className="text-xl font-extrabold">Mis gastos</h1>
          <p className="text-xs text-muted-foreground">Total del mes: {formatUsd(stats.monthTotal)}</p>
        </div>
      </header>

      {/* Quick summary */}
      <section className="grid grid-cols-3 gap-2.5" aria-label="Resumen">
        <div className="glass-card rounded-[20px] p-3">
          <p className="text-[10px] text-muted-foreground">Esta semana</p>
          <p className="mt-1 text-base font-extrabold tabular-nums">{formatUsd(stats.weekTotal)}</p>
          <p className={`mt-0.5 inline-flex items-center gap-0.5 text-[10px] font-semibold ${up ? "text-destructive" : "text-mint"}`}>
            {up ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />}
            {up ? "+" : ""}{stats.weekChangePct}% vs. anterior
          </p>
        </div>
        <div className="glass-card rounded-[20px] p-3">
          <p className="text-[10px] text-muted-foreground">Promedio diario</p>
          <p className="mt-1 text-base font-extrabold tabular-nums">{formatUsd(stats.dailyAverage)}</p>
          <p className="mt-0.5 text-[10px] text-muted-foreground">últimos 7 días</p>
        </div>
        <div className="glass-card rounded-[20px] p-3">
          <p className="text-[10px] text-muted-foreground">Día que más gastaste</p>
          <p className="mt-1 text-base font-extrabold">{stats.topDay.longLabel.split(" ")[0]}</p>
          <p className="mt-0.5 text-[10px] text-muted-foreground tabular-nums">{formatUsd(stats.topDay.amount)}</p>
        </div>
      </section>

      {/* Chart */}
      <section className="glass-card space-y-4 rounded-[28px] p-5" aria-label="Gráfico de gastos">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold">{period === "week" ? "Últimos 7 días" : "Este mes por semana"}</h2>
          <div className="soft-inset flex rounded-full p-0.5" role="group" aria-label="Periodo">
            {(["week", "month"] as const).map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={period === p}
                onClick={() => { setPeriod(p); setSelected(null); }}
                className={`rounded-full px-3 py-1 text-[11px] font-bold ${period === p ? "liquid-button text-primary-foreground" : "text-muted-foreground"}`}
              >
                {p === "week" ? "Semana" : "Mes"}
              </button>
            ))}
          </div>
        </div>

        <div className="soft-inset rounded-2xl px-3 pb-2.5 pt-3">
          <div className="relative">
            <div
              className="pointer-events-none absolute inset-x-0 border-t border-dashed border-primary/50"
              // Bar area is 96px (h-24) sitting above ~34px of labels.
              style={{ bottom: `${34 + (avgPct / 100) * 96}px` }}
              aria-hidden="true"
            >
              <span className="absolute -top-4 right-0 text-[9px] font-semibold text-primary">promedio {formatUsd(average)}</span>
            </div>
            <div className={`grid gap-2 ${period === "week" ? "grid-cols-7" : "grid-cols-4"}`}>
              {bars.map((bar, i) => {
                const active = selected === i;
                return (
                  <button
                    key={`${bar.label}-${i}`}
                    type="button"
                    onClick={() => setSelected(active ? null : i)}
                    aria-label={bar.detail}
                    className="flex flex-col items-center gap-1"
                  >
                    <div className="flex h-24 w-full items-end justify-center">
                      <div
                        className={`rounded-full transition-all ${period === "week" ? "w-2.5" : "w-6"} ${
                          active || bar.highlight ? "bg-gradient-to-t from-primary to-violet" : "bg-lavender"
                        } ${active ? "ring-2 ring-primary/30" : ""}`}
                        style={{ height: `${Math.max(6, (bar.amount / max) * 100)}%` }}
                      />
                    </div>
                    <span className="text-[9px] font-semibold tabular-nums text-foreground">${Math.round(bar.amount)}</span>
                    <span className={`text-[10px] font-semibold ${bar.highlight ? "text-primary" : "text-muted-foreground"}`}>{bar.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <p className="min-h-4 text-center text-xs font-medium text-primary" aria-live="polite">
          {selected !== null ? bars[selected]?.detail : "Toca una barra para ver el detalle"}
        </p>
      </section>

      {/* Categories */}
      <section className="glass-card space-y-4 rounded-[28px] p-5" aria-label="Gastos por categoría">
        <h2 className="text-sm font-bold">¿En qué gastas?</h2>
        <div className="flex h-3 overflow-hidden rounded-full" aria-hidden="true">
          {stats.categories.map((c) => (
            <div key={c.key} style={{ width: `${c.pct}%`, background: CATEGORY_META[c.key].color }} />
          ))}
        </div>
        <ul className="space-y-2.5">
          {stats.categories.map((c) => (
            <li key={c.key} className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2">
                <span className="size-2.5 rounded-full" style={{ background: CATEGORY_META[c.key].color }} />
                {CATEGORY_META[c.key].emoji} {CATEGORY_META[c.key].label}
              </span>
              <span className="tabular-nums">
                <span className="font-bold">{formatUsd(c.amount)}</span>
                <span className="ml-1.5 text-xs text-muted-foreground">{c.pct}%</span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Guru tip */}
      <section className="soft-inset flex gap-3 rounded-[22px] p-4" aria-label="Consejo de Guru">
        <span className="liquid-button flex size-9 shrink-0 items-center justify-center rounded-xl text-primary-foreground">
          <Sparkles className="size-4" />
        </span>
        <p className="text-xs leading-relaxed text-muted-foreground">
          <span className="font-bold text-foreground">Consejo de Guru: </span>
          el {transferShare}% de tus gastos este mes fueron envíos al exterior. Al enviarlos por la ruta digital ahorraste
          aprox. <span className="font-bold text-primary">S/ {stats.savedFeesPen.toFixed(2)}</span> en comisiones frente a una transferencia tradicional.
        </p>
      </section>

      <p className="text-center text-[10px] text-muted-foreground">Historial simulado + tus operaciones de la demo</p>
    </div>
  );
}
