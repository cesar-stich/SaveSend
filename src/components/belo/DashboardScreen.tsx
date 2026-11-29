import { useMemo, useState } from "react";
import { ArrowLeftRight, BarChart3, Check, ChevronRight, CircleHelp, Copy, Eye, EyeOff, QrCode, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CURRENCY_META, DEMO_USER, formatCurrencyAmount, totalValueUsd, useWallet, type CurrencyCode, type ForeignCurrency, type WalletView } from "@/lib/wallet-store";
import { CURRENCY_FLAG_MAP, CountryFlag } from "./TransferContactsSheet";
import { computeSpendingStats } from "@/lib/spending";
import { BeloLogo } from "./BeloBrand";
import { ParticleField } from "./ParticleField";


export function DashboardScreen({ onNavigate, onStartTutorial }: { onNavigate: (view: WalletView) => void; onStartTutorial?: () => void }) {
  const { balanceUsd, holdings, balanceHidden, toggleBalanceHidden, transactions } = useWallet();
  const totalUsd = totalValueUsd(balanceUsd, holdings);
  const otherHoldings = (Object.keys(holdings) as ForeignCurrency[]).filter((c) => holdings[c] > 0);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const stats = useMemo(() => computeSpendingStats(transactions, Date.now()), [transactions]);
  const maxDay = Math.max(...stats.week.map((d) => d.amount), 1);

  // Only the currencies the user actually holds (any balance above zero).
  const heldCurrencies = (["USD", ...otherHoldings] as CurrencyCode[]).filter((c) =>
    c === "USD" ? balanceUsd > 0 : holdings[c as ForeignCurrency] > 0,
  );
  const symbol = "$";
  const shownBalance = totalUsd;
  const copyAlias = async () => {
    try { await navigator.clipboard.writeText(DEMO_USER.belotag); setCopied(true); setCopyError(false); setTimeout(() => setCopied(false), 1800); }
    catch { setCopyError(true); }
  };
  const quickActions = [
    { label: "Transferir", view: "transfer", icon: Send },
    { label: "Intercambiar", view: "swap", icon: ArrowLeftRight },
    { label: "Pagar QR", view: "qr", icon: QrCode },
  ] as const;
  const amount = shownBalance.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const [whole, fraction] = amount.split(".");

  return (
    <div className="px-5 pt-5 pb-32 sm:px-7 animate-fade-slide">
      <div className="mb-4 flex justify-center">
        <BeloLogo size="sm" />
      </div>
      <header className="flex items-center gap-3">
        <Button variant="secondary" size="icon" onClick={() => onNavigate("profile")} aria-label="Abrir perfil de Laura" className="relative size-11 shrink-0 rounded-full text-xs font-bold">
          {DEMO_USER.initials}<span className="absolute right-0 top-0 size-2.5 rounded-full border-2 border-card bg-primary" />
        </Button>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-medium text-muted-foreground">Tu espacio financiero</p>
          <p className="truncate text-sm font-bold">Hola, {DEMO_USER.name.split(" ")[0]}</p>
        </div>
        {onStartTutorial && (
          <button type="button" onClick={onStartTutorial} title="¿Cómo funciona? Ver tutorial" className="group flex shrink-0 flex-col items-center gap-1">
            <span className="flex size-11 items-center justify-center rounded-full bg-secondary text-secondary-foreground transition-transform group-hover:-translate-y-0.5"><CircleHelp className="size-5" /></span>
            <span className="text-[10px] font-semibold text-muted-foreground group-hover:text-primary">Ayuda</span>
          </button>
        )}
        <button type="button" onClick={() => onNavigate("stats")} title="Ver mis estadísticas de gastos" className="group flex shrink-0 flex-col items-center gap-1">
          <span className="flex size-11 items-center justify-center rounded-full bg-secondary text-secondary-foreground transition-transform group-hover:-translate-y-0.5"><BarChart3 className="size-5" /></span>
          <span className="text-[10px] font-semibold text-muted-foreground group-hover:text-primary">Mis gastos</span>
        </button>
      </header>

      <section data-tour="balance" className="glass-card interactive-card relative mt-6 overflow-hidden rounded-[32px] p-5 sm:p-6" aria-label="Saldo de la billetera">
        <ParticleField />
        <div className="pointer-events-none absolute -right-16 -top-20 size-48 rounded-full bg-lavender/45 blur-3xl" aria-hidden="true" />
        <div className="relative">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">Mi billetera</p>
              <h1 className="mt-1 text-xl font-extrabold">Tus monedas</h1>
            </div>
            <Button data-tour="alias" variant="ghost" size="sm" onClick={copyAlias} aria-label={copied ? "Alias copiado" : "Copiar mi alias"} title={copied ? "Alias copiado" : "Copiar mi alias"} className="soft-inset rounded-full text-xs hover:bg-secondary/70"><span className="hidden min-[400px]:inline">{copied ? "Copiado" : DEMO_USER.belotag}</span>{copied ? <Check /> : <Copy />}</Button>
          </div>

          {/* Main view: one row per currency the user actually holds. */}
          <ul className="mt-5 space-y-3" aria-label="Tus monedas">
            {heldCurrencies.length === 0 && <li className="text-sm text-muted-foreground">Aún no tienes saldo.</li>}
            {heldCurrencies.map((c) => {
              const amountInCurrency = c === "USD" ? balanceUsd : holdings[c as ForeignCurrency];
              const [intPart, decPart] = formatCurrencyAmount(amountInCurrency, c).split(".");
              return (
                <li key={c} className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-2.5">
                    <CountryFlag code={CURRENCY_FLAG_MAP[c].countryCode} className="size-7" />
                    <span>
                      <span className="block text-sm font-bold leading-tight">{c}</span>
                      <span className="block text-[11px] text-muted-foreground">{CURRENCY_META[c].name}</span>
                    </span>
                  </span>
                  <span className="text-2xl font-extrabold tracking-[-0.03em] tabular-nums" aria-label={balanceHidden ? `Saldo en ${c} oculto` : undefined}>
                    {balanceHidden ? "••••" : <>{intPart}{decPart !== undefined && <span className="text-muted-foreground/45">.{decPart}</span>}</>}
                  </span>
                </li>
              );
            })}
          </ul>

          {/* Secondary: everything added up in dollars. */}
          <div className="soft-inset mt-5 flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5">
            <div className="min-w-0">
              <p className="text-[11px] text-muted-foreground">Todo suma en dólares</p>
              <p className="text-base font-extrabold tabular-nums" aria-label={balanceHidden ? "Saldo total oculto" : `Saldo total ${symbol}${amount}`}>
                {balanceHidden ? "••••••" : `≈ ${symbol}${whole}.${fraction} USD`}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-primary"><span className="size-1.5 rounded-full bg-primary shadow-liquid" />En línea</span>
              <Button variant="secondary" size="icon" onClick={toggleBalanceHidden} aria-label={balanceHidden ? "Mostrar saldo" : "Ocultar saldo"} className="size-9 rounded-full text-muted-foreground">{balanceHidden ? <EyeOff /> : <Eye />}</Button>
            </div>
          </div>
          {copyError && <p role="alert" className="mt-2 text-xs text-destructive">No se pudo copiar. Tu alias es {DEMO_USER.belotag}.</p>}
        </div>
      </section>

      <section className="grid grid-cols-3 gap-3 py-7" aria-label="Accesos rápidos">
        {quickActions.map(({ label, view, icon: Icon }, index) => (
          <Button key={view} data-tour={view} variant="ghost" onClick={() => onNavigate(view)} className="glass-card interactive-card h-auto flex-col gap-2.5 rounded-[24px] px-2 py-4 text-[10px] font-semibold hover:bg-card sm:text-xs">
            <span className={`flex size-11 items-center justify-center rounded-2xl ${index === 0 ? "liquid-button text-primary-foreground" : "soft-inset text-primary"}`}><Icon className="size-5" strokeWidth={1.7} /></span>
            {label}
          </Button>
        ))}
      </section>

      <section className="glass-card interactive-card overflow-hidden rounded-[28px] p-5" aria-label="Gastos del mes">
        <div className="flex items-center justify-between"><h2 className="text-sm font-bold">Gastos del mes</h2><span className="soft-inset flex size-9 items-center justify-center rounded-xl"><BarChart3 className="size-4 text-primary" /></span></div>
        <div className="mt-4 flex items-end justify-between gap-2"><p className="text-3xl font-extrabold tabular-nums">{balanceHidden ? "••••" : `$${stats.monthTotal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}</p><span className="mb-1 inline-flex items-center gap-1 rounded-full bg-accent/70 px-2.5 py-1 text-[10px] font-semibold text-primary"><Check className="size-3" />Actualizado</span></div>
        <div className="soft-inset mt-6 grid grid-cols-7 gap-2 rounded-2xl px-3 pb-2.5 pt-3" aria-hidden="true">
          {stats.week.map((day, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <div className="flex h-20 w-full items-end justify-center">
                <div
                  className={`w-2.5 rounded-full ${day.isToday ? "bg-gradient-to-t from-primary to-violet" : "bg-lavender"}`}
                  style={{ height: `${Math.max(6, (day.amount / maxDay) * 100)}%` }}
                />
              </div>
              <span className={`text-[10px] font-semibold ${day.isToday ? "text-primary" : "text-muted-foreground"}`}>{day.label}</span>
            </div>
          ))}
        </div>
        <Button type="button" variant="ghost" onClick={() => onNavigate("stats")} className="mt-3 h-9 w-full justify-between rounded-full px-3 text-xs font-semibold text-primary">
          Ver detalle: categorías, promedio y más
          <ChevronRight className="size-4" />
        </Button>
      </section>
    </div>
  );
}
