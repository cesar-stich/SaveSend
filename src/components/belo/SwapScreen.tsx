import { useState } from "react";
import { ArrowLeft, ArrowLeftRight, RefreshCw } from "lucide-react";
import {
  CURRENCY_META,
  convertCurrency,
  formatCurrencyAmount,
  useWallet,
  type CurrencyCode,
} from "@/lib/wallet-store";
import { SuccessOverlay } from "./BeloBrand";

const CURRENCIES: CurrencyCode[] = ["USD", "EUR", "BRL", "BTC"];
const PRESETS = [50, 100, 250, 500];

export function SwapScreen({ onBack }: { onBack: () => void }) {
  const { balanceUsd, holdings, executeSwap } = useWallet();
  const [fromCurrency, setFromCurrency] = useState<CurrencyCode>("USD");
  const [toCurrency, setToCurrency] = useState<CurrencyCode>("EUR");
  const [amountInput, setAmountInput] = useState("100");
  const availableOf = (currency: CurrencyCode) => (currency === "USD" ? balanceUsd : holdings[currency]);
  const [error, setError] = useState<string | null>(null);
  const [swapResult, setSwapResult] = useState<{ from: string; to: string } | null>(null);

  const amount = Number(amountInput) || 0;
  const converted = convertCurrency(amount, fromCurrency, toCurrency);
  const unitRate = convertCurrency(1, fromCurrency, toCurrency);

  const handleFlip = () => {
    setError(null);
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  const handleSwap = () => {
    const res = executeSwap(fromCurrency, toCurrency, amount);
    if (!res.ok) {
      setError(res.error ?? "No se pudo realizar el intercambio.");
      return;
    }
    setSwapResult({
      from: formatCurrencyAmount(amount, fromCurrency),
      to: formatCurrencyAmount(res.converted, toCurrency),
    });
  };

  if (swapResult) {
    return (
      <SuccessOverlay
        title="¡Intercambio completado!"
        amount={swapResult.to}
        detail={`Convertiste ${swapResult.from} a ${swapResult.to}. Ahora tienes ${formatCurrencyAmount(availableOf(toCurrency), toCurrency)} en ${toCurrency} y ${formatCurrencyAmount(availableOf(fromCurrency), fromCurrency)} en ${fromCurrency}.`}
        onDone={onBack}
      />
    );
  }

  return (
    <div className="space-y-5 px-5 pt-5 pb-28 animate-fade-slide">
      <header className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Volver al inicio"
          className="soft-key flex h-10 w-10 items-center justify-center rounded-full text-foreground"
        >
          <ArrowLeft className="h-5 w-5" strokeWidth={1.5} />
        </button>
        <div>
          <h1 className="text-xl font-medium tracking-wide text-foreground">Intercambiar</h1>
          <p className="text-xs text-muted-foreground">
            Tienes {formatCurrencyAmount(availableOf(fromCurrency), fromCurrency)} en {fromCurrency} para cambiar
          </p>
        </div>
      </header>

      {/* Two-column Swap interface */}
      <div className="relative grid grid-cols-2 gap-3">
        {/* From column */}
        <div className="glass-card interactive-card space-y-3 rounded-[26px] p-4">
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Envías</span>
          <select
            aria-label="Moneda origen"
            value={fromCurrency}
            onChange={(e) => {
              setError(null);
              const next = e.target.value as CurrencyCode;
              if (next === toCurrency) setToCurrency(fromCurrency);
              setFromCurrency(next);
            }}
            className="w-full rounded-xl bg-background/70 px-3 py-2 text-sm font-semibold text-foreground border border-border focus:border-primary focus:outline-none"
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c} className="bg-card text-foreground">
                {c} · {CURRENCY_META[c].symbol}
              </option>
            ))}
          </select>
          <div>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              aria-label="Monto a intercambiar"
              value={amountInput}
              onChange={(e) => {
                setError(null);
                setAmountInput(e.target.value);
              }}
              className="w-full bg-transparent font-display text-2xl font-light text-foreground tabular-nums focus:outline-none"
              placeholder="0.00"
            />
            <p className="mt-1 text-[11px] text-muted-foreground">{CURRENCY_META[fromCurrency].name}</p>
            <button
              type="button"
              onClick={() => { setError(null); setAmountInput(String(availableOf(fromCurrency))); }}
              className="mt-1 text-[11px] font-semibold text-primary"
            >
              Disponible: {formatCurrencyAmount(availableOf(fromCurrency), fromCurrency)} · Usar todo
            </button>
          </div>
        </div>

        {/* To column */}
        <div className="glass-card interactive-card space-y-3 rounded-[26px] border-primary/20 p-4">
          <span className="text-[11px] font-medium uppercase tracking-wider text-mint">Recibes</span>
          <select
            aria-label="Moneda destino"
            value={toCurrency}
            onChange={(e) => {
              setError(null);
              const next = e.target.value as CurrencyCode;
              if (next === fromCurrency) setFromCurrency(toCurrency);
              setToCurrency(next);
            }}
            className="w-full rounded-xl bg-background/70 px-3 py-2 text-sm font-semibold text-foreground border border-border focus:border-mint focus:outline-none"
          >
            {CURRENCIES.map((c) => (
              <option key={c} value={c} className="bg-card text-foreground">
                {c} · {CURRENCY_META[c].symbol}
              </option>
            ))}
          </select>
          <div>
            <p className="truncate font-display text-2xl font-light text-mint tabular-nums">
              {toCurrency === "BTC"
                ? converted.toFixed(6)
                : converted.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">{CURRENCY_META[toCurrency].name}</p>
          </div>
        </div>

        {/* Center Flip Button */}
        <button
          type="button"
          onClick={handleFlip}
          aria-label="Invertir monedas"
          className="liquid-button absolute left-1/2 top-1/2 z-10 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-primary-foreground hover:-translate-x-1/2 hover:-translate-y-1/2 hover:scale-105 active:-translate-x-1/2 active:-translate-y-1/2 active:scale-95"
        >
          <ArrowLeftRight className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>

      {/* Quick amount chips */}
      <div className="flex gap-2">
        {PRESETS.map((val) => (
          <button
            key={val}
            type="button"
            onClick={() => {
              setError(null);
              setAmountInput(fromCurrency === "BTC" ? (val / 65000).toFixed(6) : String(val));
            }}
            className="soft-key flex-1 rounded-xl py-2 text-xs font-semibold text-muted-foreground hover:text-primary"
          >
            {fromCurrency === "BTC" ? `$${val}` : `${CURRENCY_META[fromCurrency].symbol}${val}`}
          </button>
        ))}
      </div>

      {/* Simulated quote box */}
      <div className="glass-card space-y-2.5 rounded-2xl p-4 text-xs">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <RefreshCw className="h-3.5 w-3.5 text-primary" strokeWidth={1.5} />
            Cotización simulada
          </span>
          <span className="font-medium text-foreground tabular-nums">
            1 {fromCurrency} = {toCurrency === "BTC" ? unitRate.toFixed(6) : unitRate.toFixed(4)} {toCurrency}
          </span>
        </div>
        <div className="flex items-center justify-between text-muted-foreground">
          <span>Comisión SafeSend AI</span>
          <span className="font-medium text-mint">0% · Sin costo</span>
        </div>
        <div className="border-t border-border pt-2.5 text-[11px] text-muted-foreground">
          Referencias: 1 BTC = $65,000 · 1 EUR = 1.08 USD · 1 BRL = 0.20 USD
        </div>
      </div>

      {error && <p className="text-center text-xs font-medium text-destructive">{error}</p>}

      <button
        type="button"
        onClick={handleSwap}
        disabled={amount <= 0 || fromCurrency === toCurrency}
        className="liquid-button w-full rounded-full py-4 text-sm font-bold tracking-wide"
      >
        Intercambiar ahora
      </button>
    </div>
  );
}