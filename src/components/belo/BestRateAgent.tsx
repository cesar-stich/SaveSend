import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Clock, Lock, RotateCw, Sparkles, Star, XCircle, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  BEST_RATE_WINDOW_S,
  CONFIRM_AT_S,
  PEN_PER_USD,
  PICK_AT_S,
  SECOND_ROUND_CONFIRM_S,
  judgeOffer,
  merchantOffers,
  pickBestOffer,
  totalWithFee,
  type MerchantOffer,
} from "@/lib/best-rate";

export type BestRateOutcome =
  | { kind: "best"; feeRate: number; merchant: string }
  | { kind: "normal" }
  | { kind: "cancelled" };

export interface BestRateRequest {
  recipient: string;
  /** Amount that reaches the recipient, in USD, before any fee. */
  baseUsd: number;
  /** Fee of the normal route (what the user already saw as "Comisión"). */
  normalFeeRate: number;
  /** Exact total the user already saw and authorized at the normal rate, in USD. */
  normalTotalUsd: number;
}

const pen = (usd: number) => `S/ ${(usd * PEN_PER_USD).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const pct = (rate: number) => `${(rate * 100).toLocaleString("en-US", { maximumFractionDigits: 2 })} %`;

/**
 * Searches merchants for up to BEST_RATE_WINDOW_S seconds while the money stays in custody.
 * Ends with the best trustworthy offer, or, if nobody confirms in time, lets the user choose.
 */
export function BestRateAgent({ request, onResolve }: { request: BestRateRequest; onResolve: (outcome: BestRateOutcome) => void }) {
  const [elapsed, setElapsed] = useState(0);
  const [simulateNoConfirm, setSimulateNoConfirm] = useState(false);
  // Round 2 starts when the user chooses to keep waiting after the first 30 seconds.
  const [round, setRound] = useState<1 | 2>(1);
  const resolvedRef = useRef(false);
  const startRef = useRef(Date.now());

  const offers = merchantOffers(request.normalFeeRate);
  const visible = round === 2 ? offers : offers.filter((o) => elapsed >= o.arrivesAt);
  const best = pickBestOffer(offers);
  const picked = round === 2 || elapsed >= PICK_AT_S ? best : null;
  const confirmAt = round === 2 ? SECOND_ROUND_CONFIRM_S : CONFIRM_AT_S;
  const confirmed = picked !== null && !simulateNoConfirm && elapsed >= confirmAt;
  const expired = !confirmed && elapsed >= BEST_RATE_WINDOW_S;

  const keepWaiting = () => {
    startRef.current = Date.now();
    setElapsed(0);
    setSimulateNoConfirm(false);
    setRound(2);
  };
  const secondsLeft = Math.max(0, Math.ceil(BEST_RATE_WINDOW_S - elapsed));

  const normalTotal = request.normalTotalUsd;
  const bestTotal = best ? Math.min(normalTotal, totalWithFee(request.baseUsd, best.feeRate)) : normalTotal;
  const savedUsd = Math.max(0, normalTotal - bestTotal);

  const resolve = (outcome: BestRateOutcome) => {
    if (resolvedRef.current) return;
    resolvedRef.current = true;
    onResolve(outcome);
  };

  useEffect(() => {
    if (confirmed || expired) return;
    const timer = setInterval(() => setElapsed((Date.now() - startRef.current) / 1000), 200);
    return () => clearInterval(timer);
  }, [confirmed, expired, round]);

  // Once the merchant confirms, show the saving for a moment and finish the send.
  useEffect(() => {
    if (!confirmed || !best) return;
    const timer = setTimeout(() => resolve({ kind: "best", feeRate: best.feeRate, merchant: best.name }), 2600);
    return () => clearTimeout(timer);
    // resolve is stable for this mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [confirmed, best]);

  const status = confirmed
    ? `${best?.name} confirmó el pago`
    : expired
      ? "Ningún comerciante confirmó a tiempo"
      : picked
        ? `Esperando que ${picked.name} confirme…${round === 2 ? " (2.º intento)" : ""}`
        : "Comparando comerciantes por ti…";

  return (
    <div className="space-y-4 text-left">
      <div className="flex items-center gap-3">
        <div className="relative flex size-14 shrink-0 items-center justify-center" aria-hidden="true">
          <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90">
            <circle cx="18" cy="18" r="16" fill="none" className="stroke-secondary" strokeWidth="3" />
            <circle
              cx="18" cy="18" r="16" fill="none" strokeWidth="3" strokeLinecap="round"
              className={expired ? "stroke-destructive" : "stroke-primary"}
              strokeDasharray={100.5}
              strokeDashoffset={100.5 * (1 - secondsLeft / BEST_RATE_WINDOW_S)}
              style={{ transition: "stroke-dashoffset .2s linear" }}
            />
          </svg>
          <span className="text-sm font-extrabold tabular-nums">{confirmed ? <BadgeCheck className="size-6 text-primary" /> : `${secondsLeft}s`}</span>
        </div>
        <div className="min-w-0">
          <p className="text-sm font-bold" role="status">{status}</p>
          <p className="text-xs text-muted-foreground">Espera máxima: {BEST_RATE_WINDOW_S} segundos</p>
        </div>
      </div>

      <div className="soft-inset flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs">
        <Lock className="size-4 shrink-0 text-primary" />
        <span>
          {expired ? "Tu plata sigue en custodia: " : confirmed ? "Liberado desde custodia: " : "En custodia mientras buscamos: "}
          <b className="tabular-nums">{pen(confirmed ? bestTotal : normalTotal)}</b>
          {!confirmed && !expired && <span className="text-muted-foreground"> · si nadie confirma, decides tú</span>}
        </span>
      </div>

      {picked && !confirmed && !expired && (
        <div className="flex items-center justify-between rounded-2xl bg-accent/60 px-3.5 py-2.5 text-xs" role="status">
          <span className="text-muted-foreground">Ahorro con {picked.name}</span>
          <b className="text-sm text-primary tabular-nums">{pen(savedUsd)}</b>
        </div>
      )}

      <ul className="space-y-2" aria-label="Ofertas de comerciantes">
        {visible.map((offer) => <OfferRow key={offer.id} offer={offer} chosen={picked?.id === offer.id} failed={expired} />)}
        {visible.length < offers.length && !expired && (
          <li className="flex items-center gap-2 rounded-2xl border border-dashed border-border px-3.5 py-3 text-xs text-muted-foreground">
            <Sparkles className="size-3.5 animate-pulse text-primary" /> Buscando más ofertas…
          </li>
        )}
      </ul>

      {confirmed && (
        <div className="rounded-2xl bg-accent/70 px-4 py-3 text-center">
          <p className="text-xs text-muted-foreground">Ahorraste frente a la tasa normal</p>
          <p className="text-2xl font-extrabold text-primary tabular-nums">{pen(savedUsd)}</p>
        </div>
      )}

      {expired && (
        <div className="space-y-2">
          <p className="text-sm font-semibold">¿Quieres seguir esperando la mejor tasa o pagar al instante con la tasa actual?</p>
          <p className="text-xs text-muted-foreground">No se movió nada todavía.</p>
          <Button type="button" onClick={keepWaiting} className="liquid-button h-auto min-h-12 w-full whitespace-normal rounded-full py-2.5 font-bold">
            <RotateCw className="size-4" /> Seguir esperando ({BEST_RATE_WINDOW_S} s más)
          </Button>
          <Button type="button" variant="secondary" onClick={() => resolve({ kind: "normal" })} className="h-auto min-h-12 w-full whitespace-normal rounded-full py-2.5 font-semibold">
            <Zap className="size-4" /> Pagar al instante · {pen(normalTotal)}
          </Button>
        </div>
      )}

      {!confirmed && !expired && round === 1 && (
        <button
          type="button"
          onClick={() => setSimulateNoConfirm(true)}
          disabled={simulateNoConfirm}
          className="w-full text-center text-[11px] font-medium text-muted-foreground underline-offset-2 hover:underline disabled:no-underline disabled:opacity-60"
        >
          {simulateNoConfirm ? "Demo: el comerciante no va a confirmar" : "Demo: simular que el comerciante no confirma"}
        </button>
      )}
    </div>
  );
}

function OfferRow({ offer, chosen, failed }: { offer: MerchantOffer; chosen: boolean; failed: boolean }) {
  const verdict = judgeOffer(offer);
  const chosenStyle = failed ? "border-destructive/40 bg-destructive/5" : "border-primary/50 bg-accent/60";
  return (
    <li
      className={`animate-fade-slide flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 ${
        chosen ? chosenStyle : verdict.eligible ? "border-border bg-card/60" : "border-border bg-card/30 opacity-60"
      }`}
    >
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-sm font-bold">
          {offer.name}
          {chosen && (
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${failed ? "bg-destructive text-white" : "bg-primary text-primary-foreground"}`}>
              {failed ? "No confirmó" : "Elegido"}
            </span>
          )}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-0.5"><Star className="size-3 fill-current text-amber-500" />{offer.rating.toFixed(1)}</span>
          <span>{offer.completionPct} % completadas</span>
          <span className="inline-flex items-center gap-0.5"><Clock className="size-3" />{offer.responseMin} min</span>
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-sm font-extrabold tabular-nums">{pct(offer.feeRate)}</p>
        {verdict.eligible ? (
          <p className="text-[10px] text-muted-foreground">comisión</p>
        ) : (
          <p className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-destructive"><XCircle className="size-3" />{verdict.reason}</p>
        )}
      </div>
    </li>
  );
}
