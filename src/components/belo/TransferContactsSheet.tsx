import { useState } from "react";
import { Check, ChevronLeft, Search, SearchX, Wallet, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CurrencyCode } from "@/lib/wallet-store";

export type CountryCode = "AR" | "MX" | "BR" | "ES" | "US" | "CO" | "PE" | "BTC";

export interface TransferContact {
  id: string;
  name: string;
  belotag: string;
  initials: string;
  countryCode: Exclude<CountryCode, "BTC" | "PE">;
  countryName: string;
}

export const TRANSFER_CONTACTS: TransferContact[] = [
  { id: "c-carlos", name: "Carlos Méndez", belotag: "@carlos", initials: "CM", countryCode: "AR", countryName: "Argentina" },
  { id: "c-sofia", name: "Sofía Herrera", belotag: "@sofia.safesend", initials: "SH", countryCode: "MX", countryName: "México" },
  { id: "c-mateo", name: "Mateo Silva", belotag: "@mateo.dev", initials: "MS", countryCode: "BR", countryName: "Brasil" },
  { id: "c-lucia", name: "Lucía Fernández", belotag: "@lucia.es", initials: "LF", countryCode: "ES", countryName: "España" },
  { id: "c-andres", name: "Andrés Castro", belotag: "@andres.us", initials: "AC", countryCode: "US", countryName: "Estados Unidos" },
];

export type DestinationCountry = TransferContact["countryCode"];

/** Countries a new (non-contact) alias can receive in, with their currency. */
export const DESTINATION_COUNTRIES: { code: DestinationCountry; name: string; currency: string }[] = [
  { code: "AR", name: "Argentina", currency: "ARS" },
  { code: "MX", name: "México", currency: "MXN" },
  { code: "BR", name: "Brasil", currency: "BRL" },
  { code: "ES", name: "España", currency: "EUR" },
  { code: "US", name: "Estados Unidos", currency: "USD" },
  { code: "CO", name: "Colombia", currency: "COP" },
];

const ALIAS_PATTERN = /^@?[a-z0-9][a-z0-9._]{2,29}$/i;

/** Normalizes "juan.perez" / "@Juan.Perez" → "@juan.perez"; null when it isn't a valid alias. */
export function normalizeAlias(value: string): string | null {
  const clean = value.trim().toLowerCase();
  if (!ALIAS_PATTERN.test(clean)) return null;
  return clean.startsWith("@") ? clean : `@${clean}`;
}

export function findContactByAlias(alias: string) {
  return TRANSFER_CONTACTS.find((c) => c.belotag.toLowerCase() === alias.toLowerCase()) ?? null;
}

/** Builds a one-off recipient for an alias that is not in the contact list. */
export function makeAliasContact(alias: string, countryCode: DestinationCountry): TransferContact {
  const existing = findContactByAlias(alias);
  if (existing) return existing;
  const country = DESTINATION_COUNTRIES.find((c) => c.code === countryCode) ?? DESTINATION_COUNTRIES[0]!;
  const letters = alias.replace("@", "").replace(/[^a-z]/gi, "");
  return {
    id: `alias-${alias}`,
    name: alias,
    belotag: alias,
    initials: (letters.slice(0, 2) || "??").toUpperCase(),
    countryCode: country.code,
    countryName: country.name,
  };
}

export const CURRENCY_FLAG_MAP: Record<CurrencyCode, { countryCode: CountryCode; label: string }> = {
  USD: { countryCode: "US", label: "USD · Estados Unidos" },
  EUR: { countryCode: "ES", label: "EUR · Europa" },
  BRL: { countryCode: "BR", label: "BRL · Brasil" },
  BTC: { countryCode: "BTC", label: "BTC · Bitcoin" },
};

