import { useState } from "react";
import { ArrowLeft, QrCode, Store } from "lucide-react";
import { useWallet, type Receipt } from "@/lib/wallet-store";
import { SuccessOverlay } from "./BeloBrand";
import { ParticleField } from "./ParticleField";

const MERCHANTS = [
  { name: "Café Pacífico", amount: 12.5, city: "Buenos Aires" },
  { name: "Cowork Nómada", amount: 35.0, city: "Ciudad de México" },
  { name: "Mercado Pix BR", amount: 24.8, city: "São Paulo" },
] as const;

// Deterministic decorative QR matrix (21x21) for demo display
const QR_MODULES: [number, number][] = [
  [0, 8], [1, 8], [2, 10], [3, 9], [4, 8], [5, 11], [6, 9], [7, 8], [8, 0], [8, 2], [8, 4], [8, 6],
  [8, 8], [8, 12], [8, 14], [8, 16], [8, 19], [9, 1], [9, 3], [9, 7], [9, 11], [9, 13], [9, 17],
  [10, 0], [10, 4], [10, 6], [10, 12], [10, 15], [10, 18], [10, 20], [11, 2], [11, 5], [11, 13],
  [11, 16], [11, 19], [12, 1], [12, 3], [12, 7], [12, 11], [12, 14], [12, 17], [12, 20], [13, 8],
  [13, 10], [13, 12], [13, 15], [13, 18], [14, 9], [14, 11], [14, 14], [14, 16], [14, 19], [15, 8],
  [15, 13], [15, 17], [15, 20], [16, 10], [16, 12], [16, 15], [16, 18], [17, 9], [17, 11], [17, 14],
  [17, 19], [18, 8], [18, 13], [18, 16], [18, 20], [19, 10], [19, 12], [19, 15], [19, 17], [20, 9],
  [20, 14], [20, 18], [20, 20], [2, 12], [4, 10], [5, 12], [6, 11], [1, 11], [3, 12], [7, 12],
];

function DemoQrSvg() {
  const finderPositions = [
    [0, 0],
    [14, 0],
    [0, 14],
  ] as const;

  return (
    <svg viewBox="0 0 21 21" className="h-48 w-48" role="img" aria-label="Código QR de pago SafeSend AI">
      {finderPositions.map(([fx, fy]) => (
        <g key={`${fx}-${fy}`}>
          <rect x={fx} y={fy} width={7} height={7} rx={1.2} fill="none" stroke="var(--foreground)" strokeWidth={1.1} />
          <rect x={fx + 2} y={fy + 2} width={3} height={3} rx={0.6} fill="var(--primary)" />
        </g>
      ))}
      {QR_MODULES.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x + 0.12} y={y + 0.12} width={0.76} height={0.76} rx={0.22} fill="var(--foreground)" />
      ))}
      {/* Center Belo badge */}
      <rect x={8.2} y={8.2} width={4.6} height={4.6} rx={1.1} fill="var(--background)" stroke="var(--mint)" strokeWidth={0.35} />
      <path d="M9.3 11.1C9.9 11.9 11.1 11.9 11.7 11.1" stroke="var(--mint)" strokeWidth={0.55} strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function QrPayScreen({ onBack }: { onBack: () => void }) {
  const { totalBalanceUsd: balanceUsd, simulateQrPayment } = useWallet();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [paid, setPaid] = useState<{ merchant: string; amount: string; receipt?: Receipt | undefined } | null>(null);

  const selected = MERCHANTS[selectedIndex] ?? MERCHANTS[0];

  const [busy, setBusy] = useState(false);

  const handleSimulate = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);
    const res = await simulateQrPayment(selected.name, selected.amount);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? "No se pudo simular el pago.");
      return;
    }
    setPaid({ merchant: selected.name, amount: `$${selected.amount.toFixed(2)} USD`, receipt: res.receipt });
  };

  if (paid) {
    return (
      <SuccessOverlay
        title="¡Pago QR confirmado!"
        amount={paid.amount}
        detail={`Pagaste en ${paid.merchant} con acreditación instantánea desde tu saldo USD.`}
        onDone={onBack}
        receipt={paid.receipt}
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
          <h1 className="text-xl font-medium tracking-wide text-foreground">Pagar con QR</h1>
          <p className="text-xs text-muted-foreground">
            Disponible: ${balanceUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
          </p>
        </div>
      </header>

      {/* QR Frame */}
      <div className="glass-card interactive-card relative flex flex-col items-center overflow-hidden rounded-[30px] p-6 text-center">
        <ParticleField />
        <div className="soft-inset relative rounded-[26px] p-5">
          <DemoQrSvg />
        </div>
        <p className="mt-4 text-sm font-medium text-foreground">{selected.name}</p>
        <p className="text-xs text-muted-foreground">{selected.city} · QR interoperable LATAM</p>
        <p className="mt-2 font-display text-2xl font-light text-mint tabular-nums">
          ${selected.amount.toFixed(2)} USD
        </p>
      </div>

      {/* Demo Merchant Picker */}
      <div className="space-y-2">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Comercio de ejemplo</p>
        <div className="grid grid-cols-3 gap-2">
          {MERCHANTS.map((m, idx) => {
            const active = idx === selectedIndex;
            return (
              <button
                key={m.name}
                type="button"
                onClick={() => {
                  setError(null);
                  setSelectedIndex(idx);
                }}
                className={`rounded-2xl p-2.5 text-left transition-all border ${
                  active
                    ? "soft-inset border-primary/25 bg-accent/60 text-primary shadow-soft"
                    : "soft-key text-muted-foreground hover:-translate-y-0.5 hover:text-primary"
                }`}
              >
                <Store className="mb-1.5 h-4 w-4 text-primary" strokeWidth={1.5} />
                <p className="truncate text-xs font-medium text-foreground">{m.name}</p>
                <p className="text-[11px] text-mint tabular-nums">${m.amount.toFixed(2)}</p>
              </button>
            );
          })}
        </div>
      </div>

      {error && <p className="text-center text-xs font-medium text-destructive">{error}</p>}

      <button
        type="button"
        onClick={() => { void handleSimulate(); }}
        disabled={busy}
        className="liquid-button flex w-full items-center justify-center gap-2 rounded-full py-4 text-sm font-bold tracking-wide"
      >
        <QrCode className="h-4 w-4" strokeWidth={1.5} />
        Simular pago (${selected.amount.toFixed(2)})
      </button>
    </div>
  );
}