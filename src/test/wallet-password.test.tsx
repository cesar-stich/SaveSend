import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { WalletProvider, useWallet } from "@/lib/wallet-store";

const authorize = vi.hoisted(() => vi.fn());
vi.mock("@/lib/gate.functions", () => ({ authorizeWalletTransfer: authorize }));

function Sender({ channel }: { channel: string }) {
  const { sendTransfer, balanceUsd } = useWallet();
  return <><output aria-label="Saldo">{balanceUsd}</output><button onClick={() => { void sendTransfer("@carlos", 10, "USD"); }}>Enviar {channel}</button></>;
}

beforeEach(() => { window.localStorage.clear(); authorize.mockReset(); });
afterEach(cleanup);

describe.each(["manual", "Guru chat"])("Password required for %s", (channel) => {
  it("does not debit until a fresh password is verified, and rejects an incorrect key", async () => {
    authorize.mockResolvedValueOnce({ ok: false }).mockResolvedValueOnce({ ok: true });
    render(<WalletProvider><Sender channel={channel} /></WalletProvider>);
    fireEvent.click(screen.getByRole("button", { name: `Enviar ${channel}` }));
    expect(screen.getByLabelText("Saldo")).toHaveTextContent("2450");
    expect(authorize).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Tu clave"), { target: { value: "wrong" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirmar y enviar" }));
    await screen.findByRole("alert");
    expect(screen.getByLabelText("Saldo")).toHaveTextContent("2450");
    const password = process.env['SITE_PASSWORD'];
    if (!password) throw new Error("SITE_PASSWORD must be configured for this test");
    fireEvent.change(screen.getByLabelText("Tu clave"), { target: { value: password } });
    fireEvent.click(screen.getByRole("button", { name: "Confirmar y enviar" }));
    await waitFor(() => expect(screen.getByLabelText("Saldo")).toHaveTextContent("2440"));
    expect(authorize).toHaveBeenCalledTimes(2);
    fireEvent.click(screen.getByRole("button", { name: `Enviar ${channel}` }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByLabelText("Saldo")).toHaveTextContent("2440");
  });

  it("cancelling password confirmation never debits the balance", async () => {
    render(<WalletProvider><Sender channel={channel} /></WalletProvider>);
    fireEvent.click(screen.getByRole("button", { name: `Enviar ${channel}` }));
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getByLabelText("Saldo")).toHaveTextContent("2450");
    expect(authorize).not.toHaveBeenCalled();
  });
});