import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type SyntheticEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUp,
  Camera,
  Check,
  CheckCircle2,
  ImagePlus,
  Mic,
  Pencil,
  ShieldAlert,
  Sparkles,
  Square,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWallet, type Transaction } from "@/lib/wallet-store";
import {
  calculateGuruTransfer,
  parseGuruAmount,
  type GuruInputMode,
} from "@/lib/guru-transfer";
import { normalizeText, parseTransferIntent, resolveAmountForContact } from "@/lib/guru-intent";
import { computeSpendingStats } from "@/lib/spending";
import { decodeQrFromImage, parseBeloQrPayload, readFileAsDataUrl } from "@/lib/qr";
import type { RiskAssessment } from "@/lib/risk-engine";
import { PEN_PER_USD } from "./TransferRateScreen";
import { ParticleField } from "./ParticleField";
import { CameraCapture, isLiveCameraSupported } from "./CameraCapture";
import { useVoiceNote, type VoiceNote } from "./useVoiceNote";
import {
  CountryFlag,
  DESTINATION_COUNTRIES,
  TRANSFER_CONTACTS,
  makeAliasContact,
  normalizeAlias,
  type DestinationCountry,
  type TransferContact,
} from "./TransferContactsSheet";

interface ChatMessage {
  id: number;
  sender: "assistant" | "user";
  text: string;
  imageUrl?: string;
  audio?: { url: string | null; durationSec: number };
}

type FlowStep = "idle" | "contact" | "alias" | "country" | "amount" | "review" | "success";

const INITIAL_MESSAGE: ChatMessage = {
  id: 0,
  sender: "assistant",
  text: "Hola, soy Guru. Puedo ayudarte a enviar dinero paso a paso. También puedes mandarme un audio o una foto de un código QR.",
};

const SUGGESTIONS = ["Enviar dinero", "¿Cuál es mi saldo?", "¿Qué comisión pagaré?", "¿Cómo cambio moneda?"];
const QUICK_AMOUNTS = [10, 50, 100];
const RISK_LABEL = { low: "bajo", medium: "medio", high: "alto" } as const;

