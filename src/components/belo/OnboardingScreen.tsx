import { ArrowRight, Globe2, ShieldCheck, Zap } from "lucide-react";
import { BeloLogo } from "./BeloBrand";
import { ParticleField } from "./ParticleField";
import { Button } from "@/components/ui/button";

export function OnboardingScreen({ onStart }: { onStart: () => void }) {
  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden px-6 pt-12 pb-8">
      <ParticleField />
      <div className="pointer-events-none absolute left-1/2 top-16 size-64 -translate-x-1/2 rounded-full bg-lavender/35 blur-3xl" aria-hidden="true" />

      <div className="relative z-10 flex flex-col items-center text-center animate-fade-slide">
        <span className="glass-card rounded-[28px] p-4"><BeloLogo size="lg" /></span>
        <p className="mt-8 text-[11px] font-bold tracking-[0.22em] text-primary uppercase">
          Billetera multimoneda
        </p>
        <h1 className="mt-3 max-w-sm text-4xl font-extrabold leading-[1.12] tracking-[-0.035em] text-foreground">
          Tu pasaporte financiero
        </h1>
        <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">
          Cobra en dólares, cambia al instante y paga sin fronteras desde una sola cuenta diseñada para freelancers.
        </p>
      </div>

      <div className="relative z-10 my-7 space-y-3 animate-fade-slide" style={{ animationDelay: "100ms" }}>
        {[
          { icon: Globe2, title: "Multimoneda real", desc: "USD, EUR, BRL y BTC en un solo lugar" },
          { icon: Zap, title: "Envíos por alias", desc: "Envíos en segundos, con el total claro antes de pagar" },
          { icon: ShieldCheck, title: "Tarjeta Visa LUX", desc: "Control total y congelado en un toque" },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="glass-card interactive-card flex items-center gap-4 rounded-[22px] p-3.5">
            <div className="soft-inset flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-primary">
              <Icon className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <div className="text-left">
              <p className="text-sm font-bold text-foreground">{title}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="relative z-10 animate-fade-slide" style={{ animationDelay: "180ms" }}>
        <Button
          variant="wallet"
          type="button"
          onClick={onStart}
          className="h-14 w-full rounded-full text-base font-bold"
        >
          Comenzar
          <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1" strokeWidth={1.5} />
        </Button>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Modo demostración interactiva · Datos simulados
        </p>
      </div>
    </div>
  );
}
