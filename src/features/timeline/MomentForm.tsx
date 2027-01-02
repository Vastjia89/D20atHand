import { useState } from "react";
import type { Person } from "../bonds/bonds";
import { AGO_UNITS, MAX_DAY, clampDay, type AgoUnit } from "../calendar/calendar";
import type { Moment } from "./timeline";

/** Quello che si può scrivere o correggere di un fatto. */
export type MomentDraft = { when: "giorno" | "prima"; day: number; n: number; unit: AgoUnit; text: string; who: string[]; secret: boolean };

interface MomentFormProps {
  moment?: Moment;
  people: Person[];
  /** Persona già scelta, quando si guarda la sua storia. */
  who: string[];
  today: number;
  onSave: (draft: MomentDraft) => void;
  onCancel: () => void;
}

export function MomentForm({ moment, people, who, today, onSave, onCancel }: MomentFormProps) {
  const past = moment?.source === "passato" ? moment.event : undefined;
  // Gli avvenimenti delle sessioni si riscrivono nella sessione: qui si scelgono giorno e persone
  const isSession = moment?.source === "sessione";
  const [when, setWhen] = useState<MomentDraft["when"]>(past ? "prima" : "giorno");
  const [day, setDay] = useState(String(past ? today : moment?.day ?? today));
  const [n, setN] = useState(String(past?.n ?? 1));
  const [unit, setUnit] = useState<AgoUnit>(past?.unit ?? "anni");
  const [text, setText] = useState(moment?.text ?? "");
  const [chosen, setChosen] = useState(moment?.who ?? who);
  const [secret, setSecret] = useState(!!moment?.secret);

  return (
    <form className="sheetPanel bondForm" onSubmit={(e) => {
      e.preventDefault();
      if (text.trim()) onSave({ when, day: clampDay(Number(day)), n: clampDay(Number(n)), unit, text: text.trim(), who: chosen, secret });
    }}>
      <h4>{moment ? "Modifica" : "Nuovo evento"}</h4>
      {isSession ? <p>{text}</p> : <label className="diceField">Che cosa è successo<textarea rows={2} value={text} maxLength={500} autoFocus onChange={(e) => setText(e.target.value)} placeholder="Es: Aldo perde la bottega ai dadi" /></label>}
      <div className="formRow">
        {!isSession && (
          <label>Quando
            <select value={when} onChange={(e) => setWhen(e.target.value as MomentDraft["when"])}>
              <option value="giorno">Durante la campagna</option>
              <option value="prima">Prima della campagna</option>
            </select>
          </label>
        )}
        {when === "giorno" ? <label>Giorno<input type="number" min={1} max={MAX_DAY} inputMode="numeric" value={day} onChange={(e) => setDay(e.target.value)} /></label> : (
          <>
            <label>Quanto prima<input type="number" min={1} max={MAX_DAY} inputMode="numeric" value={n} onChange={(e) => setN(e.target.value)} /></label>
            <label>Unità<select value={unit} onChange={(e) => setUnit(e.target.value as AgoUnit)}>{Object.keys(AGO_UNITS).map((u) => <option key={u}>{u}</option>)}</select></label>
          </>
        )}
      </div>
      {people.length > 0 && (
        <fieldset className="momentWho">
          <legend>Chi c'era</legend>
          <div className="diaryKinds">
            {people.map((p) => <button key={p.id} type="button" aria-pressed={chosen.includes(p.id)} onClick={() => setChosen((list) => (list.includes(p.id) ? list.filter((x) => x !== p.id) : [...list, p.id]))}>{p.name}</button>)}
          </div>
        </fieldset>
      )}
      {!isSession && <label className="checkLabel"><input type="checkbox" checked={secret} onChange={(e) => setSecret(e.target.checked)} /> Segreto: solo per il Master</label>}
      <div className="formActions">
        <button type="submit" className="primaryButton" disabled={!text.trim()}>Salva</button>
        <button type="button" className="btn" onClick={onCancel}>Annulla</button>
      </div>
    </form>
  );
}