export function CountryFlag({ code, className = "size-5" }: { code: CountryCode; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`${className} shrink-0 rounded-full`} aria-hidden="true">
      <defs>
        <clipPath id={`flag-clip-${code}`}><circle cx="12" cy="12" r="12" /></clipPath>
      </defs>
      <g clipPath={`url(#flag-clip-${code})`}>
        {code === "US" && (
          <>
            <rect width="24" height="24" fill="#B22234" />
            <rect y="3" width="24" height="2.2" fill="#FFFFFF" />
            <rect y="7.5" width="24" height="2.2" fill="#FFFFFF" />
            <rect y="12" width="24" height="2.2" fill="#FFFFFF" />
            <rect y="16.5" width="24" height="2.2" fill="#FFFFFF" />
            <rect y="21" width="24" height="2.2" fill="#FFFFFF" />
            <rect width="11.5" height="12.5" fill="#3C3B6E" />
          </>
        )}
        {code === "AR" && (
          <>
            <rect width="24" height="8" fill="#75AADB" />
            <rect y="8" width="24" height="8" fill="#FFFFFF" />
            <rect y="16" width="24" height="8" fill="#75AADB" />
            <circle cx="12" cy="12" r="2.2" fill="#F6B40E" />
          </>
        )}
        {code === "MX" && (
          <>
            <rect width="8" height="24" fill="#006847" />
            <rect x="8" width="8" height="24" fill="#FFFFFF" />
            <rect x="16" width="8" height="24" fill="#CE1126" />
            <circle cx="12" cy="12" r="2.2" fill="#7A4F2B" />
          </>
        )}
        {code === "BR" && (
          <>
            <rect width="24" height="24" fill="#009C3B" />
            <polygon points="12,3 21.5,12 12,21 2.5,12" fill="#FFDF00" />
            <circle cx="12" cy="12" r="4.2" fill="#002776" />
          </>
        )}
        {code === "ES" && (
          <>
            <rect width="24" height="6" fill="#AA151B" />
            <rect y="6" width="24" height="12" fill="#F1BF00" />
            <rect y="18" width="24" height="6" fill="#AA151B" />
          </>
        )}
        {code === "CO" && (
          <>
            <rect width="24" height="12" fill="#FCD116" />
            <rect y="12" width="24" height="6" fill="#003893" />
            <rect y="18" width="24" height="6" fill="#CE1126" />
          </>
        )}
        {code === "PE" && (
          <>
            <rect width="8" height="24" fill="#D91023" />
            <rect x="8" width="8" height="24" fill="#FFFFFF" />
            <rect x="16" width="8" height="24" fill="#D91023" />
          </>
        )}
        {code === "BTC" && (
          <>
            <rect width="24" height="24" fill="#F7931A" />
            <text x="12" y="16" textAnchor="middle" fill="#FFFFFF" fontSize="13" fontWeight="700">₿</text>
          </>
        )}
      </g>
    </svg>
  );
}

