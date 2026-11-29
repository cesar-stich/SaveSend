import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { GuruChat } from "@/components/belo/GuruChat";

const sendTransfer = vi.hoisted(() => vi.fn());
vi.mock("@/lib/wallet-store", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/wallet-store")>(),
  useWallet: () => ({ balanceUsd: 2450, sendTransfer }),
}));

beforeEach(() => {
  sendTransfer.mockReset();
  sendTransfer.mockResolvedValue({ ok: true });
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(cleanup);

describe("Guru chat amount editing", () => {
  it("sends the revised amount to the same contact without sending during editing", async () => {
    render(<GuruChat />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir Guru chat" }));
    fireEvent.click(screen.getByRole("button", { name: /^Enviar dinero$/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Lucía/ }));
    fireEvent.click(await screen.findByRole("button", { name: /^€10$/ }));
    fireEvent.click(await screen.findByRole("button", { name: "Editar monto" }));
    const input = screen.getByRole("textbox", { name: "Monto a enviar" });
    expect(input).toHaveValue("10");
    fireEvent.change(input, { target: { value: "25" } });
    fireEvent.click(screen.getByRole("button", { name: "Continuar con el monto" }));
    const confirm = await screen.findByRole("button", { name: "Confirmar envío" });
    expect(sendTransfer).not.toHaveBeenCalled();
    fireEvent.click(confirm);
    await waitFor(() => expect(sendTransfer).toHaveBeenCalledTimes(1));
    expect(sendTransfer.mock.calls[0]?.[0]).toBe("@lucia.es");
    expect(sendTransfer.mock.calls[0]?.[1]).toBeCloseTo(27.324, 5);
    expect(sendTransfer.mock.calls[0]?.[2]).toBe("USD");
    // Passing the fee opens the "¿Cómo quieres pagar?" window (instant or best rate) in the wallet.
    expect(sendTransfer.mock.calls[0]?.[3]?.normalFeeRate).toBe(0.012);
    expect(sendTransfer.mock.calls[0]?.[3]?.totalPen).toBeCloseTo(27.324 * 3.75, 5);
  });

  it("offers the recipient's currency first", async () => {
    render(<GuruChat />);
    fireEvent.click(screen.getByRole("button", { name: "Abrir Guru chat" }));
    fireEvent.click(screen.getByRole("button", { name: /^Enviar dinero$/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Lucía/ }));
    fireEvent.click(await screen.findByRole("button", { name: /^€10$/ }));
    const options = await screen.findAllByRole("radio");
    expect(options[0]).toHaveTextContent("EUR");
    expect(options[0]).toHaveAttribute("aria-checked", "true");
  });
});