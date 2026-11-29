import { useState, type FormEvent, type ReactNode } from "react";
import { Delete, LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function PasswordForm({ verify, onSuccess, submitLabel = "Entrar", hint }: {
  verify: (password: string) => Promise<{ ok: boolean; message?: string }>;
  onSuccess: () => void;
  submitLabel?: string;
  /** Short note shown under the field (used on the entry screen for the demo password). */
  hint?: ReactNode;
}) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [keypadOpen, setKeypadOpen] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !password) return;
    setBusy(true);
    setError("");
    try {
      const result = await verify(password);
      setPassword("");
      if (result.ok) onSuccess();
      else setError(result.message ?? "Clave incorrecta. Inténtalo de nuevo.");
    } catch {
      setPassword("");
      setError("No pudimos verificar la clave. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="w-full space-y-4">
      <div className="space-y-2">
        <label htmlFor="wallet-password" className="text-sm font-semibold">Tu clave</label>
        <Input id="wallet-password" type="password" inputMode="none" autoComplete="off"
          value={password} disabled={busy} maxLength={128}
          onFocus={() => setKeypadOpen(true)} onClick={() => setKeypadOpen(true)}
          onChange={(event) => { setPassword(event.target.value); setError(""); }}
          aria-invalid={Boolean(error)} aria-describedby={error ? "password-error" : undefined}
          className="soft-inset h-13 rounded-2xl text-center text-2xl tracking-[0.3em] focus-visible:ring-primary/30" />
        {hint && <p className="text-center text-xs text-muted-foreground">{hint}</p>}
        {error &&<p id="password-error" role="alert" className="text-sm text-destructive">{error}</p>}
      </div>
      {keypadOpen && (
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Teclado de la clave">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "delete"].map((key) => (
            key === "" ? <span key="spacer" aria-hidden="true" className="h-11" /> :
            <Button key={key} type="button" variant="secondary" disabled={busy}
              aria-label={key === "delete" ? "Borrar último número" : `Dígito ${key}`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => {
                setError("");
                setPassword((current) => key === "delete" ? current.slice(0, -1) : `${current}${key}`.slice(0, 128));
              }} className="soft-key h-12 rounded-2xl text-xl font-bold">
              {key === "delete" ? <Delete className="size-5" /> : key}
            </Button>
          ))}
        </div>
      )}
      <Button type="submit" disabled={busy || !password} className="liquid-button h-12 w-full rounded-full font-bold">
        <LockKeyhole className="size-4" /> {busy ? "Verificando…" : submitLabel}
      </Button>
    </form>
  );
}