export function TransferSourceSheet({
  balanceUsd,
  currency,
  onSelectCurrency,
  onClose,
}: {
  balanceUsd: number;
  currency: CurrencyCode;
  onSelectCurrency: (c: CurrencyCode) => void;
  onClose: () => void;
}) {
  const currencies: CurrencyCode[] = ["USD", "EUR", "BRL", "BTC"];
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-foreground/25 backdrop-blur-xs">
      <div className="glass-card w-full max-w-[480px] rounded-t-[32px] px-5 pt-5 pb-7 text-card-foreground animate-fade-slide">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Moneda del envío</h2>
          <Button variant="secondary" size="icon" onClick={onClose} aria-label="Cerrar selector de moneda" className="size-9 rounded-full">
            <X className="size-4" />
          </Button>
        </div>

        <div className="soft-inset mt-4 flex items-center justify-between rounded-2xl p-3.5">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-full bg-card text-primary shadow-xs">
              <Wallet className="size-5" />
            </span>
            <div>
              <p className="text-sm font-semibold">Saldo disponible</p>
              <p className="text-xs text-muted-foreground">${balanceUsd.toLocaleString("en-US", { minimumFractionDigits: 2 })} USD</p>
            </div>
          </div>
          <span className="rounded-full bg-mint/10 px-2.5 py-1 text-xs font-semibold text-mint">Sin comisión</span>
        </div>

        <div className="mt-4 space-y-2">
          {currencies.map((code) => {
            const active = code === currency;
            const meta = CURRENCY_FLAG_MAP[code];
            return (
              <button
                key={code}
                type="button"
                onClick={() => { onSelectCurrency(code); onClose(); }}
                className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition-colors ${
                  active ? "soft-inset border-primary/25 bg-accent/60" : "soft-key hover:-translate-y-0.5"
                }`}
              >
                <span className="flex items-center gap-3">
                  <CountryFlag code={meta.countryCode} className="size-6" />
                  <span className="text-sm font-semibold text-foreground">{meta.label}</span>
                </span>
                {active && <Check className="size-4 text-primary" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

type SaveContact = (name: string, alias: string, country: DestinationCountry) => { ok: boolean; error?: string; contact?: TransferContact };

export function TransferContactsSheet({
  onBack,
  onSelectContact,
  contacts = TRANSFER_CONTACTS,
  onSaveContact,
}: {
  onBack: () => void;
  onSelectContact: (contact: TransferContact) => void;
  contacts?: TransferContact[];
  onSaveContact?: SaveContact;
}) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();
  const filtered = contacts.filter(
    (c) =>
      !normalized ||
      c.name.toLowerCase().includes(normalized) ||
      c.belotag.toLowerCase().includes(normalized) ||
      c.countryName.toLowerCase().includes(normalized),
  );

  return (
    <div className="flex min-h-screen w-full flex-col bg-transparent px-5 pt-6 pb-8 text-foreground sm:px-7 animate-fade-slide">
      <header className="flex items-center gap-3">
        <Button variant="secondary" size="icon" onClick={onBack} aria-label="Volver a la billetera" className="size-10 shrink-0 rounded-full">
          <ChevronLeft className="size-5" />
        </Button>
        <h1 className="text-xl font-bold">Enviar dinero</h1>
      </header>

      <div className="soft-inset mt-5 flex h-12 items-center gap-2.5 rounded-full px-4 focus-within:ring-2 focus-within:ring-primary/20">
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Nombre, país o alias"
          aria-label="Buscar contacto por nombre, país o belotag"
          className="w-full bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} aria-label="Limpiar búsqueda" className="text-muted-foreground hover:text-foreground">
            <X className="size-4" />
          </button>
        )}
      </div>

      <div className="mt-6 flex-1">
        <p className="text-xs font-semibold text-muted-foreground">Contactos agregados</p>
        {filtered.length === 0 ? (
          <div className="mt-14 flex flex-col items-center text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
              <SearchX className="size-5" />
            </span>
            <p className="mt-3 text-sm font-medium text-muted-foreground">No encontramos resultados</p>
          </div>
        ) : (
          <ul className="mt-3 space-y-3">
            {filtered.map((contact) => (
              <li key={contact.id}>
                <button
                  type="button"
                  onClick={() => onSelectContact(contact)}
                  className="glass-card interactive-card flex w-full items-center justify-between gap-3 rounded-[22px] px-3 py-3.5 text-left"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="relative shrink-0">
                      <span className="soft-inset flex size-11 items-center justify-center rounded-full text-xs font-bold text-primary">
                        {contact.initials}
                      </span>
                      <span className="absolute -right-0.5 -bottom-0.5 rounded-full border-2 border-card bg-card">
                        <CountryFlag code={contact.countryCode} className="size-4" />
                      </span>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">{contact.name}</p>
                      <p className="truncate text-xs text-muted-foreground">{contact.belotag}</p>
                    </div>
                  </div>
                  <span className="soft-inset inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-foreground">
                    <CountryFlag code={contact.countryCode} className="size-3.5" />
                    {contact.countryName}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <NewAliasPanel
          initialAlias={normalizeAlias(query) && !contacts.some((c) => c.belotag === normalizeAlias(query)) ? query : ""}
          contacts={contacts}
          onSelectContact={onSelectContact}
          onSaveContact={onSaveContact}
        />
      </div>
    </div>
  );
}

// Send to anyone by alias, even if they're not in the contact list (optionally saving them).
function NewAliasPanel({
  initialAlias,
  contacts,
  onSelectContact,
  onSaveContact,
}: {
  initialAlias: string;
  contacts: TransferContact[];
  onSelectContact: (contact: TransferContact) => void;
  onSaveContact?: SaveContact | undefined;
}) {
  const [alias, setAlias] = useState("");
  const [country, setCountry] = useState<DestinationCountry | null>(null);
  const [save, setSave] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const value = alias || initialAlias;

  const submit = () => {
    const normalized = normalizeAlias(value);
    if (!normalized) {
      setError("Escribe un alias válido, por ejemplo @juan.perez (3 a 30 letras, números, punto o guion bajo).");
      return;
    }
    const existing = contacts.find((c) => c.belotag.toLowerCase() === normalized);
    if (existing) {
      onSelectContact(existing);
      return;
    }
    if (!country) {
      setError("Elige el país donde recibe, así sabemos su moneda.");
      return;
    }
    if (save && onSaveContact) {
      const result = onSaveContact(name, normalized, country);
      if (!result.ok || !result.contact) {
        setError(result.error ?? "No pudimos guardar el contacto.");
        return;
      }
      onSelectContact(result.contact);
      return;
    }
    onSelectContact(makeAliasContact(normalized, country));
  };

  return (
    <section className="glass-card mt-6 space-y-3 rounded-[22px] p-4" aria-label="Enviar a un alias nuevo">
      <div>
        <p className="text-sm font-bold">¿No está en tus contactos?</p>
        <p className="mt-0.5 text-xs text-muted-foreground">Envía a cualquier alias. Como es la primera vez, el detector de riesgo lo revisa con más cuidado.</p>
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => { setAlias(e.target.value); setError(null); }}
        placeholder="@alias de la persona"
        aria-label="Alias de la persona"
        autoComplete="off"
        className="soft-inset h-11 w-full rounded-full px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
      />
      <div className="flex flex-wrap gap-2" role="group" aria-label="País donde recibe">
        {DESTINATION_COUNTRIES.map((c) => (
          <button
            key={c.code}
            type="button"
            aria-pressed={country === c.code}
            onClick={() => { setCountry(c.code); setError(null); }}
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold ${
              country === c.code ? "liquid-button text-primary-foreground" : "soft-key text-foreground"
            }`}
          >
            <CountryFlag code={c.code} className="size-3.5" />
            {c.name}
          </button>
        ))}
      </div>
      {onSaveContact && (
        <label className="flex items-center gap-2 text-xs font-semibold text-foreground">
          <input type="checkbox" checked={save} onChange={(e) => { setSave(e.target.checked); setError(null); }} className="size-4 accent-[var(--primary)]" />
          Guardar en mis contactos
        </label>
      )}
      {save && (
        <input
          type="text"
          value={name}
          onChange={(e) => { setName(e.target.value); setError(null); }}
          placeholder="Nombre del contacto (ej. Juan Pérez)"
          aria-label="Nombre del contacto"
          maxLength={40}
          className="soft-inset h-11 w-full rounded-full px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
      )}
      {error && <p role="alert" className="text-xs font-medium text-destructive">{error}</p>}
      <Button type="button" onClick={submit} className="liquid-button h-11 w-full rounded-full font-bold">
        Continuar
      </Button>
    </section>
  );
}