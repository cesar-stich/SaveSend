import { Check, ChevronRight, Copy, CreditCard, LogOut, RotateCcw, Sparkles, Users } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DEMO_USER, useWallet } from "@/lib/wallet-store";
import { BeloLogo } from "./BeloBrand";
import { ParticleField } from "./ParticleField";

export function ProfileScreen({ onReplayOnboarding, onOpenCard, onLogout, onOpenContacts }: { onReplayOnboarding: () => void; onOpenCard: () => void; onLogout?: () => void; onOpenContacts?: () => void }) {
  const { totalBalanceUsd: balanceUsd, transactions, resetDemo, contacts } = useWallet();
  const [copied, setCopied] = useState(false);

  const handleCopyTag = async () => {
    try {
      await navigator.clipboard.writeText(DEMO_USER.belotag);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked: don't show a false "copied" check; the alias is visible on the button.
    }
  };

  return (
    <div className="space-y-5 px-5 pt-6 pb-32 animate-fade-slide">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">Tu cuenta</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-[-0.025em] text-foreground">Perfil</h1>
        </div>
        <BeloLogo size="sm" />
      </header>

      <section className="glass-card interactive-card relative flex items-center gap-4 overflow-hidden rounded-[28px] p-5">
        <ParticleField />
        <div className="soft-inset relative flex h-16 w-16 shrink-0 items-center justify-center rounded-[22px] font-display text-xl font-bold text-primary">
          {DEMO_USER.initials}
        </div>
        <div className="relative min-w-0 flex-1">
          <h2 className="truncate text-lg font-bold text-foreground">{DEMO_USER.name}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{DEMO_USER.role}</p>
          <button
            type="button"
            onClick={handleCopyTag}
            className="soft-inset mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold text-primary transition-all hover:-translate-y-0.5 hover:text-violet active:scale-95"
          >
            {DEMO_USER.belotag}
            {copied ? <Check className="h-3.5 w-3.5 text-primary" strokeWidth={1.5} /> : <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />}
          </button>
        </div>
      </section>

      <Button variant="outline" onClick={onOpenCard} className="h-auto w-full justify-start gap-3 rounded-[24px] px-4 py-4">
        <span className="liquid-button flex size-11 shrink-0 items-center justify-center rounded-2xl text-primary-foreground"><CreditCard className="size-5" /></span>
        <span className="flex-1 text-left text-sm font-bold">Tarjeta</span>
        <ChevronRight className="size-5 text-muted-foreground transition-transform duration-300 group-hover:translate-x-1" />
      </Button>

      {onOpenContacts && (
        <Button variant="outline" onClick={onOpenContacts} className="h-auto w-full justify-start gap-3 rounded-[24px] px-4 py-4">
          <span className="liquid-button flex size-11 shrink-0 items-center justify-center rounded-2xl text-primary-foreground"><Users className="size-5" /></span>
          <span className="flex-1 text-left">
            <span className="block text-sm font-bold">Mis contactos</span>
            <span className="block text-xs font-normal text-muted-foreground">{contacts.length} contactos · agrega o elimina</span>
          </span>
          <ChevronRight className="size-5 text-muted-foreground" />
        </Button>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="glass-card interactive-card rounded-[24px] p-4">
          <p className="text-xs text-muted-foreground">Saldo actual</p>
          <p className="mt-2 font-display text-xl font-extrabold text-primary tabular-nums">
            ${balanceUsd.toLocaleString("en-US", { minimumFractionDigits: 2 })}
          </p>
        </div>
        <div className="glass-card interactive-card rounded-[24px] p-4">
          <p className="text-xs text-muted-foreground">Operaciones demo</p>
          <p className="mt-2 font-display text-xl font-extrabold text-foreground tabular-nums">{transactions.length}</p>
        </div>
      </div>

      <div className="space-y-3 pt-1">
        <button
          type="button"
          onClick={resetDemo}
          className="btn-belo-ghost flex w-full items-center justify-center gap-2 rounded-full px-4 py-3.5 text-sm font-semibold"
        >
          <RotateCcw className="h-4 w-4 text-primary" strokeWidth={1.5} />
          Restablecer saldo y movimientos ($2,450.00)
        </button>
        <button
          type="button"
          onClick={onReplayOnboarding}
          className="btn-belo-ghost flex w-full items-center justify-center gap-2 rounded-full px-4 py-3.5 text-sm font-semibold"
        >
          <Sparkles className="h-4 w-4 text-primary" strokeWidth={1.5} />
          Ver pantalla de bienvenida
        </button>
        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-destructive/30 px-4 py-3.5 text-sm font-semibold text-destructive transition-colors hover:bg-destructive/8"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.5} />
            Cerrar sesión
          </button>
        )}
        <p className="text-center text-[10px] text-muted-foreground">Por seguridad, la sesión se cierra sola tras 15 minutos sin uso.</p>
      </div>
    </div>
  );
}
