import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render } from "@testing-library/react";
import { WalletProvider, debitAcrossCurrencies, useWallet } from "@/lib/wallet-store";

vi.mock("@/lib/gate.functions", () => ({ authorizeWalletTransfer: vi.fn() }));

describe("Spending from every currency", () => {
  it("uses dollars first, then converts other currencies", () => {
    // $20 USD + €100 (= $108). Spending $50 takes the $20 and $30 worth of euros.
    const result = debitAcrossCurrencies(20, { EUR: 100, BRL: 0, BTC: 0 }, 50);
    expect(result.balanceUsd).toBe(0);
    expect(result.holdings.EUR).toBeCloseTo(100 - 30 / 1.08, 2);
  });

  it("only touches dollars when they are enough", () => {
    const result = debitAcrossCurrencies(100, { EUR: 50, BRL: 0, BTC: 0 }, 40);
    expect(result.balanceUsd).toBe(60);
    expect(result.holdings.EUR).toBe(50);
  });
});

let api: ReturnType<typeof useWallet> | null = null;
function Probe() {
  api = useWallet();
  return null;
}

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

describe("Wallet rules", () => {
  it("counts euros as spendable after swapping every dollar", () => {
    render(<WalletProvider><Probe /></WalletProvider>);
    act(() => { api!.executeSwap("USD", "EUR", 2450); });
    expect(api!.balanceUsd).toBe(0);
    expect(api!.totalBalanceUsd).toBeCloseTo(2450, 0);
  });

  it("blocks QR payments while the card is frozen", async () => {
    render(<WalletProvider><Probe /></WalletProvider>);
    act(() => { api!.toggleCardFrozen(); });
    let res: Awaited<ReturnType<NonNullable<typeof api>["simulateQrPayment"]>> | undefined;
    await act(async () => { res = await api!.simulateQrPayment("Café", 5); });
    expect(res?.ok).toBe(false);
    expect(res?.error).toContain("congelada");
    expect(api!.balanceUsd).toBe(2450);
  });
});
