import { useState } from "react";
import { ChevronLeft, Delete, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWallet, type Receipt } from "@/lib/wallet-store";
import { SuccessOverlay } from "./BeloBrand";
import { ParticleField } from "./ParticleField";
import {
  CountryFlag,
  TransferContactsSheet,
  type TransferContact,
} from "./TransferContactsSheet";
import { COUNTRY_CURRENCY_MAP, PEN_PER_USD } from "./TransferRateScreen";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "del"] as const;

export function TransferScreen({ onBack }: { onBack: () => void }) {
  // Everything the user holds is spendable (other currencies are converted when sending).
  const { totalBalanceUsd: balanceUsd, sendTransfer, contacts, addContact } = useWallet();
  const [step, setStep] = useState<"contacts" | "amount">("contacts");
  const [sending, setSending] = useState(false);
  const [inputMode, setInputMode] = useState<"recipient" | "pen">("recipient");
  const [amountStr, setAmountStr] = useState("0");
  const [selectedContact, setSelectedContact] = useState<TransferContact | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sentInfo, setSentInfo] = useState<{ contact: TransferContact; formatted: string; receipt?: Receipt | undefined; saving: string } | null>(null);

  const numericAmount = Number(amountStr) || 0;
  const destMeta = selectedContact ? COUNTRY_CURRENCY_MAP[selectedContact.countryCode] : COUNTRY_CURRENCY_MAP.ES;
  const balancePen = balanceUsd * PEN_PER_USD;
  const usdEquivalent = inputMode === "pen" ? numericAmount / PEN_PER_USD : numericAmount / destMeta.perUsd;
  const convertedRecipient = usdEquivalent * destMeta.perUsd;
  // Same total the rate screen shows ("Total a pagar") and Guru chat charges: amount + route fee.
  const totalUsd = usdEquivalent * (1 + destMeta.interestRate);
  const totalPen = totalUsd * PEN_PER_USD;
  const insufficient = numericAmount > 0 && totalUsd > balanceUsd;

  const handleKeyPress = (key: (typeof KEYS)[number]) => {
    setError(null);
    if (key === "del") {
      setAmountStr((prev) => (prev.length <= 1 ? "0" : prev.slice(0, -1)));
      return;
    }
    if (key === ".") {
      setAmountStr((prev) => (prev.includes(".") ? prev : `${prev}.`));
      return;
    }
    setAmountStr((prev) => {
      if (prev.includes(".")) {
        const decimals = prev.split(".")[1] ?? "";
        if (decimals.length >= 2) return prev;
      }
      if (prev === "0") return key;
      if (prev.length >= 10) return prev;
      return `${prev}${key}`;
    });
  };

  const completeSendTo = async (contact: TransferContact) => {
    // Not rounded to cents here: the wallet rounds when debiting, and rounding first would make the
    // soles shown by the payment window differ by a cent from the "Pagas S/ … en total" on screen.
    const usdToSend = Math.max(0.01, totalUsd);
    // Opens "¿Cómo quieres pagar?" (instant or best rate) before asking for the password.
    const res = await sendTransfer(contact.belotag, usdToSend, "USD", { normalFeeRate: destMeta.interestRate, totalPen });
    if (!res.ok) {
      // Shown under the amount (e.g. "Envío cancelado" when the payment window is closed).
      setError(res.error ?? "No se pudo completar el envío.");
      setStep("amount");
      return;
    }
    const formatted =
      inputMode === "recipient"
        ? `${destMeta.symbol}${numericAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${destMeta.code}`
        : `S/ ${numericAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PEN`;
    const charged = res.chargedUsd ?? usdToSend;
    const saving = res.merchant && res.savedUsd
      ? ` Pagaste S/ ${(charged * PEN_PER_USD).toFixed(2)}: ahorraste S/ ${(res.savedUsd * PEN_PER_USD).toFixed(2)} con la mejor tasa (vía ${res.merchant}).`
      : ` Pagaste S/ ${(charged * PEN_PER_USD).toFixed(2)} en total.`;
    setSentInfo({ contact, formatted, receipt: res.receipt, saving });
  };

  const handleSendAction = () => {
    if (!selectedContact) {
      setStep("contacts");
      return;
    }
    if (numericAmount <= 0) {
      setError("Ingresa un monto para enviar");
      return;
    }
    if (insufficient) {
      setError("Saldo insuficiente");
      return;
    }
    if (sending) return;
    // Straight to "¿Cómo quieres pagar?" (instant or best rate); the total is already on screen.
    setError(null);
    setSending(true);
    void completeSendTo(selectedContact).finally(() => setSending(false));
  };

  if (sentInfo) {
    return (
      <SuccessOverlay
        title="¡Envío completado!"
        amount={sentInfo.formatted}
        detail={`Enviado a ${sentInfo.contact.name} (${sentInfo.contact.belotag}) en ${sentInfo.contact.countryName}.${sentInfo.saving}`}
        onDone={onBack}
        receipt={sentInfo.receipt}
      />
    );
  }

  if (step === "contacts" || !selectedContact) {
    return (
      <TransferContactsSheet
        contacts={contacts}
        onSaveContact={addContact}
        onBack={onBack}
        onSelectContact={(contact) => {
          setSelectedContact(contact);
          setInputMode("recipient");
          setAmountStr("0");
          setError(null);
          setStep("amount");
        }}
      />
    );
  }

  const inlineMessage = insufficient ? "Saldo insuficiente" : error;
  const canSend = numericAmount > 0 && !insufficient;
  const activeSymbol = inputMode === "pen" ? "S/ " : destMeta.symbol;

  return (
    <div className="flex min-h-screen flex-col justify-between bg-transparent px-5 pt-6 pb-8 text-foreground sm:px-7 animate-fade-slide">
      <header className="flex items-center gap-3">
        <Button
          variant="secondary"
          size="icon"
          onClick={() => setStep("contacts")}
          aria-label="Volver a contactos"
          className="size-10 shrink-0 rounded-full"
        >
          <ChevronLeft className="size-5" />
        </Button>
        <div className="glass-card flex min-w-0 items-center gap-2 rounded-full px-3 py-2">
          <CountryFlag code={selectedContact.countryCode} className="size-4" />
          <span className="truncate text-sm font-semibold">{selectedContact.name}</span>
          <span className="shrink-0 text-xs text-muted-foreground">· {selectedContact.countryName}</span>
        </div>
      </header>

      <section className="glass-card relative my-auto flex flex-col items-center overflow-hidden rounded-[30px] px-4 py-6 text-center" aria-label="Monto a enviar">
        <ParticleField />
        <p className="text-5xl leading-none font-extrabold tracking-tight tabular-nums text-foreground" aria-live="polite">
          {activeSymbol}{amountStr}
        </p>

        <div className="soft-inset relative mt-4 inline-flex items-center gap-1 rounded-full p-1" role="group" aria-label="Moneda del monto">
          <button
            type="button"
            onClick={() => { setInputMode("recipient"); setError(null); }}
            aria-pressed={inputMode === "recipient"}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              inputMode === "recipient" ? "liquid-button text-primary-foreground" : "text-muted-foreground hover:text-primary"
            }`}
          >
            <CountryFlag code={selectedContact.countryCode} className="size-3.5" />
            <span>{destMeta.code}</span>
          </button>
          <button
            type="button"
            onClick={() => { setInputMode("pen"); setError(null); }}
            aria-pressed={inputMode === "pen"}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
              inputMode === "pen" ? "liquid-button text-primary-foreground" : "text-muted-foreground hover:text-primary"
            }`}
          >
            <CountryFlag code="PE" className="size-3.5" />
            <span>S/ PEN</span>
          </button>
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          Tienes S/ {balancePen.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} PEN
        </p>

        {numericAmount > 0 && !insufficient && (
          <p className="mt-1 text-xs font-medium text-primary">
            {inputMode === "recipient"
              ? `Pagas S/ ${totalPen.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} en total (incluye comisión de ${destMeta.interestPercent})`
              : `Recibe ${destMeta.symbol}${convertedRecipient.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${destMeta.code} · pagas S/ ${totalPen.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} con comisión`}
          </p>
        )}

        {inlineMessage && (
          <p role="alert" className="mt-2 text-xs font-semibold text-destructive">
            {inlineMessage}
          </p>
        )}
      </section>

      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2" aria-label="Teclado numérico">
          {KEYS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleKeyPress(key)}
              aria-label={key === "del" ? "Borrar dígito" : `Número ${key}`}
              className="soft-key flex h-13 items-center justify-center rounded-2xl text-xl font-bold text-foreground"
            >
              {key === "del" ? <Delete className="size-5" strokeWidth={1.75} /> : key}
            </button>
          ))}
        </div>

        <Button
          type="button"
          onClick={handleSendAction}
          disabled={!canSend || sending}
          className="liquid-button h-13 w-full rounded-full text-base font-bold"
        >
          <Send className="size-4" /> Enviar
        </Button>
      </div>
    </div>
  );
}