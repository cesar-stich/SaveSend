import { TRANSFER_CONTACTS, type TransferContact } from "@/components/belo/TransferContactsSheet";
import { COUNTRY_CURRENCY_MAP, PEN_PER_USD } from "@/components/belo/TransferRateScreen";
import type { GuruInputMode } from "./guru-transfer";

// Understands one-line requests (typed or dictated) such as
// "envía 50 soles a Sofía", "manda 20 euros a Lucía", "transfiere 100 a @carlos".

export interface TransferIntent {
  hasVerb: boolean;
  contact: TransferContact | null;
  /** Amount already expressed in `mode` (destination currency or PEN). */
  amount: number | null;
  mode: GuruInputMode;
  /** Set when the spoken currency was neither PEN nor the recipient's, so we converted it to PEN. */
  convertedFrom: string | null;
  /** "@alias" written in the message that is NOT one of the saved contacts. */
  unknownAlias: string | null;
  /** Currency named in the message (PEN, USD, EUR, BRL, PESO…), if any. */
  spokenCurrency: string | null;
}

const ALIAS_TOKEN = /@[a-z0-9][a-z0-9._]{2,29}/i;

export function normalizeText(text: string) {
  return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

const VERB = /\b(envi|mand|transfer|pasa|pag|deposit|gira|yapea)/;
const AMOUNT = /(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d{1,2})?)/;

const CURRENCY_WORDS: { pattern: RegExp; code: string }[] = [
  { pattern: /(\bs\/|\bsoles?\b|\bpen\b)/, code: "PEN" },
  { pattern: /(\bdolar(es)?\b|\busd\b)/, code: "USD" },
  { pattern: /(€|\beuros?\b|\beur\b)/, code: "EUR" },
  { pattern: /(\br\$|\breal(es)?\b|\bbrl\b)/, code: "BRL" },
  { pattern: /\bpesos?\b/, code: "PESO" },
];

function parseAmount(raw: string) {
  // "1.500" / "1,500" → thousands; "50,5" / "50.5" → decimals.
  const value = /^\d{1,3}([.,]\d{3})+$/.test(raw) ? raw.replace(/[.,]/g, "") : raw.replace(",", ".");
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? amount : null;
}

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function findContact(text: string, contacts: TransferContact[]) {
  return (
    contacts.find((contact) => {
      const [firstName = ""] = normalizeText(contact.name.replace("@", "")).split(" ");
      const tag = normalizeText(contact.belotag.replace("@", ""));
      return (
        (firstName.length >= 2 && new RegExp(`\\b${escapeRegex(firstName)}\\b`).test(text)) ||
        text.includes(normalizeText(contact.belotag)) ||
        new RegExp(`\\b${escapeRegex(tag)}\\b`).test(text)
      );
    }) ?? null
  );
}

function perUsdFor(code: string) {
  if (code === "USD") return 1;
  return Object.values(COUNTRY_CURRENCY_MAP).find((meta) => meta.code === code)?.perUsd ?? null;
}

/**
 * Expresses `amount` (in currency `code`) the way Guru's transfer flow expects it:
 * in the recipient's currency, or in PEN (converting any other currency to PEN).
 */
export function resolveAmountForContact(contact: TransferContact, amount: number, code: string | null) {
  const dest = COUNTRY_CURRENCY_MAP[contact.countryCode];
  const resolved = code === "PESO" ? dest.code : code;
  if (!resolved || resolved === dest.code) return { amount, mode: "recipient" as GuruInputMode, convertedFrom: null };
  if (resolved === "PEN") return { amount, mode: "pen" as GuruInputMode, convertedFrom: null };
  const perUsd = perUsdFor(resolved);
  if (!perUsd) return { amount, mode: "recipient" as GuruInputMode, convertedFrom: null };
  return {
    amount: Number(((amount / perUsd) * PEN_PER_USD).toFixed(2)),
    mode: "pen" as GuruInputMode,
    convertedFrom: resolved,
  };
}

export function parseTransferIntent(input: string, contacts: TransferContact[] = TRANSFER_CONTACTS): TransferIntent {
  const text = normalizeText(input);
  const contact = findContact(text, contacts);
  // Ignore digits inside an alias ("@juan99") when looking for the amount.
  const amountMatch = text.replace(new RegExp(ALIAS_TOKEN.source, "gi"), " ").match(AMOUNT);
  const amount = amountMatch?.[1] ? parseAmount(amountMatch[1]) : null;
  const spoken = CURRENCY_WORDS.find(({ pattern }) => pattern.test(text))?.code ?? null;
  const hasVerb = VERB.test(text);

  const aliasToken = input.match(ALIAS_TOKEN)?.[0]?.toLowerCase().replace(/\.$/, "") ?? null;
  const unknownAlias =
    !contact && aliasToken && !contacts.some((c) => c.belotag.toLowerCase() === aliasToken) ? aliasToken : null;

  if (contact && amount !== null) {
    return { hasVerb, contact, ...resolveAmountForContact(contact, amount, spoken), unknownAlias: null, spokenCurrency: spoken };
  }
  return { hasVerb, contact, amount, mode: "recipient", convertedFrom: null, unknownAlias, spokenCurrency: spoken };
}
