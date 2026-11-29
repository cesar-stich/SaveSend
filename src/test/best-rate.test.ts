import { describe, expect, it } from "vitest";
import {
  BEST_RATE_WINDOW_S,
  CONFIRM_AT_S,
  PICK_AT_S,
  judgeOffer,
  merchantOffers,
  pickBestOffer,
  totalWithFee,
} from "@/lib/best-rate";

describe("best-rate agent", () => {
  const offers = merchantOffers(0.012);

  it("discards the cheapest merchant when its reputation is low", () => {
    const cheapest = offers.reduce((a, b) => (b.feeRate < a.feeRate ? b : a));
    expect(judgeOffer(cheapest)).toEqual({ eligible: false, reason: "Reputación baja" });
    expect(pickBestOffer(offers)?.id).not.toBe(cheapest.id);
  });

  it("picks the cheapest trustworthy merchant, always cheaper than the normal fee", () => {
    const best = pickBestOffer(offers);
    expect(best?.name).toBe("AndesCambio");
    expect(best!.feeRate).toBeLessThan(0.012);
  });

  it("returns null when no merchant qualifies", () => {
    expect(pickBestOffer(offers.filter((o) => !judgeOffer(o).eligible))).toBeNull();
  });

  it("decides and confirms inside the 30-second window", () => {
    expect(BEST_RATE_WINDOW_S).toBe(30);
    expect(PICK_AT_S).toBeLessThan(CONFIRM_AT_S);
    expect(CONFIRM_AT_S).toBeLessThan(BEST_RATE_WINDOW_S);
    expect(Math.max(...offers.map((o) => o.arrivesAt))).toBeLessThan(PICK_AT_S);
  });

  it("charges less with the best offer than with the normal fee", () => {
    const base = 100;
    expect(totalWithFee(base, 0.012)).toBe(101.2);
    expect(totalWithFee(base, pickBestOffer(offers)!.feeRate)).toBe(100.6);
  });
});
