import { useState, type FormEvent } from "react";
import { ArrowLeft, Trash2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/lib/wallet-store";
import { CountryFlag, DESTINATION_COUNTRIES, TRANSFER_CONTACTS, type DestinationCountry } from "./TransferContactsSheet";

// "Mis contactos": list of saved recipients + form to add new ones by alias.
export function ContactsScreen({ onBack }: { onBack: () => void }) {
  const { contacts, addContact, removeContact } = useWallet();
  const [name, setName] = useState("");
  const [alias, setAlias] = useState("");
  const [country, setCountry] = useState<DestinationCountry | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const defaultIds = new Set(TRANSFER_CONTACTS.map((c) => c.id));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaved(null);
    if (!country) {
      setError("Elige el país donde recibe, así sabemos su moneda.");
      return;
    }
    const result = addContact(name, alias, country);
    if (!result.ok) {
      setError(result.error ?? "No pudimos guardar el contacto.");
      return;
    }
    setSaved(`${result.contact?.name} se agregó a tus contactos.`);
    setName("");
    setAlias("");
    setCountry(null);
    setError(null);
  };

  return (
    <div className="space-y-5 px-5 pt-6 pb-32 animate-fade-slide">
      <header className="flex items-center gap-3">
        <button type="button" onClick={onBack} aria-label="Volver a Perfil" className="soft-key flex size-10 items-center justify-center rounded-full text-foreground">
          <ArrowLeft className="size-5" strokeWidth={1.5} />
        </button>
        <div>
          <h1 className="text-xl font-extrabold">Mis contactos</h1>
          <p className="text-xs text-muted-foreground">{contacts.length} personas a las que puedes enviar</p>
        </div>
      </header>

      <form onSubmit={submit} className="glass-card space-y-3 rounded-[24px] p-4" aria-label="Agregar contacto">
        <p className="flex items-center gap-2 text-sm font-bold"><UserPlus className="size-4 text-primary" /> Agregar contacto</p>
        <input
          type="text"
          value={name}
          onChange={(e) => { setName(e.target.value); setError(null); }}
          placeholder="Nombre (ej. Juan Pérez)"
          aria-label="Nombre del contacto"
          maxLength={40}
          className="soft-inset h-11 w-full rounded-full px-4 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20"
        />
        <input
          type="text"
          value={alias}
          onChange={(e) => { setAlias(e.target.value); setError(null); }}
          placeholder="Alias (ej. @juan.perez)"
          aria-label="Alias del contacto"
          autoComplete="off"
          maxLength={31}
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
        {error && <p role="alert" className="text-xs font-medium text-destructive">{error}</p>}
        {saved && <p role="status" className="text-xs font-semibold text-primary">✓ {saved}</p>}
        <Button type="submit" className="liquid-button h-11 w-full rounded-full font-bold">Guardar contacto</Button>
      </form>

      <section aria-label="Lista de contactos">
        <p className="mb-3 text-xs font-semibold text-muted-foreground">Tus contactos</p>
        <ul className="space-y-2.5">
          {contacts.map((contact) => {
            const removable = !defaultIds.has(contact.id);
            return (
              <li key={contact.id} className="glass-card flex items-center justify-between gap-3 rounded-[20px] px-3 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="relative shrink-0">
                    <span className="soft-inset flex size-10 items-center justify-center rounded-full text-xs font-bold text-primary">{contact.initials}</span>
                    <span className="absolute -right-0.5 -bottom-0.5 rounded-full border-2 border-card bg-card">
                      <CountryFlag code={contact.countryCode} className="size-3.5" />
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{contact.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{contact.belotag} · {contact.countryName}</p>
                  </div>
                </div>
                {removable ? (
                  confirmDelete === contact.id ? (
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button type="button" onClick={() => setConfirmDelete(null)} className="rounded-full px-2.5 py-1 text-xs font-semibold text-muted-foreground">No</button>
                      <button type="button" onClick={() => { removeContact(contact.id); setConfirmDelete(null); }} className="rounded-full bg-destructive px-2.5 py-1 text-xs font-semibold text-white">Eliminar</button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setConfirmDelete(contact.id)} aria-label={`Eliminar a ${contact.name}`} className="shrink-0 rounded-full p-2 text-muted-foreground hover:text-destructive">
                      <Trash2 className="size-4" />
                    </button>
                  )
                ) : (
                  <span className="shrink-0 text-[10px] font-semibold text-muted-foreground">Frecuente</span>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
