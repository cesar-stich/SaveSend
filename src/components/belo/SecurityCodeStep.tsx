import { useCallback, useEffect, useState, type FormEvent } from "react";
import { MessageSquareText, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requestSecurityCode, verifySecurityCode } from "@/lib/gate.functions";

// High-risk operations: the SERVER generates, stores (hashed) and checks a 6-digit
// code (60 s, 3 attempts, then a 5-minute lock). The SMS itself is simulated on screen.
export function SecurityCodeStep({ onVerified, onBlocked }: { onVerified: () => void; onBlocked: (message: string) => void }) {
  const [code, setCode] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [value, setValue] = useState("");
  const [attemptsLeft, setAttemptsLeft] = useState(3);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const sendCode = useCallback(async () => {
    setBusy(true);
    setValue("");
    setError("");
    try {
      const res = await requestSecurityCode();
      if (!res.ok) {
        onBlocked(res.message ?? "No pudimos enviar el código.");
        return;
      }
      setCode(res.code);
      setAttemptsLeft(res.attemptsLeft);
      setExpiresAt(Date.now() + res.expiresInSec * 1000);
      setNow(Date.now());
    } catch {
      setError("No pudimos enviar el código. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }, [onBlocked]);

  useEffect(() => {
    void sendCode();
    // Only on mount: one code per verification step.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const secondsLeft = code ? Math.max(0, Math.ceil((expiresAt - now) / 1000)) : 0;
  const expired = code !== null && secondsLeft === 0;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || value.length !== 6) return;
    setBusy(true);
    try {
      const res = await verifySecurityCode({ data: { code: value } });
      setValue("");
      if (res.ok) {
        onVerified();
        return;
      }
      if (res.blocked) {
        onBlocked(res.message ?? "Operación bloqueada por seguridad.");
        return;
      }
      setAttemptsLeft((left) => Math.max(0, left - 1));
      setError(res.message ?? "Código incorrecto.");
    } catch {
      setError("No pudimos verificar el código. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  };
  const resend = () => { void sendCode(); };

  return (
    <form onSubmit={(event) => { void submit(event); }} className="w-full space-y-4">
      <div className="soft-inset flex items-start gap-3 rounded-2xl p-3.5" role="status" aria-label="SMS simulado">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-card text-primary">
          <MessageSquareText className="size-4" />
        </span>
        <div className="min-w-0 text-left">
          <p className="text-[11px] font-semibold text-muted-foreground">SMS · SafeSend AI · ahora</p>
          <p className="text-sm">
            {code ? (
              <>Tu código de seguridad es <span className="font-extrabold tracking-[0.2em] text-primary">{code}</span>. No lo compartas.</>
            ) : (
              "Enviando código…"
            )}
          </p>
        </div>
      </div>
      <div className="space-y-2">
        <label htmlFor="security-code" className="text-sm font-semibold">Código de seguridad</label>
        <Input
          id="security-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={value}
          onChange={(event) => { setValue(event.target.value.replace(/\D/g, "")); setError(""); }}
          aria-invalid={Boolean(error)}
          className="soft-inset h-13 rounded-2xl text-center text-2xl tracking-[0.4em]"
        />
        <p className="text-xs text-muted-foreground">
          {expired ? "El código venció." : `Vence en ${secondsLeft} s`} · {attemptsLeft} {attemptsLeft === 1 ? "intento" : "intentos"}
        </p>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
      {expired ? (
        <Button type="button" onClick={resend} disabled={busy} variant="secondary" className="h-12 w-full rounded-full font-bold">
          Reenviar código
        </Button>
      ) : (
        <Button type="submit" disabled={busy || !code || value.length !== 6} className="liquid-button h-12 w-full rounded-full font-bold">
          <ShieldCheck className="size-4" /> Verificar código
        </Button>
      )}
    </form>
  );
}
