import { useState } from "react";
import { Award, X } from "lucide-react";
import { formatXp } from "../../../shared/lib/encounterUtils";
import { patchSheet, xpOf } from "../rules";
import type { RosterEntity } from "../types";

interface XpPanelProps {
  people: RosterEntity[];
  onAward: (updated: RosterEntity[], summary: string) => void;
  onClose: () => void;
}

/** Punti esperienza divisi in parti uguali tra chi ha partecipato. */
export function XpPanel({ people, onAward, onClose }: XpPanelProps) {
  const [total, setTotal] = useState("");
  const [excluded, setExcluded] = useState<string[]>([]);
  const present = people.filter((e) => !excluded.includes(e.id));
  const amount = Math.max(0, Math.trunc(Number(total)) || 0);
  const each = present.length ? Math.floor(amount / present.length) : 0;

  return (
    <section className="sheetPanel" aria-label="Assegna punti esperienza">
      <header>
        <h3><Award size={18} /> Assegna punti esperienza</h3>
        <button type="button" className="btn" onClick={onClose} aria-label="Chiudi"><X size={16} /></button>
      </header>
      <label className="diceField">PE totali da dividere
        <input type="number" min={0} inputMode="numeric" value={total} onChange={(e) => setTotal(e.target.value)} />
      </label>
      <div className="checkRow">
        {people.map((e) => (
          <label key={e.id} className="checkLabel">
            <input
              type="checkbox"
              checked={!excluded.includes(e.id)}
              onChange={(ev) => setExcluded(ev.target.checked ? excluded.filter((id) => id !== e.id) : [...excluded, e.id])}
            />
            {e.name}
          </label>
        ))}
      </div>
      <button
        type="button" className="primaryButton" disabled={each === 0}
        onClick={() => onAward(present.map((e) => patchSheet(e, { xp: xpOf(e) + each })), `${formatXp(each)} PE a testa`)}
      >
        <Award size={18} /> {each ? `Dai ${formatXp(each)} PE a testa` : "Assegna"}
      </button>
    </section>
  );
}
