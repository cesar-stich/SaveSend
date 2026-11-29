// Best-rate agent: compares P2P merchants for the user (price, reputation, response time),
// keeps the money in custody while it waits, and never waits longer than the time limit.
// Quotes are simulated; the rules are the ones a production version would apply.

/** Fixed demo exchange rate: soles per US dollar (shared by every screen that shows soles). */
export const PEN_PER_USD = 3.75;

/** Maximum time the agent waits for a better rate before asking the user what to do. */
export const BEST_RATE_WINDOW_S = 30;

/** Minimum reputation a merchant needs to be chosen. */
export const MIN_RATING = 4.5;
export const MIN_COMPLETION_PCT = 95;
export const MAX_RESPONSE_MIN = 5;

export interface MerchantOffer {
  id: string;
  name: string;
  /** Fee charged by this merchant, as a fraction of the amount (0.006 = 0.6 %). */
  feeRate: number;
  rating: number;
  completionPct: number;
  responseMin: number;
  /** Second (from the start of the search) when the offer arrives. */
  arrivesAt: number;
}

export type OfferVerdict = { eligible: true } | { eligible: false; reason: string };

// Each merchant quotes a fee relative to the normal route fee, so savings scale with every country.
const MERCHANTS = [
  { id: "m1", name: "CambioRápido", feeFactor: 0.35, rating: 4.1, completionPct: 82, responseMin: 9, arrivesAt: 2 },
  { id: "m2", name: "AndesCambio", feeFactor: 0.5, rating: 4.9, completionPct: 99, responseMin: 1, arrivesAt: 4.5 },
  { id: "m3", name: "Pacífico FX", feeFactor: 0.7, rating: 4.8, completionPct: 97, responseMin: 3, arrivesAt: 7 },
] as const;

export function merchantOffers(normalFeeRate: number): MerchantOffer[] {
  return MERCHANTS.map(({ feeFactor, ...m }) => ({ ...m, feeRate: normalFeeRate * feeFactor }));
}

/** Why the agent accepts or discards an offer, in words the user can read. */
export function judgeOffer(offer: MerchantOffer): OfferVerdict {
  if (offer.rating < MIN_RATING || offer.completionPct < MIN_COMPLETION_PCT) {
    return { eligible: false, reason: "Reputación baja" };
  }
  if (offer.responseMin > MAX_RESPONSE_MIN) {
    return { eligible: false, reason: "Responde lento" };
  }
  return { eligible: true };
}

/** Cheapest offer among the trustworthy ones; null when none qualifies. */
export function pickBestOffer(offers: MerchantOffer[]): MerchantOffer | null {
  return offers
    .filter((o) => judgeOffer(o).eligible)
    .reduce<MerchantOffer | null>((best, o) => (best === null || o.feeRate < best.feeRate ? o : best), null);
}

/** Seconds into the search when the agent locks the chosen merchant and when that merchant confirms. */
export const PICK_AT_S = 9;
export const CONFIRM_AT_S = 14;
/** When the user keeps waiting after the first window, the chosen merchant confirms this fast. */
export const SECOND_ROUND_CONFIRM_S = 5;

export function totalWithFee(baseUsd: number, feeRate: number) {
  return Math.round(baseUsd * (1 + feeRate) * 100) / 100;
}
