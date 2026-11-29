import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { TutorialTour } from "@/components/belo/TutorialTour";

afterEach(cleanup);

describe("Tutorial tour", () => {
  it("walks every step up to the glossary and closes on the last one", () => {
    Element.prototype.scrollIntoView = vi.fn();
    const onClose = vi.fn();
    render(
      <>
        <section data-tour="balance">Saldo</section>
        <TutorialTour onClose={onClose} />
      </>,
    );
    expect(screen.getByText("Bienvenido a SafeSend AI 👋")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Empezar/ }));
    expect(screen.getByText("Tu saldo")).toBeInTheDocument();
    for (let i = 0; i < 7; i++) fireEvent.click(screen.getByRole("button", { name: /Siguiente/ }));
    expect(screen.getByText("¿Qué significa…?")).toBeInTheDocument();
    expect(screen.getByText("Dólar digital (USDC)")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "¡Listo!" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("can be skipped from the first step", () => {
    const onClose = vi.fn();
    render(<TutorialTour onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Saltar" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
