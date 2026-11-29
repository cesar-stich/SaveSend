import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { ShieldAlert } from "lucide-react";
import { authorizeWalletTransfer } from "./gate.functions";
import { assessRisk, baselineHistory, type RiskAssessment, type RiskOperation } from "./risk-engine";
import { PasswordForm } from "@/components/belo/PasswordForm";
import { SecurityCodeStep } from "@/components/belo/SecurityCodeStep";
import {
  TRANSFER_CONTACTS,
  makeAliasContact,
  normalizeAlias,
  type DestinationCountry,
  type TransferContact,
} from "@/components/belo/TransferContactsSheet";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BestRateAgent, type BestRateOutcome, type BestRateRequest } from "@/components/belo/BestRateAgent";
import { SendModeChoice, type SendMode } from "@/components/belo/SendModePicker";
import { PEN_PER_USD, totalWithFee } from "./best-rate";

export type CurrencyCode = "USD" | "EUR" | "BRL" | "BTC";
export type TransactionType = "transfer" | "swap" | "payment" | "yield";
export type WalletView = "onboarding" | "home" | "transfer" | "swap" | "card" | "qr" | "profile" | "stats" | "contacts";

export interface Transaction {
  id: string;
  title: string;
  subtitle: string;
  type: TransactionType;
  amountDisplay: string;
  usdImpact: number;
  isPositive: boolean;
  dateLabel: string;
  /** Epoch ms; set on operations made during the demo (used by the risk engine). */
  createdAt?: number;
  /** $belotag of the recipient for transfers. */
  counterparty?: string;
}

export const DEMO_USER = {
  name: "Laura Gómez",
  belotag: "@laura.safesend",
  initials: "LG",
  role: "Diseñadora freelance · Remoto",
} as const;

// Simulated USD value per 1 unit of each currency
export const USD_RATES: Record<CurrencyCode, number> = {
  USD: 1,
  EUR: 1.08,
  BRL: 0.2,
  BTC: 65000,
};

export const CURRENCY_META: Record<
  CurrencyCode,
  { name: string; symbol: string; decimals: number; yieldLabel: string }
> = {
  USD: { name: "Dólar digital", symbol: "$", decimals: 2, yieldLabel: "3,33%" },
  EUR: { name: "Euro", symbol: "€", decimals: 2, yieldLabel: "2,10%" },
  BRL: { name: "Real brasileño", symbol: "R$", decimals: 2, yieldLabel: "17,30%" },
  BTC: { name: "Bitcoin", symbol: "₿", decimals: 6, yieldLabel: "0,10%" },
};

export function convertCurrency(amount: number, from: CurrencyCode, to: CurrencyCode): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const usdValue = amount * USD_RATES[from];
  return usdValue / USD_RATES[to];
}

