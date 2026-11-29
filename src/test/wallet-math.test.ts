import { describe, expect, it } from "vitest";
import { convertCurrency, formatCurrencyAmount, USD_RATES } from "@/lib/wallet-store";

describe("SafeSend AI simulated rates and formatting", () => {
  it("applies exact simulated USD rates for BTC, EUR, and BRL", () => {
    expect(USD_RATES.BTC).toBe(65000);
    expect(USD_RATES.EUR).toBe(1.08);
    expect(USD_RATES.BRL).toBe(0.2);
  });

  it("converts EUR to USD and USD to BTC accurately", () => {
    expect(convertCurrency(200, "EUR", "USD")).toBeCloseTo(216, 4);
    expect(convertCurrency(65000, "USD", "BTC")).toBeCloseTo(1, 6);
    expect(convertCurrency(100, "BRL", "USD")).toBeCloseTo(20, 4);
  });

  it("returns 0 for non-positive conversion amounts", () => {
    expect(convertCurrency(0, "USD", "EUR")).toBe(0);
    expect(convertCurrency(-50, "USD", "EUR")).toBe(0);
  });

  it("formats fiat with 2 decimals and BTC with 6 decimals", () => {
    expect(formatCurrencyAmount(2450, "USD")).toBe("$2,450.00");
    expect(formatCurrencyAmount(0.015, "BTC")).toBe("₿0.015000");
  });
});