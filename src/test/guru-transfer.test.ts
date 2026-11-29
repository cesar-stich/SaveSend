import { describe, expect, it } from "vitest";
import { TRANSFER_CONTACTS } from "@/components/belo/TransferContactsSheet";
import { calculateGuruTransfer, parseGuruAmount } from "@/lib/guru-transfer";

describe("Guru chat transfer calculations", () => {
  it("shows the destination amount, interest and total for 10 EUR to Spain", () => {
    const contact = TRANSFER_CONTACTS.find((item) => item.id === "c-lucia");
    expect(contact).toBeDefined();
    if (!contact) return;

    const result = calculateGuruTransfer(10, contact, "recipient");

    expect(result.destination.code).toBe("EUR");
    expect(result.recipientAmount).toBe(10);
    expect(result.penTotal).toBeCloseTo(40.5, 4);
    expect(result.interestPen).toBeCloseTo(0.486, 4);
    expect(result.totalToPayPen).toBeCloseTo(40.986, 4);
  });

  it("uses recipient currency by default and accepts amounts with a comma", () => {
    const contact = TRANSFER_CONTACTS.find((item) => item.id === "c-carlos");
    expect(contact).toBeDefined();
    if (!contact) return;

    const result = calculateGuruTransfer(parseGuruAmount("100,00"), contact, "pen");

    expect(result.destination.code).toBe("ARS");
    expect(result.recipientAmount).toBeCloseTo(28000, 4);
    expect(result.interestPen).toBeCloseTo(1.3, 4);
    expect(result.totalToPayPen).toBeCloseTo(101.3, 4);
    expect(parseGuruAmount("abc")).toBe(0);
    expect(parseGuruAmount("0")).toBe(0);
  });
});