export function formatCurrencyAmount(amount: number, currency: CurrencyCode): string {
  const meta = CURRENCY_META[currency];
  if (currency === "BTC") {
    return `${meta.symbol}${amount.toFixed(6)}`;
  }
  return `${meta.symbol}${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

const INITIAL_BALANCE_USD = 2450.0;

const INITIAL_TRANSACTIONS: Transaction[] = [
  {
    id: "tx-upwork",
    title: "Pago de Upwork",
    subtitle: "Depósito freelance · USD",
    type: "payment",
    amountDisplay: "+$800.00",
    usdImpact: 800,
    isPositive: true,
    dateLabel: "Hoy, 14:20",
  },
  {
    id: "tx-swap-eur",
    title: "Swap EUR → USD",
    subtitle: "1 EUR = 1.08 USD",
    type: "swap",
    amountDisplay: "−€200.00",
    usdImpact: 0,
    isPositive: false,
    dateLabel: "Ayer, 18:05",
  },
  {
    id: "tx-carlos",
    title: "Envío a @carlos",
    subtitle: "Transferencia por alias",
    type: "transfer",
    amountDisplay: "−$150.00",
    usdImpact: -150,
    isPositive: false,
    dateLabel: "26 Nov, 11:42",
  },
  {
    id: "tx-yield",
    title: "Rendimiento cripto",
    subtitle: "Acreditación diaria automática",
    type: "yield",
    amountDisplay: "+$12.50",
    usdImpact: 12.5,
    isPositive: true,
    dateLabel: "25 Nov, 09:00",
  },
];

interface PersistedWallet {
  balanceUsd: number;
  transactions: Transaction[];
  cardFrozen: boolean;
  balanceHidden: boolean;
  hasOnboarded: boolean;
  monthlySpentUsd: number;
  /** Epoch ms until which outgoing operations are blocked after failed security codes. */
  securityLockUntil: number;
  /** Contacts the user added (the demo's default contacts are always included too). */
  customContacts: TransferContact[];
  /** Money held in other currencies after swaps (USD lives in balanceUsd). */
  holdings: Record<ForeignCurrency, number>;
}

export type ForeignCurrency = Exclude<CurrencyCode, "USD">;

const STORAGE_KEY = "belo-demo-wallet-v1";
const SECURITY_LOCK_MS = 5 * 60 * 1000;

const DEFAULT_STATE: PersistedWallet = {
  balanceUsd: INITIAL_BALANCE_USD,
  transactions: INITIAL_TRANSACTIONS,
  cardFrozen: false,
  balanceHidden: false,
  hasOnboarded: false,
  monthlySpentUsd: 640,
  securityLockUntil: 0,
  customContacts: [],
  holdings: { EUR: 0, BRL: 0, BTC: 0 },
};

function readHoldings(value: unknown): Record<ForeignCurrency, number> {
  const raw = (value ?? {}) as Partial<Record<ForeignCurrency, unknown>>;
  const pick = (key: ForeignCurrency) => (typeof raw[key] === "number" && Number.isFinite(raw[key]) && (raw[key] as number) >= 0 ? (raw[key] as number) : 0);
  return { EUR: pick("EUR"), BRL: pick("BRL"), BTC: pick("BTC") };
}

/** Total wallet value in USD: dollars + every other currency converted. */
export function totalValueUsd(balanceUsd: number, holdings: Record<ForeignCurrency, number>) {
  return balanceUsd + (Object.keys(holdings) as ForeignCurrency[]).reduce((sum, c) => sum + holdings[c] * USD_RATES[c], 0);
}

const SPEND_ORDER: ForeignCurrency[] = ["EUR", "BRL", "BTC"];

/**
 * Takes `usd` out of the wallet: dollars first, then the other currencies
 * (converted at the wallet rates) so every currency the user holds is spendable.
 */
export function debitAcrossCurrencies(
  balanceUsd: number,
  holdings: Record<ForeignCurrency, number>,
  usd: number,
): { balanceUsd: number; holdings: Record<ForeignCurrency, number> } {
  let remaining = usd;
  const fromUsd = Math.min(balanceUsd, remaining);
  let nextUsd = balanceUsd - fromUsd;
  remaining -= fromUsd;
  const next = { ...holdings };
  for (const c of SPEND_ORDER) {
    if (remaining <= 1e-9) break;
    const valueUsd = next[c] * USD_RATES[c];
    const take = Math.min(valueUsd, remaining);
    next[c] = Math.max(0, Number((next[c] - take / USD_RATES[c]).toFixed(c === "BTC" ? 8 : 2)));
    remaining -= take;
  }
  nextUsd = Math.max(0, Number(nextUsd.toFixed(2)));
  return { balanceUsd: nextUsd, holdings: next };
}

export interface Receipt {
  /** Operation number shown to the user, e.g. "SS-48213". */
  id: string;
  /** Local date and time, e.g. "28 nov 2026, 18:42". */
  dateLabel: string;
}
type OperationResult = {
  ok: boolean;
  error?: string;
  receipt?: Receipt;
  /** Set when the best-rate agent ran: what was finally charged and how much it saved. */
  chargedUsd?: number;
  savedUsd?: number;
  merchant?: string | undefined;
};

/** Passing these opens the "¿Cómo quieres pagar?" window (instant or best rate) before the password. */
export interface TransferOptions {
  normalFeeRate: number;
  /** The "Total a pagar" the user is looking at, in soles, so the window shows the same number. */
  totalPen?: number;
}

interface ModeRequest {
  basePen: number;
  normalTotalPen: number;
  normalFeeRate: number;
}

function newReceipt(): Receipt {
  const now = new Date();
  const digits = String(Math.floor(10000 + Math.random() * 90000));
  const dateLabel = now.toLocaleString("es-PE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  return { id: `SS-${digits}`, dateLabel };
}
type ApprovalOutcome = "approved" | "cancelled" | "blocked";

interface ApprovalRequest {
  operation: RiskOperation;
  risk: RiskAssessment;
}

interface WalletContextValue extends PersistedWallet {
  hydrated: boolean;
  /** Everything the user can spend, in USD: dollars + other currencies converted. */
  totalBalanceUsd: number;
  completeOnboarding: () => void;
  sendTransfer: (belotag: string, amount: number, currency: CurrencyCode, options?: TransferOptions) => Promise<OperationResult>;
  executeSwap: (
    fromCurrency: CurrencyCode,
    toCurrency: CurrencyCode,
    amount: number,
  ) => { ok: boolean; converted: number; error?: string };
  simulateQrPayment: (merchant: string, amountUsd: number) => Promise<OperationResult>;
  /** Risk score an outgoing operation would get right now (no side effects). */
  assessOperation: (operation: RiskOperation, amountUsd: number, recipient?: string) => RiskAssessment;
  toggleCardFrozen: () => void;
  toggleBalanceHidden: () => void;
  resetDemo: () => void;
  /** Default demo contacts + the ones the user added. */
  contacts: TransferContact[];
  addContact: (name: string, alias: string, country: DestinationCountry) => { ok: boolean; error?: string; contact?: TransferContact };
  removeContact: (id: string) => void;
}

const WalletContext = createContext<WalletContextValue | null>(null);

function normalizeTag(belotag: string) {
  const clean = belotag.trim();
  return clean.startsWith("@") ? clean : `@${clean}`;
}

function lockMessage(until: number) {
  const minutes = Math.max(1, Math.ceil((until - Date.now()) / 60000));
  return `Por seguridad bloqueamos los envíos y pagos. Inténtalo en ${minutes} min.`;
}

const RISK_LABEL = { low: "bajo", medium: "medio", high: "alto" } as const;

export function WalletProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedWallet>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [approval, setApproval] = useState<ApprovalRequest | null>(null);
  const [approvalStage, setApprovalStage] = useState<"password" | "code">("password");
  const approvalRef = useRef<((outcome: ApprovalOutcome) => void) | null>(null);
  const [bestRate, setBestRate] = useState<BestRateRequest | null>(null);
  const bestRateRef = useRef<((outcome: BestRateOutcome) => void) | null>(null);
  const [modeRequest, setModeRequest] = useState<ModeRequest | null>(null);
  const modeRef = useRef<((mode: SendMode | null) => void) | null>(null);
  const busyRef = useRef(false);
  const blockMessageRef = useRef<string | null>(null);
  const latestState = useRef(state);
  latestState.current = state;

  const finishApproval = (outcome: ApprovalOutcome) => {
    const resolve = approvalRef.current;
    approvalRef.current = null;
    setApproval(null);
    resolve?.(outcome);
  };

  const finishBestRate = (outcome: BestRateOutcome) => {
    const resolve = bestRateRef.current;
    bestRateRef.current = null;
    setBestRate(null);
    resolve?.(outcome);
  };

  const requestBestRate = (request: BestRateRequest) =>
    new Promise<BestRateOutcome>((resolve) => {
      bestRateRef.current = resolve;
      setBestRate(request);
    });

  const finishMode = (mode: SendMode | null) => {
    const resolve = modeRef.current;
    modeRef.current = null;
    setModeRequest(null);
    resolve?.(mode);
  };

  const requestMode = (request: ModeRequest) =>
    new Promise<SendMode | null>((resolve) => {
      modeRef.current = resolve;
      setModeRequest(request);
    });

  useEffect(() => () => {
    approvalRef.current?.("cancelled");
    approvalRef.current = null;
    bestRateRef.current?.({ kind: "cancelled" });
    bestRateRef.current = null;
    modeRef.current?.(null);
    modeRef.current = null;
  }, []);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedWallet>;
        setState({
          balanceUsd: typeof parsed.balanceUsd === "number" ? parsed.balanceUsd : DEFAULT_STATE.balanceUsd,
          transactions: Array.isArray(parsed.transactions) ? parsed.transactions : DEFAULT_STATE.transactions,
          cardFrozen: typeof parsed.cardFrozen === "boolean" ? parsed.cardFrozen : DEFAULT_STATE.cardFrozen,
          balanceHidden: typeof parsed.balanceHidden === "boolean" ? parsed.balanceHidden : DEFAULT_STATE.balanceHidden,
          hasOnboarded: typeof parsed.hasOnboarded === "boolean" ? parsed.hasOnboarded : DEFAULT_STATE.hasOnboarded,
          monthlySpentUsd:
            typeof parsed.monthlySpentUsd === "number" ? parsed.monthlySpentUsd : DEFAULT_STATE.monthlySpentUsd,
          securityLockUntil:
            typeof parsed.securityLockUntil === "number" ? parsed.securityLockUntil : DEFAULT_STATE.securityLockUntil,
          customContacts: Array.isArray(parsed.customContacts) ? parsed.customContacts : DEFAULT_STATE.customContacts,
          holdings: readHoldings(parsed.holdings),
        });
      }
    } catch {
      // Ignore malformed storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, hydrated]);

  const assessOperation = (operation: RiskOperation, amountUsd: number, recipient?: string) => {
    const now = new Date();
    const current = latestState.current;
    const history = [
      ...baselineHistory(now.getTime()),
      ...current.transactions
        .filter((tx) => typeof tx.createdAt === "number" && tx.usdImpact < 0)
        .map((tx) => ({ usdAmount: -tx.usdImpact, createdAt: tx.createdAt as number, recipient: tx.counterparty })),
    ];
    return assessRisk({
      operation,
      amountUsd,
      balanceUsd: totalValueUsd(current.balanceUsd, current.holdings),
      recipient: recipient ? normalizeTag(recipient) : undefined,
      history,
      now,
    });
  };

  const requestApproval = (request: ApprovalRequest) =>
    new Promise<ApprovalOutcome>((resolve) => {
      approvalRef.current = resolve;
      setApprovalStage("password");
      setApproval(request);
    });

  // Shared gate for every outgoing operation: risk score → password (and SMS code when high risk).
  const authorizeOutgoing = async (
    operation: RiskOperation,
    amountUsd: number,
    recipient?: string,
  ): Promise<OperationResult> => {
    if (latestState.current.securityLockUntil > Date.now()) {
      return { ok: false, error: lockMessage(latestState.current.securityLockUntil) };
    }
    if (busyRef.current) return { ok: false, error: "Ya hay una operación pendiente de confirmación." };
    const risk = assessOperation(operation, amountUsd, recipient);
    // Low-risk QR payments stay instant, as before; transfers always ask for the password.
    if (operation === "payment" && risk.level === "low") return { ok: true };
    busyRef.current = true;
    blockMessageRef.current = null;
    const outcome = await requestApproval({ operation, risk });
    busyRef.current = false;
    if (outcome === "blocked") {
      // The server holds the real lock; this local copy only avoids reopening the dialog.
      if (/bloque/i.test(blockMessageRef.current ?? "bloque")) {
        const until = Date.now() + SECURITY_LOCK_MS;
        setState((prev) => ({ ...prev, securityLockUntil: until }));
      }
      return { ok: false, error: blockMessageRef.current ?? "Bloqueamos los envíos y pagos por 5 minutos por seguridad." };
    }
    if (outcome === "cancelled") {
      return {
        ok: false,
        error: operation === "payment" ? "Pago cancelado. No se realizó ningún cargo." : "Envío cancelado. No se realizó ningún cargo.",
      };
    }
    return { ok: true };
  };

  const completeOnboarding = () => {
    setState((prev) => ({ ...prev, hasOnboarded: true }));
  };

  const sendTransfer = async (belotag: string, amount: number, currency: CurrencyCode, options?: TransferOptions) => {
    const cleanTag = belotag.trim();
    if (!cleanTag || cleanTag.length < 2) {
      return { ok: false, error: "Ingresa un alias válido." };
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, error: "Ingresa un monto mayor a cero." };
    }
    const usdCost = amount * USD_RATES[currency];
    const spendable = () => totalValueUsd(latestState.current.balanceUsd, latestState.current.holdings);
    if (usdCost > spendable() + 0.005) {
      return { ok: false, error: "Saldo insuficiente para esta transferencia." };
    }
    const normalizedTag = normalizeTag(cleanTag);

    // "¿Cómo quieres pagar?": instant at the current rate, or best rate (may take longer).
    let mode: SendMode = "normal";
    if (options && currency === "USD") {
      if (busyRef.current) return { ok: false, error: "Ya hay una operación pendiente de confirmación." };
      busyRef.current = true;
      const chosen = await requestMode({
        basePen: (usdCost / (1 + options.normalFeeRate)) * PEN_PER_USD,
        normalTotalPen: options.totalPen ?? usdCost * PEN_PER_USD,
        normalFeeRate: options.normalFeeRate,
      });
      busyRef.current = false;
      if (!chosen) return { ok: false, error: "Envío cancelado. No se realizó ningún cargo." };
      mode = chosen;
    }

    const auth = await authorizeOutgoing("transfer", usdCost, normalizedTag);
    if (!auth.ok) return auth;
    if (usdCost > spendable() + 0.005) return { ok: false, error: "Saldo insuficiente para esta transferencia." };

    // Best-rate agent: the authorized money waits in custody while merchants are compared.
    let chargedUsd = usdCost;
    let merchant: string | undefined;
    if (options && currency === "USD" && mode === "best") {
      const baseUsd = usdCost / (1 + options.normalFeeRate);
      busyRef.current = true;
      const deal = await requestBestRate({ recipient: normalizedTag, baseUsd, normalFeeRate: options.normalFeeRate, normalTotalUsd: usdCost });
      busyRef.current = false;
      if (deal.kind === "cancelled") {
        return { ok: false, error: "Envío cancelado. Tu plata salió de custodia y volvió a tu saldo; no se realizó ningún cargo." };
      }
      if (deal.kind === "best") {
        chargedUsd = Math.min(usdCost, totalWithFee(baseUsd, deal.feeRate));
        merchant = deal.merchant;
      }
    }
    // Not rounded here, so the saving shown by the agent and by the receipt is the same number.
    const savedUsd = Math.max(0, usdCost - chargedUsd);
    const chargedAmount = currency === "USD" ? chargedUsd : amount;

    const receipt = newReceipt();
    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      title: `Envío a ${normalizedTag}`,
      subtitle: merchant ? `Op. #${receipt.id} · mejor tasa vía ${merchant}` : `Op. #${receipt.id} · ${currency}`,
      type: "transfer",
      amountDisplay: `−${formatCurrencyAmount(chargedAmount, currency)}`,
      usdImpact: -chargedUsd,
      isPositive: false,
      dateLabel: "Ahora mismo",
      createdAt: Date.now(),
      counterparty: normalizedTag,
    };
    setState((prev) => ({
      ...prev,
      ...debitAcrossCurrencies(prev.balanceUsd, prev.holdings, chargedUsd),
      transactions: [newTx, ...prev.transactions],
    }));
    return options ? { ok: true, receipt, chargedUsd, savedUsd, merchant } : { ok: true, receipt };
  };

  const executeSwap = (fromCurrency: CurrencyCode, toCurrency: CurrencyCode, amount: number) => {
    if (fromCurrency === toCurrency) {
      return { ok: false, converted: 0, error: "Elige dos monedas diferentes." };
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return { ok: false, converted: 0, error: "Ingresa un monto válido." };
    }
    const current = latestState.current;
    const available = fromCurrency === "USD" ? current.balanceUsd : current.holdings[fromCurrency];
    if (amount > available + 1e-9) {
      return {
        ok: false,
        converted: 0,
        error: `No tienes suficiente ${fromCurrency}. Disponible: ${formatCurrencyAmount(available, fromCurrency)}.`,
      };
    }
    const converted = convertCurrency(amount, fromCurrency, toCurrency);
    const round = (value: number, currency: CurrencyCode) => Number(value.toFixed(currency === "BTC" ? 8 : 2));
    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      title: `Swap ${fromCurrency} → ${toCurrency}`,
      subtitle: `Recibiste ${formatCurrencyAmount(converted, toCurrency)}`,
      type: "swap",
      amountDisplay: `−${formatCurrencyAmount(amount, fromCurrency)}`,
      usdImpact: 0,
      isPositive: true,
      dateLabel: "Ahora mismo",
    };
    // Move the money: subtract from the source currency, add to the target one.
    setState((prev) => {
      const holdings = { ...prev.holdings };
      let balanceUsd = prev.balanceUsd;
      if (fromCurrency === "USD") balanceUsd = round(balanceUsd - amount, "USD");
      else holdings[fromCurrency] = Math.max(0, round(holdings[fromCurrency] - amount, fromCurrency));
      if (toCurrency === "USD") balanceUsd = round(balanceUsd + converted, "USD");
      else holdings[toCurrency] = round(holdings[toCurrency] + converted, toCurrency);
      return { ...prev, balanceUsd: Math.max(0, balanceUsd), holdings, transactions: [newTx, ...prev.transactions] };
    });
    return { ok: true, converted };
  };

  const simulateQrPayment = async (merchant: string, amountUsd: number) => {
    if (!Number.isFinite(amountUsd) || amountUsd <= 0) {
      return { ok: false, error: "El monto debe ser mayor a cero." };
    }
    if (latestState.current.cardFrozen) {
      return { ok: false, error: "Tu tarjeta está congelada. Descongélala en Perfil → Tarjeta para volver a pagar." };
    }
    const spendable = () => totalValueUsd(latestState.current.balanceUsd, latestState.current.holdings);
    if (amountUsd > spendable() + 0.005) {
      return { ok: false, error: "Saldo insuficiente para este pago QR." };
    }
    const auth = await authorizeOutgoing("payment", amountUsd);
    if (!auth.ok) return auth;
    if (latestState.current.cardFrozen) {
      return { ok: false, error: "Tu tarjeta está congelada. Descongélala en Perfil → Tarjeta para volver a pagar." };
    }
    if (amountUsd > spendable() + 0.005) return { ok: false, error: "Saldo insuficiente para este pago QR." };
    const receipt = newReceipt();
    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      title: `Pago QR · ${merchant}`,
      subtitle: `Op. #${receipt.id} · sin comisiones`,
      type: "payment",
      amountDisplay: `−$${amountUsd.toFixed(2)}`,
      usdImpact: -amountUsd,
      isPositive: false,
      dateLabel: "Ahora mismo",
      createdAt: Date.now(),
    };
    setState((prev) => ({
      ...prev,
      ...debitAcrossCurrencies(prev.balanceUsd, prev.holdings, amountUsd),
      monthlySpentUsd: Number((prev.monthlySpentUsd + amountUsd).toFixed(2)),
      transactions: [newTx, ...prev.transactions],
    }));
    return { ok: true, receipt };
  };

  const toggleCardFrozen = () => {
    setState((prev) => ({ ...prev, cardFrozen: !prev.cardFrozen }));
  };

  const toggleBalanceHidden = () => {
    setState((prev) => ({ ...prev, balanceHidden: !prev.balanceHidden }));
  };

  const resetDemo = () => {
    // Keeps the user's saved contacts; resets money and movements.
    setState((prev) => ({ ...DEFAULT_STATE, hasOnboarded: true, customContacts: prev.customContacts }));
  };

  const contacts = [...TRANSFER_CONTACTS, ...state.customContacts];

  const addContact = (name: string, alias: string, country: DestinationCountry) => {
    const cleanName = name.trim().replace(/\s+/g, " ");
    const normalized = normalizeAlias(alias);
    if (cleanName.length < 2 || cleanName.length > 40) return { ok: false, error: "Escribe un nombre de 2 a 40 letras." };
    if (!normalized) return { ok: false, error: "Escribe un alias válido, por ejemplo @juan.perez." };
    if (normalized === DEMO_USER.belotag) return { ok: false, error: "Ese es tu propio alias." };
    if (contacts.some((c) => c.belotag.toLowerCase() === normalized)) return { ok: false, error: "Ya tienes un contacto con ese alias." };
    const base = makeAliasContact(normalized, country);
    const initials = cleanName.split(" ").map((w) => w[0] ?? "").join("").slice(0, 2).toUpperCase();
    const contact: TransferContact = { ...base, id: `custom-${Date.now()}`, name: cleanName, initials: initials || base.initials };
    setState((prev) => ({ ...prev, customContacts: [...prev.customContacts, contact] }));
    return { ok: true, contact };
  };

  const removeContact = (id: string) => {
    setState((prev) => ({ ...prev, customContacts: prev.customContacts.filter((c) => c.id !== id) }));
  };

  const pendingApproval = approvalRef.current;
  const isPayment = approval?.operation === "payment";
  const risk = approval?.risk;
  return (
    <WalletContext.Provider
      value={{
        ...state,
        hydrated,
        totalBalanceUsd: totalValueUsd(state.balanceUsd, state.holdings),
        completeOnboarding,
        sendTransfer,
        executeSwap,
        simulateQrPayment,
        assessOperation,
        toggleCardFrozen,
        toggleBalanceHidden,
        resetDemo,
        contacts,
        addContact,
        removeContact,
      }}
    >
      {children}
      <Dialog open={approval !== null} onOpenChange={(open) => { if (!open) finishApproval("cancelled"); }}>
        <DialogContent className="max-w-[calc(100%-32px)] sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>
              {approvalStage === "code" ? "Verificación adicional" : isPayment ? "Confirma tu pago" : "Confirma tu envío"}
            </DialogTitle>
            <DialogDescription>
              {approvalStage === "code"
                ? "Por ser una operación de riesgo alto, ingresa el código que te enviamos por SMS."
                : isPayment
                  ? "Ingresa tu clave para confirmar el pago."
                  : "Ingresa tu clave para enviar el dinero."}
            </DialogDescription>
          </DialogHeader>
          {risk && risk.level !== "low" && (
            <div
              role="alert"
              className={`rounded-2xl border p-3.5 text-left ${risk.level === "high" ? "border-destructive/40 bg-destructive/8" : "border-primary/30 bg-accent/50"}`}
            >
              <p className={`flex items-center gap-2 text-sm font-bold ${risk.level === "high" ? "text-destructive" : "text-primary"}`}>
                <ShieldAlert className="size-4" />
                Operación inusual · riesgo {RISK_LABEL[risk.level]} ({risk.score}/100)
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                {risk.reasons.map((reason) => <li key={reason}>{reason}</li>)}
              </ul>
            </div>
          )}
          {approvalStage === "password" ? (
            <PasswordForm
              verify={(password) => authorizeWalletTransfer({ data: { password } })}
              onSuccess={() => {
                if (approvalRef.current !== pendingApproval) return;
                if (risk?.level === "high") setApprovalStage("code");
                else finishApproval("approved");
              }}
              submitLabel={isPayment ? "Confirmar y pagar" : "Confirmar y enviar"}
            />
          ) : (
            <SecurityCodeStep
              onVerified={() => finishApproval("approved")}
              onBlocked={(message) => { blockMessageRef.current = message; finishApproval("blocked"); }}
            />
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={modeRequest !== null} onOpenChange={(open) => { if (!open) finishMode(null); }}>
        <DialogContent className="max-w-[calc(100%-32px)] sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>¿Cómo quieres pagar?</DialogTitle>
            <DialogDescription>Elige una opción. Después te pedimos tu clave.</DialogDescription>
          </DialogHeader>
          {modeRequest && (
            <SendModeChoice
              basePen={modeRequest.basePen}
              normalTotalPen={modeRequest.normalTotalPen}
              normalFeeRate={modeRequest.normalFeeRate}
              onChoose={finishMode}
            />
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={bestRate !== null} onOpenChange={(open) => { if (!open) finishBestRate({ kind: "cancelled" }); }}>
        <DialogContent
          className="max-w-[calc(100%-32px)] sm:max-w-sm"
          onInteractOutside={(event) => event.preventDefault()}
        >
          <DialogHeader>
            <DialogTitle>Agente de mejor tasa</DialogTitle>
            <DialogDescription>
              {bestRate ? `Buscamos quién te cobra menos por enviar a ${bestRate.recipient}.` : ""}
            </DialogDescription>
          </DialogHeader>
          {bestRate && <BestRateAgent request={bestRate} onResolve={finishBestRate} />}
        </DialogContent>
      </Dialog>
    </WalletContext.Provider>
  );
}

export function useWallet() {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet debe usarse dentro de WalletProvider");
  return ctx;
}
