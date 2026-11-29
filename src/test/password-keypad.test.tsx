import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PasswordForm } from "@/components/belo/PasswordForm";

afterEach(cleanup);

describe("Password keypad entry", () => {
  it("preserves leading zeroes and sends the exact credential for server verification", async () => {
    const password = process.env['SITE_PASSWORD'];
    if (!password) throw new Error("SITE_PASSWORD must be configured for this test");
    const verify = vi.fn().mockResolvedValue({ ok: true });
    const success = vi.fn();
    render(<PasswordForm verify={verify} onSuccess={success} />);
    fireEvent.focus(screen.getByLabelText("Tu clave"));
    for (const digit of password) fireEvent.click(screen.getByRole("button", { name: `Dígito ${digit}` }));
    fireEvent.click(screen.getByRole("button", { name: /^Entrar$/ }));
    await waitFor(() => expect(verify).toHaveBeenCalledWith(password));
    expect(success).toHaveBeenCalledOnce();
  });

  it("deletes the last digit without submitting a transfer or changing the preceding digits", () => {
    const verify = vi.fn();
    render(<PasswordForm verify={verify} onSuccess={vi.fn()} />);
    fireEvent.focus(screen.getByLabelText("Tu clave"));
    for (const digit of ["1", "2", "3"]) fireEvent.click(screen.getByRole("button", { name: `Dígito ${digit}` }));
    fireEvent.click(screen.getByRole("button", { name: "Borrar último número" }));
    expect(screen.getByLabelText("Tu clave")).toHaveValue("12");
    expect(verify).not.toHaveBeenCalled();
  });
});