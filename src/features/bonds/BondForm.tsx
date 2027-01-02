import { useState } from "react";
import { MAX_DAY, clampDay } from "../calendar/calendar";
import type { Bond, Tone } from "../campaign/campaign.reducer";
import { TONES, sortSteps, stepAt, type Person } from "./bonds";

interface BondFormProps {
  from: Person;
  people: Person[];
  /** Persona già scelta, per dare un nome a un collegamento del diario. */
  to?: string;
  bond?: Bond;
  /** Aggiunge un cambiamento invece di correggere il legame. */
  isChange?: boolean;
  today: number;
  onSave: (bond: Bond) => void;
  onCancel: () => void;
}

const parseDay = (text: string) => (Number(text) > 0 ? clampDay(Number(text)) : undefined);

export function BondForm({ from, people, to, bond, isChange = false, today, onSave, onCancel }: BondFormProps) {
  const current = bond && stepAt(bond, today);
  const [other, setOther] = useState(bond?.to ?? to ?? "");
  const [label, setLabel] = useState(isChange ? "" : current?.label ?? "");
  const [tone, setTone] = useState<Tone>(current?.tone ?? "alleato");
  const [day, setDay] = useState(String((isChange ? today : current?.day) ?? ""));
  const [isMutual, setIsMutual] = useState(bond?.isMutual ?? true);
  const [secret, setSecret] = useState(!!bond?.secret);
  const otherName = people.find((p) => p.id === other)?.name ?? "l'altra persona";

  const submit = () => {
    const step = { label: label.trim(), tone, day: isChange ? parseDay(day) ?? today : parseDay(day) };
    const kept = (bond?.steps ?? []).filter((s) => (isChange ? s.day !== step.day : s !== current));
    onSave({ id: bond?.id ?? crypto.randomUUID(), from: from.id, to: other, isMutual, ...(secret && { secret }), steps: sortSteps([...kept, step]) });
  };

  return (
    <form className="sheetPanel bondForm" onSubmit={(e) => { e.preventDefault(); if (other) submit(); }}>
      <h4>{isChange ? `Il legame tra ${from.name} e ${otherName} è cambiato` : bond ? "Correggi il legame" : `Nuovo legame di ${from.name}`}</h4>
      <div className="formRow">
        {!bond && (
          <label>Con chi
            <select value={other} required onChange={(e) => setOther(e.target.value)}>
              <option value="" disabled>Scegli</option>
              {people.filter((p) => p.id !== from.id).map((p) => <option key={p.id} value={p.id}>{p.name} ({p.kind})</option>)}
            </select>
          </label>
        )}
        <label>{isChange ? "Adesso" : `${from.name}...`}
          <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Es: fratello di, deve dei soldi a" maxLength={60} autoFocus={!!bond || !!to} />
        </label>
        <label>Tipo
          <select value={tone} onChange={(e) => setTone(e.target.value as Tone)}>
            {(Object.keys(TONES) as Tone[]).map((t) => <option key={t} value={t}>{TONES[t].label}</option>)}
          </select>
        </label>
        <label>Dal giorno
          <input type="number" min={1} max={MAX_DAY} inputMode="numeric" value={day} placeholder="Da sempre" onChange={(e) => setDay(e.target.value)} />
        </label>
      </div>
      {!isChange && (
        <div className="checkRow">
          <label className="checkLabel"><input type="checkbox" checked={isMutual} onChange={(e) => setIsMutual(e.target.checked)} /> Vale per entrambi</label>
          <label className="checkLabel"><input type="checkbox" checked={secret} onChange={(e) => setSecret(e.target.checked)} /> Segreto: solo per il Master</label>
        </div>
      )}
      {!isMutual && !isChange && <p className="formHint">Se {otherName} la pensa diversamente, apri il suo nome e aggiungi un legame da quella parte.</p>}
      <div className="formActions">
        <button type="submit" className="primaryButton" disabled={!other}>{isChange ? "Segna il cambiamento" : "Salva il legame"}</button>
        <button type="button" className="btn" onClick={onCancel}>Annulla</button>
      </div>
    </form>
  );
}
