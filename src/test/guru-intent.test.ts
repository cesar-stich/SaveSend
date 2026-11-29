import { describe, expect, it } from "vitest";
import { parseTransferIntent } from "@/lib/guru-intent";
import { buildBeloQrPayload, parseBeloQrPayload } from "@/lib/qr";

describe("Guru one-line transfer requests", () => {
  it("understands amount, PEN and contact with accents", () => {
    const intent = parseTransferIntent("Envía 50 soles a Sofía");
    expect(intent.hasVerb).toBe(true);
    expect(intent.contact?.belotag).toBe("@sofia.safesend");
    expect(intent.amount).toBe(50);
    expect(intent.mode).toBe("pen");
  });

  it("uses the recipient currency when it matches", () => {
    const intent = parseTransferIntent("manda 20 euros a lucia");
    expect(intent.contact?.belotag).toBe("@lucia.es");
    expect(intent.amount).toBe(20);
    expect(intent.mode).toBe("recipient");
  });

  it("converts other currencies to PEN", () => {
    const intent = parseTransferIntent("transfiere 10 dólares a Lucía");
    expect(intent.mode).toBe("pen");
    expect(intent.amount).toBe(37.5);
    expect(intent.convertedFrom).toBe("USD");
  });

  it("reads thousands separators and belotags", () => {
    const intent = parseTransferIntent("envia 1.500 a @carlos");
    expect(intent.contact?.belotag).toBe("@carlos");
    expect(intent.amount).toBe(1500);
  });

  it("does not invent a transfer from a plain question", () => {
    const intent = parseTransferIntent("¿cuál es mi saldo?");
    expect(intent.hasVerb).toBe(false);
    expect(intent.contact).toBeNull();
  });
});

describe("Belo payment QR payload", () => {
  it("round-trips through build and parse", () => {
    const payload = buildBeloQrPayload({ belotag: "@andres.us", amount: 1500, currency: "USD" });
    expect(parseBeloQrPayload(payload)).toEqual({ belotag: "@andres.us", amount: 1500, currency: "USD" });
  });

  it("rejects QR codes that are not Belo payments", () => {
    expect(parseBeloQrPayload("https://example.com")).toBeNull();
    expect(parseBeloQrPayload("safesend:pay?to=@carlos&amount=-5")).toBeNull();
  });
});
