import { useEffect, useLayoutEffect, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export const TUTORIAL_SEEN_KEY = "belo-demo-tutorial-seen-v1";

interface TourStep {
  /** Matches a `data-tour="…"` attribute on the real screen; null = centered card. */
  target: string | null;
  title: string;
  body: string;
  bullets?: string[];
  glossary?: boolean;
}

const GLOSSARY = [
  { term: "Cripto / Bitcoin", meaning: "Dinero digital que no depende de ningún banco. Su precio sube y baja." },
  { term: "Dólar digital (USDC)", meaning: "Una cripto que siempre vale 1 dólar. Por eso tu saldo no se mueve como bitcoin." },
  { term: "Swap", meaning: "Cambiar una moneda por otra." },
  { term: "Comisión / interés", meaning: "Lo que cuesta enviar. Siempre lo ves antes de confirmar." },
];

const STEPS: TourStep[] = [
  { target: null, title: "Bienvenido a SafeSend AI 👋", body: "Te mostramos lo esencial en menos de un minuto. Puedes saltarlo cuando quieras." },
  { target: "balance", title: "Tu saldo", body: "Es tu dinero, guardado en dólares digitales. El ojito lo oculta si alguien mira tu pantalla." },
  { target: "alias", title: "Tu alias: @laura.safesend", body: "Es tu nombre de usuario en SafeSend AI, como tu número de cuenta pero fácil de recordar. Compártelo para que te envíen dinero." },
  { target: "transfer", title: "Transferir", body: "Envía dinero a otro país. Buscamos la ruta más barata y ves el total antes de pagar." },
  {
    target: null,
    title: "Agente de mejor tasa 🤝",
    body: "Al tocar Enviar eliges cómo pagar: ⚡ al instante con la tasa actual, o 🤝 con mejor tasa, que puede demorar un poco más porque un agente busca por ti quién te cobra menos. Funciona como un mercado P2P, pero sin que tengas que comparar nada.",
    bullets: [
      "💰 Beneficio: pagas menos comisión. La ganancia es una mejor tasa, no especular con cripto.",
      "🔎 Cómo elige: compara comerciantes por precio, reputación y tiempo de respuesta, y descarta a los poco confiables.",
      "⏱️ Ves en vivo las ofertas y cuánto vas ahorrando. Tu plata queda en custodia hasta que el comerciante confirma.",
      "⌛ Si pasan 30 segundos sin confirmar, eliges: seguir esperando la mejor tasa o pagar al instante con la tasa actual.",
    ],
  },
  { target: "swap", title: "Intercambiar", body: "Cambia tu dinero entre dólares, euros, reales y bitcoin." },
  { target: "qr", title: "Pagar con QR", body: "Paga en tiendas escaneando su código, sin efectivo ni tarjeta." },
  {
    target: "guru",
    title: "Guru chat, tu asistente",
    body: "Toca este botón para abrirlo. Guru te ayuda a mover tu dinero sin buscar pantallas:",
    bullets: [
      "✍️ Escríbele: «envía 50 soles a Sofía» y prepara el envío.",
      "🎤 Háblale: toca el micrófono, dilo en voz alta y toca ⏹.",
      "📷 Foto de un QR: apunta la cámara a un código de cobro y Guru llena los datos.",
      "💬 Pregúntale: «¿cuál es mi saldo?», «¿cuánto gasté?» o «¿qué comisión pagaré?».",
      "✅ Nada se envía sin tu OK: siempre te muestra el total y pide tu clave.",
    ],
  },
  { target: null, title: "Tu dinero está protegido 🛡️", body: "Siempre pedimos tu clave para enviar. Si algo se ve raro, te pediremos un código extra por SMS." },
  { target: null, title: "¿Qué significa…?", body: "", glossary: true },
];

type Rect = { top: number; left: number; width: number; height: number };
const PADDING = 8;

function findTarget(name: string | null) {
  if (!name) return null;
  const el = document.querySelector<HTMLElement>(`[data-tour="${name}"]`);
  // Hidden elements (e.g. Guru button while the chat is open) fall back to a centered card.
  return el && el.getClientRects().length > 0 ? el : null;
}

// Guided tour over the real dashboard: dims the screen, spotlights one control per step.
export function TutorialTour({ onClose }: { onClose: () => void }) {
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<Rect | null>(null);
  const step = STEPS[index] ?? STEPS[0]!;
  const isLast = index === STEPS.length - 1;

  useLayoutEffect(() => {
    const el = findTarget(step.target);
    if (!el) {
      setRect(null);
      return;
    }
    const measure = () => {
      const r = el.getBoundingClientRect();
      setRect({ top: r.top - PADDING, left: r.left - PADDING, width: r.width + PADDING * 2, height: r.height + PADDING * 2 });
    };
    el.scrollIntoView({ block: "center", behavior: "auto" });
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [step.target]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") setIndex((i) => Math.min(STEPS.length - 1, i + 1));
      if (event.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const next = () => (isLast ? onClose() : setIndex((i) => i + 1));
  const viewportH = typeof window === "undefined" ? 800 : window.innerHeight;
  const placeBelow = rect ? rect.top + rect.height / 2 < viewportH * 0.5 : false;

  const cardPosition = !rect
    ? "top-1/2 -translate-y-1/2"
    : "";
  const cardStyle = rect
    ? placeBelow
      ? { top: rect.top + rect.height + 12 }
      : { bottom: viewportH - rect.top + 12 }
    : undefined;

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-labelledby="tour-title">
      {rect ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-[28px] ring-2 ring-primary transition-all duration-300"
          style={{ ...rect, boxShadow: "0 0 0 9999px rgba(20, 14, 45, 0.62)" }}
        />
      ) : (
        <div aria-hidden="true" className="fixed inset-0 bg-[rgba(20,14,45,0.62)]" />
      )}

      <div
        className={`fixed left-1/2 w-[min(340px,calc(100vw-32px))] -translate-x-1/2 ${cardPosition}`}
        style={cardStyle}
      >
        <div className="glass-card max-h-[calc(100dvh-32px)] overflow-y-auto rounded-[24px] p-5 text-left animate-fade-slide" key={index}>
          <div className="flex items-start justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
              Tutorial · {index + 1} de {STEPS.length}
            </p>
            <button type="button" onClick={onClose} aria-label="Cerrar tutorial" className="-mr-1 -mt-1 rounded-full p-1 text-muted-foreground hover:text-foreground">
              <X className="size-4" />
            </button>
          </div>
          <h2 id="tour-title" className="mt-2 text-lg font-extrabold">{step.title}</h2>
          {step.body && <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{step.body}</p>}
          {step.bullets && (
            <ul className="mt-3 space-y-2">
              {step.bullets.map((item) => (
                <li key={item} className="soft-inset rounded-2xl px-3.5 py-2 text-xs leading-relaxed text-foreground">{item}</li>
              ))}
            </ul>
          )}
          {step.glossary && (
            <dl className="mt-3 space-y-2.5">
              {GLOSSARY.map(({ term, meaning }) => (
                <div key={term} className="soft-inset rounded-2xl px-3.5 py-2.5">
                  <dt className="text-xs font-bold text-foreground">{term}</dt>
                  <dd className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{meaning}</dd>
                </div>
              ))}
            </dl>
          )}

          <div className="mt-4 flex items-center gap-1.5" aria-hidden="true">
            {STEPS.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i === index ? "w-5 bg-primary" : "w-1.5 bg-primary/25"}`} />
            ))}
          </div>

          <div className="mt-4 flex items-center gap-2">
            {index === 0 ? (
              <Button type="button" variant="ghost" onClick={onClose} className="rounded-full text-muted-foreground">
                Saltar
              </Button>
            ) : (
              <Button type="button" variant="secondary" size="icon" onClick={() => setIndex((i) => i - 1)} aria-label="Paso anterior" className="size-10 rounded-full">
                <ArrowLeft className="size-4" />
              </Button>
            )}
            <Button type="button" onClick={next} className="liquid-button ml-auto h-10 rounded-full px-5 font-bold">
              {isLast ? "¡Listo!" : index === 0 ? "Empezar" : "Siguiente"}
              {!isLast && <ArrowRight className="size-4" />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
