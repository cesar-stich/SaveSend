import { Check } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ParticleField } from "./ParticleField";

export function BeloLogo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
  const dims = size === "lg" ? "size-14" : size === "sm" ? "size-9" : "size-10";
  const textCls = size === "lg" ? "text-3xl" : size === "sm" ? "text-lg" : "text-xl";
  return (
    <div className="inline-flex items-center gap-3">
      {/* Official SafeSend AI mark: globe with the Americas + "SS". */}
      <img src="/logo.png" alt="" aria-hidden="true" width={56} height={56} className={`${dims} shrink-0 object-contain drop-shadow-sm`} />
      <span className={`${textCls} font-display font-bold tracking-[-0.03em] text-foreground`}>
        safesend<span className="ml-1 text-[10px] font-semibold tracking-[0.14em] text-primary uppercase">AI</span>
      </span>
    </div>
  );
}

export function SuccessOverlay({
  title,
  detail,
  amount,
  onDone,
  receipt,
}: {
  title: string;
  detail: string;
  amount: string;
  onDone: () => void;
  /** Operation number and date shown as proof of the operation. */
  receipt?: { id: string; dateLabel: string } | undefined;
}) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 py-10 text-center animate-fade-slide">
      <div className="glass-card relative w-full overflow-hidden rounded-[32px] px-6 py-10">
        <ParticleField />
        <div className="relative mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-accent shadow-soft animate-check-pop">
          <span className="absolute inset-0 rounded-full border border-primary/30 animate-pulse-ring" aria-hidden="true" />
          <Check className="h-11 w-11 text-primary" strokeWidth={1.75} />
        </div>
        <h2 className="relative text-2xl font-extrabold tracking-[-0.025em] text-foreground">{title}</h2>
        <p className="relative mt-3 text-3xl font-display font-extrabold text-primary">{amount}</p>
        <p className="relative mx-auto mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">{detail}</p>
        {receipt && (
          <div className="soft-inset relative mx-auto mt-5 max-w-xs rounded-2xl px-4 py-3 text-left text-xs" aria-label="Comprobante">
            <div className="flex justify-between gap-3">
              <span className="text-muted-foreground">N.º de operación</span>
              <span className="font-bold tabular-nums text-foreground">#{receipt.id}</span>
            </div>
            <div className="mt-1.5 flex justify-between gap-3">
              <span className="text-muted-foreground">Fecha y hora</span>
              <span className="font-semibold tabular-nums text-foreground">{receipt.dateLabel}</span>
            </div>
            <p className="mt-2 text-[10px] text-muted-foreground">Guarda este número como comprobante.</p>
          </div>
        )}
        <Button
          variant="default"
          type="button"
          onClick={onDone}
          className="relative mt-8 h-12 w-full max-w-xs rounded-full text-sm font-bold"
        >
          Volver al inicio
        </Button>
      </div>
    </div>
  );
}

export function ScreenSkeleton() {
  return (
    <div className="space-y-5 px-5 pt-6 pb-32" aria-label="Cargando pantalla">
      <div className="flex items-center justify-between">
        <Skeleton className="h-7 w-36 rounded-xl bg-surface-elevated/80" />
        <Skeleton className="h-7 w-20 rounded-full bg-surface-elevated/80" />
      </div>
      <Skeleton className="h-52 w-full rounded-[32px] bg-surface-elevated/70 shadow-soft" />
      <div className="grid grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col items-center gap-2 rounded-3xl bg-card/60 p-4">
            <Skeleton className="h-12 w-12 rounded-2xl bg-surface-elevated/75" />
            <Skeleton className="h-3 w-12 rounded-md bg-surface-elevated/60" />
          </div>
        ))}
      </div>
      <div className="space-y-3 pt-2">
        <Skeleton className="h-4 w-32 rounded-md bg-surface-elevated/60" />
        <Skeleton className="h-24 w-full rounded-[28px] bg-surface-elevated/65 shadow-soft" />
      </div>
    </div>
  );
}
