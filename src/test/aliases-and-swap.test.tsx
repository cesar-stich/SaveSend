import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { parseTransferIntent } from "@/lib/guru-intent";
import { makeAliasContact, normalizeAlias } from "@/components/belo/TransferContactsSheet";
import { WalletProvider, useWallet } from "@/lib/wallet-store";

vi.mock("@/lib/gate.functions", () => ({ authorizeWalletTransfer: vi.fn() }));

describe("Sending to any alias", () => {
  it("normalizes and validates aliases", () => {
    expect(normalizeAlias("Juan.Perez")).toBe("@juan.perez");
    expect(normalizeAlias("@ab")).toBeNull();
    expect(normalizeAlias("con espacio")).toBeNull();
  });

  it("detects an alias that is not a contact, ignoring its digits as amount", () => {
    const intent = parseTransferIntent("envía 20 dólares a @juan99");
    expect(intent.contact).toBeNull();
    expect(intent.unknownAlias).toBe("@juan99");
    expect(intent.amount).toBe(20);
    expect(intent.spokenCurrency).toBe("USD");
  });

  it("builds a one-off recipient with the chosen country", () => {
    const contact = makeAliasContact("@juan.perez", "CO");
    expect(contact).toMatchObject({ belotag: "@juan.perez", countryCode: "CO", countryName: "Colombia" });
  });
});

let api: ReturnType<typeof useWallet> | null = null;
function Probe() {
  api = useWallet();
  return <output aria-label="saldo">{api.balanceUsd}|{api.holdings.EUR}</output>;
}

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

describe("Swap moves the money", () => {
  it("subtracts USD and adds EUR, then refuses EUR you don't have", () => {
    render(<WalletProvider><Probe /></WalletProvider>);
    act(() => { expect(api!.executeSwap("USD", "EUR", 108).ok).toBe(true); });
    expect(screen.getByLabelText("saldo")).toHaveTextContent("2342|100");
    let res: ReturnType<NonNullable<typeof api>["executeSwap"]> | undefined;
    act(() => { res = api!.executeSwap("EUR", "USD", 500); });
    expect(res?.ok).toBe(false);
    expect(res?.error).toContain("No tienes suficiente EUR");
  });

  it("adds and lists a custom contact", () => {
    render(<WalletProvider><Probe /></WalletProvider>);
    act(() => { expect(api!.addContact("Juan Pérez", "juan.perez", "CO").ok).toBe(true); });
    expect(api!.contacts.some((c) => c.belotag === "@juan.perez" && c.name === "Juan Pérez")).toBe(true);
    act(() => { expect(api!.addContact("Otro", "@juan.perez", "AR").ok).toBe(false); });
  });
});
