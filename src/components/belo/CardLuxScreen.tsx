import { useEffect, useMemo, useState, type MouseEvent } from "react";
import { computeSpendingStats } from "@/lib/spending";
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck, Snowflake, Sparkles, Unlock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { authorizeWalletTransfer } from "@/lib/gate.functions";
import { DEMO_USER, useWallet } from "@/lib/wallet-store";
import { ParticleField } from "./ParticleField";
import { PasswordForm } from "./PasswordForm";

const REVEAL_SECONDS = 30;

export function CardLuxScreen({ onBack }: { onBack: () => void }) {
  const { cardFrozen, toggleCardFrozen, transactions } = useWallet();
  // Same numbers as "Mis gastos": today's spending and the month total.
  const spending = useMemo(() => computeSpendingStats(transactions, Date.now()), [transactions]);
  const monthlySpentUsd = spending.monthTotal;
  const [revealNumber, setRevealNumber] = useState(false);
  const [askPassword, setAskPassword] = useState(false);

  // Card data is shown only after the password, and hides itself after 30 s.
  useEffect(() => {
    if (!revealNumber) return;
    const timer = setTimeout(() => setRevealNumber(false), REVEAL_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [revealNumber]);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50 });

  const dailyLimit = 1500;
  const dailyUsed = Math.min(dailyLimit, spending.week[6]?.amount ?? 0);
  const monthlyLimit = 5000;
  const monthlyPct = Math.min(100, Math.round((monthlySpentUsd / monthlyLimit) * 100));
  const dailyPct = Math.round((dailyUsed / dailyLimit) * 100);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rotateX: (0.5 - y) * 16,
      rotateY: (x - 0.5) * 18,
      glareX: x * 100,
      glareY: y * 100,
    });
  };

  const resetTilt = () => {
    setTilt({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50 });
  };

  return (
    <div className="space-y-6 px-5 pt-6 pb-28 animate-fade-slide">
      <Button variant="secondary" onClick={onBack} className="gap-2 rounded-full px-4 text-muted-foreground"><ArrowLeft className="size-4" />Volver a Perfil</Button>
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.025em] text-foreground">Tarjeta LUX</h1>
          <p className="text-xs text-muted-foreground">Visa Virtual · Multimoneda global</p>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border ${
            cardFrozen
              ? "border-primary/40 bg-primary/12 text-primary"
              : "border-mint/40 bg-mint/12 text-mint"
          }`}
        >
          <span className={`h-2 w-2 rounded-full ${cardFrozen ? "bg-primary" : "bg-mint"}`} />
          {cardFrozen ? "Congelada" : "Activa"}
        </span>
      </header>

      {/* Interactive 3D Parallax Virtual Visa LUX Card */}
      <div className="[perspective:1000px]" onMouseMove={handleMouseMove} onMouseLeave={resetTilt}>
        <div
          style={{
            transform: `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
            transition: tilt.rotateX === 0 && tilt.rotateY === 0 ? "transform 400ms ease" : "transform 80ms linear",
          }}
          className={`relative aspect-[1.586/1] w-full overflow-hidden rounded-[30px] p-6 border transition-all duration-300 ${
            cardFrozen
              ? "border-primary/30 bg-gradient-to-br from-secondary via-card to-lavender/50 opacity-75 grayscale-[35%] shadow-soft"
              : "border-primary/20 bg-gradient-to-br from-card via-lavender/55 to-accent shadow-soft-hover"
          }`}
        >
          <ParticleField />
          {/* Dynamic cursor glare */}
          <div
            className="pointer-events-none absolute inset-0 opacity-40 transition-opacity"
            style={{
              background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, color-mix(in oklab, var(--primary) 24%, transparent), transparent 55%)`,
            }}
            aria-hidden="true"
          />

          <div className="relative z-10 flex h-full flex-col justify-between">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-primary" strokeWidth={1.5} />
                <span className="font-display text-sm font-medium tracking-[0.22em] text-foreground uppercase">
                  SafeSend LUX
                </span>
              </div>
              <span className="font-display text-lg font-semibold italic tracking-wider text-foreground/90">
                VISA
              </span>
            </div>

            <div className="space-y-1">
              <p className="font-display text-xl font-normal tracking-[0.18em] text-foreground tabular-nums">
                {revealNumber ? "4532  8910  3476  4829" : "••••  ••••  ••••  4829"}
              </p>
              {cardFrozen && (
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                  <Snowflake className="h-3.5 w-3.5" strokeWidth={1.5} />
                  Pagos pausados temporalmente
                </p>
              )}
            </div>

            <div className="flex items-end justify-between text-xs">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Titular</p>
                <p className="mt-0.5 font-medium tracking-wide text-foreground uppercase">{DEMO_USER.name}</p>
              </div>
              <div className="flex gap-5 text-right">
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Vence</p>
                  <p className="mt-0.5 font-medium text-foreground tabular-nums">09/29</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-muted-foreground">CVV</p>
                  <p className="mt-0.5 font-medium text-foreground tabular-nums">{revealNumber ? "742" : "•••"}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Card Controls */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={toggleCardFrozen}
          className={`flex items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-semibold transition-all ${
            cardFrozen ? "btn-belo-mint" : "btn-belo-ghost"
          }`}
        >
          {cardFrozen ? (
            <>
              <Unlock className="h-4 w-4" strokeWidth={1.5} />
              Descongelar
            </>
          ) : (
            <>
              <Lock className="h-4 w-4 text-primary" strokeWidth={1.5} />
              Congelar
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => (revealNumber ? setRevealNumber(false) : setAskPassword(true))}
          className="btn-belo-ghost flex items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-medium"
        >
          {revealNumber ? (
            <>
              <EyeOff className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
              Ocultar datos
            </>
          ) : (
            <>
              <Eye className="h-4 w-4 text-primary" strokeWidth={1.5} />
              Ver número
            </>
          )}
        </button>
      </div>
      {revealNumber && (
        <p className="-mt-3 text-center text-xs text-muted-foreground">Los datos se ocultarán solos en {REVEAL_SECONDS} segundos.</p>
      )}

      <Dialog open={askPassword} onOpenChange={setAskPassword}>
        <DialogContent className="max-w-[calc(100%-32px)] sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Ver datos de la tarjeta</DialogTitle>
            <DialogDescription>Por tu seguridad, ingresa tu clave para ver el número completo y el CVV.</DialogDescription>
          </DialogHeader>
          <PasswordForm
            verify={(password) => authorizeWalletTransfer({ data: { password } })}
            onSuccess={() => { setAskPassword(false); setRevealNumber(true); }}
            submitLabel="Ver datos"
          />
        </DialogContent>
      </Dialog>

      {/* Limits Summary */}
      <section className="glass-card space-y-4 rounded-3xl p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-medium tracking-wide text-foreground">Resumen de límites</h2>
          <ShieldCheck className="h-4 w-4 text-mint" strokeWidth={1.5} />
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Consumo diario</span>
            <span className="font-medium text-foreground tabular-nums">
              ${dailyUsed.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} /${dailyLimit.toLocaleString("en-US")} USD
            </span>
          </div>
          <div className="soft-inset h-2.5 overflow-hidden rounded-full">
            <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${dailyPct}%` }} />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-muted-foreground">Consumo mensual</span>
            <span className="font-medium text-foreground tabular-nums">
              ${monthlySpentUsd.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} /${monthlyLimit.toLocaleString("en-US")} USD
            </span>
          </div>
          <div className="soft-inset h-2.5 overflow-hidden rounded-full">
            <div className="h-full rounded-full bg-mint transition-all duration-500" style={{ width: `${monthlyPct}%` }} />
          </div>
        </div>
      </section>
    </div>
  );
}