function formatNumber(value: number) {
  return value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatDuration(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// Chrome's MediaRecorder writes WebM without a duration, so <audio> shows 0:00.
// Seeking far past the end makes the browser compute the real duration.
function fixWebmDuration(event: SyntheticEvent<HTMLAudioElement>) {
  const audio = event.currentTarget;
  if (Number.isFinite(audio.duration)) return;
  const reset = () => {
    audio.removeEventListener("timeupdate", reset);
    audio.currentTime = 0;
  };
  audio.addEventListener("timeupdate", reset);
  audio.currentTime = 1e101;
}

interface ReplyContext {
  balanceUsd: number;
  monthlySpentUsd: number;
  transactions: Transaction[];
}

function getAssistantReply(message: string, ctx: ReplyContext) {
  const normalized = message.toLocaleLowerCase("es");

  if (/saldo|cu[aá]nto tengo|disponible/.test(normalized)) {
    return `Tu saldo disponible es $${formatNumber(ctx.balanceUsd)} USD (≈ S/ ${formatNumber(ctx.balanceUsd * PEN_PER_USD)}).`;
  }
  if (/gast|consum/.test(normalized)) {
    return `Este mes llevas $${formatNumber(ctx.monthlySpentUsd)} USD en gastos con tu cuenta.`;
  }
  if (/[uú]ltim|reciente|movimiento/.test(normalized)) {
    const last = ctx.transactions.find((tx) => tx.type === "transfer");
    return last
      ? `Tu último envío fue «${last.title}» por ${last.amountDisplay} (${last.dateLabel}).`
      : "Todavía no tienes envíos registrados.";
  }
  if (/comisi|costo|inter[eé]s|total|pagar[eé]/.test(normalized)) {
    return "Cada envío cobra una comisión de entre 1.1 % y 1.3 % según el país. Antes de confirmar verás el monto, la comisión y el total a pagar en soles. Nada se descuenta hasta que confirmes.";
  }
  if (/cambi|moneda|swap|convert/.test(normalized)) {
    return "En la sección Cambiar puedes convertir tu saldo entre las monedas disponibles. Revisa el monto que recibirás antes de confirmar.";
  }
  if (/qr|pago|pagar/.test(normalized)) {
    return "Para un pago QR, abre Pagar QR desde Inicio, elige uno de los comercios de ejemplo y revisa los datos antes de confirmar. También puedes tomarle una foto a un QR de cobro SafeSend AI aquí en el chat.";
  }
  if (/tarjeta|congel|bloque/.test(normalized)) {
    return "En Perfil, abre Tarjeta para consultar sus datos y congelarla o reactivarla cuando lo necesites.";
  }
  return "Puedo ayudarte a enviar dinero (prueba «envía 50 soles a Sofía»), leer códigos QR de cobro o responder sobre tu saldo, gastos, cambios y tu tarjeta.";
}

function riskNote(risk: RiskAssessment | null) {
  if (!risk || risk.level === "low") return "";
  return ` Ojo: este envío es inusual (riesgo ${RISK_LABEL[risk.level]}): ${risk.reasons[0]?.toLowerCase() ?? "revisa los datos"}. Te pediremos verificación adicional.`;
}

export function GuruChat() {
  const wallet = useWallet();
  const { sendTransfer } = wallet;
  // Everything the user can spend (dollars + other currencies), same as the transfer screen.
  const balanceUsd = (wallet.totalBalanceUsd as number | undefined) ?? wallet.balanceUsd;
  const transactions = wallet.transactions ?? [];
  // Same monthly total as "Mis gastos" (QR payments + transfers).
  const monthlySpentUsd = computeSpendingStats(transactions, Date.now()).monthTotal;
  const assessOperation = wallet.assessOperation as typeof wallet.assessOperation | undefined;
  const contacts = (wallet.contacts as typeof wallet.contacts | undefined) ?? TRANSFER_CONTACTS;
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [draft, setDraft] = useState("");
  const [isReplying, setIsReplying] = useState(false);
  const [step, setStep] = useState<FlowStep>("idle");
  const [paidResult, setPaidResult] = useState<{ pen: number; savedPen: number } | null>(null);  const [selectedContact, setSelectedContact] = useState<TransferContact | null>(null);
  const [inputMode, setInputMode] = useState<GuruInputMode>("recipient");
  const [amount, setAmount] = useState(0);
  const [pendingAlias, setPendingAlias] = useState<string | null>(null);
  const [pendingAmount, setPendingAmount] = useState<{ amount: number; currency: string | null } | null>(null);
  const [customAmount, setCustomAmount] = useState("");
  const [cameraOpen, setCameraOpen] = useState(false);
  const nextIdRef = useRef(1);
  const replyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement>(null);

  const summary = selectedContact
    ? calculateGuruTransfer(amount, selectedContact, inputMode)
    : null;
  const balancePen = balanceUsd * PEN_PER_USD;
  const reviewRisk =
    step === "review" && selectedContact && summary && assessOperation
      ? assessOperation("transfer", summary.totalUsd, selectedContact.belotag)
      : null;

  useEffect(() => {
    return () => {
      if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", handleEscape);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) messagesEndRef.current?.scrollIntoView({ block: "end" });
  }, [isOpen, messages, isReplying, step]);

  const addMessage = (sender: ChatMessage["sender"], text: string, extra?: Pick<ChatMessage, "imageUrl" | "audio">) => {
    const message: ChatMessage = { id: nextIdRef.current++, sender, text, ...extra };
    setMessages((current) => [...current, message]);
  };

  const queueAssistant = (text: string, afterReply?: () => void) => {
    setIsReplying(true);
    replyTimerRef.current = setTimeout(() => {
      addMessage("assistant", text);
      afterReply?.();
      setIsReplying(false);
      replyTimerRef.current = null;
    }, 250);
  };

  // `label === null` skips echoing the user's message (already shown as an audio/photo bubble).
  const echo = (label: string | null) => {
    if (label !== null) addMessage("user", label);
  };

  const startSend = (label: string | null = "Enviar dinero") => {
    echo(label);
    setSelectedContact(null);
    setAmount(0);
    setDraft("");
    setInputMode("recipient");
    setStep("contact");
    queueAssistant("¿A quién quieres enviarle? Elige uno de tus contactos.");
  };

  const selectContact = (contact: TransferContact, label: string | null = contact.name) => {
    const destination = calculateGuruTransfer(1, contact, "recipient").destination;
    echo(label);
    setSelectedContact(contact);
    setInputMode("recipient");
    setAmount(0);
    setDraft("");
    setStep("amount");
    queueAssistant(`¿Cuánto quieres enviarle a ${contact.name}? Escribe el monto en ${destination.code} o elige una opción.`);
  };

  // Shared by typed amounts, one-line requests, voice notes and QR codes.
  const prepareReview = (contact: TransferContact, value: number, mode: GuruInputMode, intro: string) => {
    const nextSummary = calculateGuruTransfer(value, contact, mode);
    setSelectedContact(contact);
    setInputMode(mode);
    setAmount(value);
    setDraft("");
    if (nextSummary.totalToPayPen > balancePen) {
      setStep("amount");
      queueAssistant(`El total (S/ ${formatNumber(nextSummary.totalToPayPen)}) supera tu saldo disponible de S/ ${formatNumber(balancePen)}. Prueba con un monto menor.`);
      return;
    }
    const risk = assessOperation?.("transfer", nextSummary.totalUsd, contact.belotag) ?? null;
    queueAssistant(`${intro}${riskNote(risk)}`, () => setStep("review"));
  };

  const submitAmount = (value: string, label: string | null = value.trim()) => {
    if (!selectedContact || isReplying) return;
    // Accepts "50", "50 soles", "S/ 50", "1.500", "20 euros"… (same reader as one-line requests).
    const intent = parseTransferIntent(value, contacts);
    const numericAmount = intent.amount ?? parseGuruAmount(value);
    echo(label);
    setDraft("");

    if (!numericAmount || numericAmount <= 0) {
      queueAssistant("Escribe un monto mayor a cero, por ejemplo 50, 50 soles o S/ 50.");
      return;
    }
    if (intent.spokenCurrency) {
      const resolved = resolveAmountForContact(selectedContact, numericAmount, intent.spokenCurrency);
      const converted = resolved.convertedFrom ? ` (convertí ${resolved.convertedFrom} a soles)` : "";
      prepareReview(selectedContact, resolved.amount, resolved.mode, `Encontré una ruta para tu envío${converted}. Revisa el total antes de confirmar.`);
      return;
    }
    prepareReview(selectedContact, numericAmount, inputMode, "Encontré una ruta para tu envío. Revisa el total antes de confirmar.");
  };

  const editAmount = () => {
    if (isReplying) return;
    setDraft(String(amount));
    setStep("amount");
    window.requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
  };

  const cancelSend = (label: string | null = "Cancelar envío") => {
    echo(label);
    addMessage("assistant", "Envío cancelado. No se realizó ningún cargo.");
    setStep("idle");
    setSelectedContact(null);
    setAmount(0);
  };

  const confirmSend = async () => {
    if (!selectedContact || !summary || isReplying) return;
    setIsReplying(true);
    // Opens "¿Cómo quieres pagar?" (instant or best rate) before asking for the password.
    const result = await sendTransfer(selectedContact.belotag, summary.totalUsd, "USD", {
      normalFeeRate: summary.destination.interestRate,
      totalPen: summary.totalToPayPen,
    });
    setIsReplying(false);
    if (!result.ok) {
      addMessage("assistant", result.error ?? "No se pudo completar el envío. Revisa el monto e inténtalo otra vez.");
      return;
    }

    addMessage("user", "Confirmar envío");
    const paidPen = result.chargedUsd !== undefined ? result.chargedUsd * PEN_PER_USD : summary.totalToPayPen;
    const saving = result.merchant && result.savedUsd
      ? ` El agente de mejor tasa eligió a ${result.merchant}: ahorraste S/ ${formatNumber(result.savedUsd * PEN_PER_USD)}.`
      : "";
    setPaidResult({ pen: paidPen, savedPen: (result.savedUsd ?? 0) * PEN_PER_USD });
    addMessage(
      "assistant",
      `Listo. Enviamos ${summary.destination.symbol}${formatNumber(summary.recipientAmount)} ${summary.destination.code} a ${selectedContact.name}. Pagaste S/ ${formatNumber(paidPen)} en total.${saving}${result.receipt ? ` Comprobante: Op. #${result.receipt.id} · ${result.receipt.dateLabel}.` : ""}`,
    );
    setStep("success");
  };

  // ---- Sending to an alias that is not a saved contact ----
  const askCountry = (alias: string, amountInfo: { amount: number; currency: string | null } | null) => {
    setPendingAlias(alias);
    setPendingAmount(amountInfo);
    setSelectedContact(null);
    setStep("country");
    queueAssistant(`${alias} no está en tus contactos. ¿En qué país recibe? Así sé en qué moneda le llega. Como es la primera vez, el detector de riesgo lo revisa con más cuidado.`);
  };

  const chooseCountry = (code: DestinationCountry, label: string | null = null) => {
    if (!pendingAlias) return;
    echo(label);
    const contact = makeAliasContact(pendingAlias, code);
    const pending = pendingAmount;
    setPendingAlias(null);
    setPendingAmount(null);
    if (pending) {
      const resolved = resolveAmountForContact(contact, pending.amount, pending.currency);
      prepareReview(contact, resolved.amount, resolved.mode, `Listo, envío a ${contact.belotag} en ${contact.countryName}. Revisa el total antes de confirmar.`);
      return;
    }
    selectContact(contact, null);
  };

  const startNewAlias = () => {
    if (isReplying) return;
    addMessage("user", "Enviar a otro alias");
    setStep("alias");
    queueAssistant("Escribe el alias de la persona, por ejemplo @juan.perez.");
  };

  const handleUserText = (value: string, opts: { fromVoice?: boolean } = {}) => {
    const text = value.trim();
    if (!text || isReplying) return;
    const label = opts.fromVoice ? null : text;
    const lower = text.toLocaleLowerCase("es");
    const plain = normalizeText(text);

    // Waiting for a new alias typed by the user.
    if (step === "alias") {
      echo(label);
      setDraft("");
      const alias = normalizeAlias(text.split(/\s+/)[0] ?? "");
      if (!alias) {
        queueAssistant("Ese alias no es válido. Escríbelo así: @juan.perez (3 a 30 letras, números, punto o guion bajo).");
        return;
      }
      const known = contacts.find((c) => c.belotag.toLowerCase() === alias);
      if (known) {
        selectContact(known, null);
        return;
      }
      askCountry(alias, null);
      return;
    }

    // One-line requests: "envía 50 soles a Sofía" or "envía 20 dólares a @juan.perez".
    if (step !== "review") {
      const intent = parseTransferIntent(text, contacts);
      if (!intent.contact && intent.unknownAlias && (intent.hasVerb || step === "contact")) {
        echo(label);
        setDraft("");
        askCountry(intent.unknownAlias, intent.amount !== null ? { amount: intent.amount, currency: intent.spokenCurrency } : null);
        return;
      }
      const wantsTransfer = intent.hasVerb || step === "contact" || step === "amount";
      if (intent.contact && wantsTransfer) {
        if (intent.amount !== null) {
          echo(label);
          const converted = intent.convertedFrom ? ` (convertí ${intent.convertedFrom} a soles)` : "";
          prepareReview(intent.contact, intent.amount, intent.mode, `Entendido: envío a ${intent.contact.name}${converted}. Revisa el total antes de confirmar.`);
          return;
        }
        if (step !== "amount" || intent.contact.id !== selectedContact?.id) {
          selectContact(intent.contact, label);
          return;
        }
      }
    }

    if (step === "amount") {
      submitAmount(text, label);
      return;
    }
    if (step === "contact") {
      echo(label);
      setDraft("");
      queueAssistant("No encontré ese contacto. Elige uno de la lista o toca «Enviar a otro alias».");
      return;
    }
    if (step === "country") {
      echo(label);
      setDraft("");
      const match = DESTINATION_COUNTRIES.find((c) => normalizeText(c.name).startsWith(plain.slice(0, 4)));
      if (match) chooseCountry(match.code);
      else queueAssistant("Elige el país de la lista para continuar.");
      return;
    }
    if (step === "review") {
      if (/\b(si|confirmar?|confirmo|enviar|envialo|dale|ok)\b/.test(plain)) {
        setDraft("");
        void confirmSend();
      } else if (/\b(no|cancelar?|cancela)\b/.test(plain)) {
        setDraft("");
        cancelSend(label === null ? null : "Cancelar envío");
      } else {
        echo(label);
        setDraft("");
        queueAssistant("Usa Confirmar envío o Cancelar para continuar.");
      }
      return;
    }
    if (/env[ií]|transfer|remesa|mand/.test(lower)) {
      startSend(label);
      return;
    }

    echo(label);
    setDraft("");
    queueAssistant(getAssistantReply(text, { balanceUsd, monthlySpentUsd, transactions }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    handleUserText(draft);
  };

  // ---- Photos & QR codes ----
  const handleQrText = (text: string) => {
    const payment = parseBeloQrPayload(text);
    if (!payment) {
      queueAssistant(`Leí el código QR, pero no es un cobro de SafeSend AI: «${text.slice(0, 80)}».`);
      return;
    }
    let contact = contacts.find((item) => item.belotag.toLowerCase() === payment.belotag.toLowerCase());
    if (!contact) {
      // Not a saved contact: infer the country from the QR currency, or ask for it.
      const country = DESTINATION_COUNTRIES.find((c) => c.currency === payment.currency);
      if (!country) {
        askCountry(payment.belotag, { amount: payment.amount, currency: payment.currency });
        return;
      }
      contact = makeAliasContact(payment.belotag, country.code);
    }
    const resolved = resolveAmountForContact(contact, payment.amount, payment.currency);
    prepareReview(
      contact,
      resolved.amount,
      resolved.mode,
      `Leí un cobro QR de ${contact.name} por ${payment.currency} ${formatNumber(payment.amount)}. Revisa el total antes de confirmar.`,
    );
  };

  const handlePhoto = async (dataUrl: string, qrText?: string) => {
    if (isReplying) return;
    addMessage("user", "", { imageUrl: dataUrl });
    let text = qrText ?? null;
    if (!text) {
      setIsReplying(true);
      text = await decodeQrFromImage(dataUrl).catch(() => null);
      setIsReplying(false);
    }
    if (text) handleQrText(text);
    else queueAssistant("Recibí tu foto, pero no encontré un código QR. Acércate más al código y vuelve a intentarlo.");
  };

  const handleCameraQr = (text: string, snapshot: string) => {
    setCameraOpen(false);
    void handlePhoto(snapshot, text);
  };

  const openCamera = () => {
    if (isReplying) return;
    if (isLiveCameraSupported()) setCameraOpen(true);
    else nativeCameraInputRef.current?.click();
  };

  const handleFileInput = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      queueAssistant("Solo puedo leer imágenes (fotos o capturas).");
      return;
    }
    const dataUrl = await readFileAsDataUrl(file).catch(() => null);
    if (dataUrl) void handlePhoto(dataUrl);
  };

  // ---- Voice notes ----
  const handleVoiceNote = (note: VoiceNote) => {
    addMessage("user", note.transcript, { audio: { url: note.audioUrl, durationSec: note.durationSec } });
    if (!note.transcriptionSupported) {
      queueAssistant("Recibí tu audio, pero este navegador no puede transcribirlo. Usa Chrome o Edge, o escríbeme.");
      return;
    }
    if (!note.transcript) {
      const byError: Record<string, string> = {
        network: "El dictado no pudo conectarse al servicio de voz (necesita internet y Google Chrome o Microsoft Edge). Mientras tanto, escríbeme.",
        "not-allowed": "El navegador bloqueó el dictado. Permite el micrófono para este sitio (ícono 🔒 en la barra de direcciones) y vuelve a intentar.",
        "service-not-allowed": "Este navegador no permite el dictado por voz. Usa Google Chrome o Microsoft Edge.",
        "audio-capture": "No detecté ningún micrófono. Revisa que esté conectado y seleccionado en el navegador.",
        "no-speech": "No escuché nada. Habla apenas empiece a grabar y un poco más cerca del micrófono.",
        "language-not-supported": "El dictado en español no está disponible en este navegador.",
      };
      const code = note.recognitionError;
      queueAssistant(
        (code && byError[code]) ??
          `No logré entender el audio${code ? ` (error: ${code})` : ""}. ¿Puedes repetirlo un poco más cerca del micrófono?`,
      );
      return;
    }
    handleUserText(note.transcript, { fromVoice: true });
  };
  const voice = useVoiceNote(handleVoiceNote, (message) => queueAssistant(message));

  const closeChat = () => {
    setCameraOpen(false);
    if (voice.recording) voice.cancel();
    setIsOpen(false);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(98px+env(safe-area-inset-bottom))] z-50 mx-auto flex w-full max-w-[480px] flex-col items-end px-4 sm:px-5">
      <input ref={galleryInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => { void handleFileInput(e); }} />
      <input ref={nativeCameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { void handleFileInput(e); }} />
      <AnimatePresence>
        {isOpen && (
          <motion.section
            id="guru-chat"
            role="dialog"
            aria-modal="false"
            aria-labelledby="guru-title"
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="glass-card pointer-events-auto relative mb-3 flex w-full origin-bottom-right flex-col overflow-hidden rounded-[32px]"
            style={{ height: "min(600px, calc(100dvh - 132px))" }}
          >
            {cameraOpen && (
              <CameraCapture
                onClose={() => setCameraOpen(false)}
                onPhoto={(dataUrl) => { setCameraOpen(false); void handlePhoto(dataUrl); }}
                onQr={handleCameraQr}
              />
            )}
            <header className="relative flex shrink-0 items-center gap-3 overflow-hidden border-b border-border bg-card/80 px-4 py-4">
              <ParticleField />
              <span className="liquid-button relative flex size-11 shrink-0 items-center justify-center rounded-2xl text-primary-foreground">
                <Sparkles className="size-5" />
                <span className="absolute -right-0.5 -top-0.5 size-3 rounded-full border-2 border-card bg-mint" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 id="guru-title" className="text-base font-extrabold">Guru chat</h2>
                <p className="text-xs text-muted-foreground">Tu ayuda para enviar dinero</p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="icon"
                onClick={closeChat}
                aria-label="Cerrar Guru chat"
                className="size-9 shrink-0 rounded-full"
              >
                <X className="size-4" />
              </Button>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto bg-background/35 px-4 py-4" aria-live="polite">
              {messages.map((message) => (
                <div key={message.id} className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}>
                  {message.imageUrl ? (
                    <img
                      src={message.imageUrl}
                      alt="Foto enviada a Guru"
                      className="max-h-48 max-w-[70%] rounded-2xl rounded-br-md border border-border object-cover shadow-soft"
                    />
                  ) : message.audio ? (
                    <div className="liquid-button max-w-[86%] space-y-1.5 rounded-2xl rounded-br-md px-3 py-2.5 text-primary-foreground">
                      {message.audio.url ? (
                        <audio
                          controls
                          preload="metadata"
                          src={message.audio.url}
                          onLoadedMetadata={fixWebmDuration}
                          className="h-9 w-56 max-w-full"
                          aria-label={`Audio de ${message.audio.durationSec} segundos`}
                        />
                      ) : (
                        <p className="flex items-center gap-1.5 text-xs font-semibold"><Mic className="size-3.5" /> Audio · {formatDuration(message.audio.durationSec)}</p>
                      )}
                      {message.text && <p className="text-[12px] leading-relaxed opacity-90">«{message.text}»</p>}
                    </div>
                  ) : (
                    <p
                      className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                        message.sender === "user"
                          ? "liquid-button rounded-br-md text-primary-foreground"
                          : "rounded-bl-md border border-border bg-card text-foreground shadow-soft"
                      }`}
                    >
                      {message.text}
                    </p>
                  )}
                </div>
              ))}

              {messages.length === 1 && !isReplying && (
                <div className="flex flex-wrap gap-2 pt-1" aria-label="Preguntas sugeridas">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => suggestion === "Enviar dinero" ? startSend() : handleUserText(suggestion)}
                      className="soft-key rounded-full px-3 py-2 text-left text-[11px] font-semibold text-primary"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}

              {step === "contact" && !isReplying && (
                <div className="glass-card rounded-[22px] p-2" aria-label="Elige un contacto">
                  <button
                    type="button"
                    onClick={startNewAlias}
                    className="mb-1 flex w-full items-center gap-3 rounded-xl border border-dashed border-primary/40 px-2 py-2.5 text-left transition-colors hover:bg-secondary"
                  >
                    <span className="liquid-button flex size-9 shrink-0 items-center justify-center rounded-full text-primary-foreground">
                      <UserPlus className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-semibold text-primary">Enviar a otro alias</span>
                      <span className="block text-[10px] text-muted-foreground">Alguien que no está en tus contactos</span>
                    </span>
                  </button>
                  {contacts.map((contact) => (
                    <button
                      key={contact.id}
                      type="button"
                      onClick={() => selectContact(contact)}
                      className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-secondary"
                    >
                      <span className="relative shrink-0">
                        <span className="soft-inset flex size-9 items-center justify-center rounded-full text-[11px] font-bold text-primary">
                          {contact.initials}
                        </span>
                        <span className="absolute -bottom-0.5 -right-0.5 rounded-full border-2 border-card bg-card">
                          <CountryFlag code={contact.countryCode} className="size-3.5" />
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-semibold">{contact.name}</span>
                        <span className="block truncate text-[10px] text-muted-foreground">{contact.countryName}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {step === "amount" && selectedContact && summary && !isReplying && (
                <div className="glass-card rounded-[22px] p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold">Monto para {selectedContact.name}</p>
                    <div className="soft-inset flex rounded-full p-0.5" role="group" aria-label="Moneda del envío en Guru chat">
                      {(["recipient", "pen"] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          aria-pressed={inputMode === mode}
                          onClick={() => { setInputMode(mode); setAmount(0); setDraft(""); }}
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${inputMode === mode ? "liquid-button text-primary-foreground" : "text-muted-foreground"}`}
                        >
                          {mode === "recipient" ? summary.destination.code : "PEN"}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    {QUICK_AMOUNTS.map((quickAmount) => (
                      <button
                        key={quickAmount}
                        type="button"
                        onClick={() => submitAmount(String(quickAmount))}
                        className="soft-key flex-1 rounded-xl px-2 py-2 text-xs font-bold text-foreground hover:text-primary"
                      >
                        {inputMode === "pen" ? "S/ " : summary.destination.symbol}{quickAmount}
                      </button>
                    ))}
                  </div>
                  <form
                    className="mt-2.5 flex gap-2"
                    onSubmit={(event) => {
                      event.preventDefault();
                      if (!customAmount.trim()) return;
                      submitAmount(customAmount);
                      setCustomAmount("");
                    }}
                  >
                    <input
                      value={customAmount}
                      onChange={(event) => setCustomAmount(event.target.value)}
                      inputMode="decimal"
                      placeholder={`Otro monto en ${inputMode === "pen" ? "PEN" : summary.destination.code}`}
                      aria-label="Escribe otro monto"
                      className="soft-inset h-9 min-w-0 flex-1 rounded-xl px-3 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/20"
                    />
                    <Button type="submit" disabled={!customAmount.trim()} className="liquid-button h-9 rounded-xl px-3 text-xs font-bold">
                      Usar
                    </Button>
                  </form>
                  <p className="mt-2.5 text-[10px] text-muted-foreground">Disponible: S/ {formatNumber(balancePen)} · Montos altos o inusuales piden verificación extra.</p>
                </div>
              )}

              {step === "country" && pendingAlias && !isReplying && (
                <div className="glass-card rounded-[22px] p-3.5" aria-label="País donde recibe">
                  <p className="text-xs font-semibold">¿Dónde recibe {pendingAlias}?</p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {DESTINATION_COUNTRIES.map((c) => (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => chooseCountry(c.code, c.name)}
                        className="soft-key inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold text-foreground"
                      >
                        <CountryFlag code={c.code} className="size-3.5" />
                        {c.name} · {c.currency}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === "review" && selectedContact && summary && (
                <div className="route-winner-glow relative overflow-hidden rounded-[24px] bg-card p-4">
                  <ParticleField />
                  <div className="flex items-center gap-2">
                    <CountryFlag code={selectedContact.countryCode} className="size-6" />
                    <div>
                      <p className="text-xs font-bold">{selectedContact.name}</p>
                      <p className="text-[10px] text-muted-foreground">{selectedContact.countryName}</p>
                    </div>
                  </div>
                  <div className="mt-4 text-center">
                    <p className="text-[10px] text-muted-foreground">Recibe</p>
                    <p className="mt-1 text-2xl font-extrabold tabular-nums">
                      {summary.destination.symbol}{formatNumber(summary.recipientAmount)} <span className="text-xs">{summary.destination.code}</span>
                    </p>
                  </div>
                  <Button type="button" variant="ghost" onClick={editAmount} disabled={isReplying} className="mt-2 h-9 w-full gap-2 text-xs text-primary">
                    <Pencil className="size-3.5" /> Editar monto
                  </Button>
                  <div className="relative mt-3 space-y-2">
                    <p className="text-[11px] font-semibold text-muted-foreground">¿En qué moneda está el monto?</p>
                    <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Moneda del monto">
                      {(["recipient", "pen"] as const).map((mode) => {
                        const label = mode === "pen" ? `S/ ${formatNumber(amount)} PEN` : `${summary.destination.symbol}${formatNumber(amount)} ${summary.destination.code}`;
                        const tooMuch = calculateGuruTransfer(amount, selectedContact, mode).totalToPayPen > balancePen;
                        return (
                          <button
                            key={mode}
                            type="button"
                            role="radio"
                            aria-checked={inputMode === mode}
                            disabled={isReplying || (tooMuch && inputMode !== mode)}
                            title={tooMuch ? "Supera tu saldo disponible" : undefined}
                            onClick={() => setInputMode(mode)}
                            className={`rounded-xl border px-2 py-2 text-xs font-bold tabular-nums transition-all disabled:opacity-40 ${
                              inputMode === mode ? "border-primary bg-accent/70 ring-2 ring-primary/30" : "border-border bg-card/70 text-muted-foreground hover:border-primary/40"
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="mt-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Comisión ({summary.destination.interestPercent})</span>
                      <span className="font-semibold tabular-nums">S/ {formatNumber(summary.interestPen)}</span>
                    </div>
                    <div className="soft-inset relative flex items-center justify-between rounded-xl px-3 py-2.5">
                      <span className="font-semibold">Total a pagar</span>
                      <span className="font-extrabold tabular-nums">S/ {formatNumber(summary.totalToPayPen)}</span>
                    </div>
                  </div>
                  {reviewRisk && reviewRisk.level !== "low" && (
                    <div className={`relative mt-3 rounded-xl border p-2.5 text-left ${reviewRisk.level === "high" ? "border-destructive/40 text-destructive" : "border-primary/30 text-primary"}`}>
                      <p className="flex items-center gap-1.5 text-[11px] font-bold">
                        <ShieldAlert className="size-3.5" /> Riesgo {RISK_LABEL[reviewRisk.level]} ({reviewRisk.score}/100)
                      </p>
                      <ul className="mt-1 list-disc pl-4 text-[10px] text-muted-foreground">
                        {reviewRisk.reasons.map((reason) => <li key={reason}>{reason}</li>)}
                      </ul>
                    </div>
                  )}
                  <Button type="button" onClick={() => { void confirmSend(); }} disabled={isReplying} className="liquid-button mt-3 h-10 w-full rounded-full text-xs font-bold">
                    <Check className="size-4" /> Confirmar envío
                  </Button>
                  <button type="button" onClick={() => cancelSend()} className="mt-2 w-full py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground">
                    Cancelar
                  </button>
                </div>
              )}

              {step === "success" && selectedContact && summary && (
                <div className="glass-card rounded-[24px] border-primary/20 bg-accent/45 p-4 text-center">
                  <CheckCircle2 className="mx-auto size-8 text-mint" />
                  <p className="mt-2 text-sm font-bold">Envío completado</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">Total pagado: S/ {formatNumber(paidResult?.pen ?? summary.totalToPayPen)}</p>
                  {paidResult && paidResult.savedPen > 0 && (
                    <p className="mt-0.5 text-[11px] font-semibold text-primary">Ahorraste S/ {formatNumber(paidResult.savedPen)} con la mejor tasa</p>
                  )}
                  <Button type="button" variant="secondary" onClick={() => startSend("Hacer otro envío")} className="mt-3 h-9 rounded-full text-xs">
                    Hacer otro envío
                  </Button>
                </div>
              )}

              {isReplying && (
                <div className="flex justify-start" aria-label="Guru está escribiendo">
                  <div className="glass-card flex items-center gap-1 rounded-2xl rounded-bl-md px-4 py-3">
                    {[0, 1, 2].map((dot) => (
                      <motion.span
                        key={dot}
                        className="size-1.5 rounded-full bg-muted-foreground"
                        animate={{ opacity: [0.35, 1, 0.35], y: [0, -2, 0] }}
                        transition={{ duration: 0.8, repeat: Infinity, delay: dot * 0.14 }}
                      />
                    ))}
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <footer className="shrink-0 border-t border-border bg-card/85 p-3">
              {voice.recording ? (
                <div className="flex items-center gap-2" aria-live="polite">
                  <Button type="button" variant="secondary" size="icon" onClick={voice.cancel} aria-label="Descartar audio" className="size-11 shrink-0 rounded-full">
                    <Trash2 className="size-4" />
                  </Button>
                  <div className="soft-inset flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full px-4 text-sm font-semibold">
                    <span className="size-2.5 animate-pulse rounded-full bg-destructive" />
                    Grabando {formatDuration(voice.elapsed)}
                  </div>
                  <Button type="button" size="icon" onClick={voice.stop} aria-label="Enviar audio" className="liquid-button size-11 shrink-0 rounded-full">
                    <Square className="size-4 fill-current" />
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
                  <Button type="button" variant="ghost" size="icon" onClick={openCamera} disabled={isReplying} aria-label="Tomar foto" className="size-9 shrink-0 rounded-full text-primary">
                    <Camera className="size-5" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon" onClick={() => galleryInputRef.current?.click()} disabled={isReplying} aria-label="Adjuntar foto" className="size-9 shrink-0 rounded-full text-primary">
                    <ImagePlus className="size-5" />
                  </Button>
                  <label htmlFor="guru-message" className="sr-only">
                    {step === "amount" ? "Monto a enviar" : "Escribe tu mensaje"}
                  </label>
                  <input
                    ref={inputRef}
                    id="guru-message"
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder={step === "amount" ? `Monto en ${inputMode === "pen" ? "PEN" : summary?.destination.code}` : step === "contact" ? "Nombre o alias" : "Escribe tu mensaje"}
                    autoComplete="off"
                    inputMode={step === "amount" ? "decimal" : "text"}
                    maxLength={240}
                    className="soft-inset h-11 min-w-0 flex-1 rounded-full px-4 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:ring-2 focus:ring-ring/20"
                  />
                  {draft.trim() ? (
                    <Button
                      type="submit"
                      size="icon"
                      disabled={isReplying}
                      aria-label={step === "amount" ? "Continuar con el monto" : "Enviar mensaje a Guru chat"}
                      className="liquid-button size-11 shrink-0 rounded-full"
                    >
                      <ArrowUp className="size-5" />
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="icon"
                      onClick={() => { void voice.start(); }}
                      disabled={isReplying}
                      aria-label="Grabar audio"
                      className="liquid-button size-11 shrink-0 rounded-full"
                    >
                      <Mic className="size-5" />
                    </Button>
                  )}
                </form>
              )}
              <p className="mt-2 text-center text-[10px] text-muted-foreground">
                Envíos simulados · Siempre revisas antes de confirmar
              </p>
            </footer>
          </motion.section>
        )}
      </AnimatePresence>

      {!isOpen && (
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="pointer-events-auto">
          <Button
            type="button"
            onClick={() => setIsOpen(true)}
            aria-label="Abrir Guru chat"
            data-tour="guru"
            aria-expanded={isOpen}
            aria-controls="guru-chat"
            className="liquid-button h-12 gap-2 rounded-full px-4 font-bold"
          >
            <Sparkles className="size-4" />
            <span className="text-sm font-bold">Guru chat</span>
            <span className="size-2 rounded-full bg-mint" aria-label="Disponible" />
          </Button>
        </motion.div>
      )}
    </div>
  );
}
