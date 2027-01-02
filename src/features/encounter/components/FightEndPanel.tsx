import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Coins, Flag, X } from "lucide-react";
import { formatXp } from "../../../shared/lib/encounterUtils";
import { useSrd } from "../../../shared/srd/useSrd";
import { useRoster } from "../../roster/hooks/useRoster";
import { applyResult, type SheetResult } from "../fightResults";
import { useEncounterLibrary } from "../hooks/useEncounterLibrary";
import type { EncounterEntity } from "../types";

interface FightEndPanelProps {
  entities: EncounterEntity[];
  results: SheetResult[];
  onFinish: () => void;
  onClose: () => void;
}

/** Fine dell'incontro: niente cambia sulle schede senza la conferma del Master. */
export function FightEndPanel({ entities, results, onFinish, onClose }: FightEndPanelProps) {
  const { updateEntity } = useRoster();
  const { data: monsters } = useSrd("monsters");
  const { homebrew } = useEncounterLibrary();
  const [skipped, setSkipped] = useState<string[]>([]);
  const [typedXp, setTypedXp] = useState<string | null>(null);

  // PE dei mostri a 0 punti ferita, divisi in parti uguali tra i personaggi
  const defeatedXp = useMemo(() => entities.reduce((sum, { hpCurrent, source }) => {
    if (hpCurrent > 0 || !source || "rosterId" in source) return sum;
    const xp = "srdId" in source ? monsters?.find((m) => m.id === source.srdId)?.xp : homebrew.find((m) => m.id === source.homebrewId)?.xp;
    return sum + (xp ?? 0);
  }, 0), [entities, monsters, homebrew]);

  const heroes = results.filter((r) => r.person.type === "pc").length;
  const total = typedXp === null ? defeatedXp : Math.max(0, Math.trunc(Number(typedXp)) || 0);
  const each = heroes ? Math.floor(total / heroes) : 0;

  const finish = () => {
    for (const r of results) {
      const next = applyResult(r, { hp: !skipped.includes(r.person.id), xp: each });
      if (next !== r.person) updateEntity(next);
    }
    onFinish();
  };

  return (
    <section className="sheetPanel" aria-label="Fine dell'incontro">
      <header>
        <h3><Flag size={18} /> Fine dell'incontro</h3>
        <button type="button" className="btn" onClick={onClose} aria-label="Chiudi e continua a combattere"><X size={16} /></button>
      </header>
      <p className="muted">Riporta sulle schede i punti ferita e l'indebolimento di chi ha la spunta.</p>
      <ul className="restList">
        {results.map(({ fighter, person }) => (
          <li key={person.id}>
            <label className="checkLabel">
              <input
                type="checkbox" checked={!skipped.includes(person.id)}
                onChange={(e) => setSkipped(e.target.checked ? skipped.filter((id) => id !== person.id) : [...skipped, person.id])}
              />
              <span><strong>{person.name}</strong> <small>PF {person.hpCurrent ?? person.hpMax} → {fighter.hpCurrent}</small></span>
            </label>
          </li>
        ))}
      </ul>
      {heroes > 0 && (
        <label className="diceField">PE da dividere tra {heroes === 1 ? "1 personaggio" : `${heroes} personaggi`}
          <input type="number" min={0} inputMode="numeric" value={typedXp ?? defeatedXp} onChange={(e) => setTypedXp(e.target.value)} />
        </label>
      )}
      {each > 0 && <p className="muted">{formatXp(each)} PE a testa. Per non darli scrivi 0.</p>}
      <div className="formActions">
        <button type="button" className="primaryButton" onClick={finish}><Flag size={18} /> Aggiorna le schede e termina</button>
        <button type="button" className="btn" onClick={onFinish}>Termina senza aggiornare</button>
        <Link className="btn iconify" to="/loot"><Coins size={16} /> Segna il bottino</Link>
      </div>
    </section>
  );
}
