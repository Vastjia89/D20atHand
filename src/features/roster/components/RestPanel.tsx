import { useState } from "react";
import { Moon, X } from "lucide-react";
import { abilityModifier } from "../../../shared/lib/encounterUtils";
import { useSrd } from "../../../shared/srd/useSrd";
import { abilityScore } from "../magic";
import { canLongRest, entriesOf, formatBonus, hitDicePools, longRest, rollDice, shortRest } from "../rules";
import type { RestKind, RosterEntity } from "../types";

interface RestPanelProps {
  people: RosterEntity[];
  kind: RestKind;
  onRest: (rested: RosterEntity[], summary: string) => void;
  onClose: () => void;
}

/** Riposo di uno o più personaggi: si sceglie chi riposa e quanti Dadi Vita spende. */
export function RestPanel({ people, kind, onRest, onClose }: RestPanelProps) {
  const { data: classes } = useSrd("classes");
  const [excluded, setExcluded] = useState<string[]>([]);
  const [dice, setDice] = useState<Record<string, number>>({});
  const [hasEaten, setHasEaten] = useState(true);
  const isLong = kind === "lungo";
  const canRest = (e: RosterEntity) => !isLong || canLongRest(e);
  const resting = people.filter((e) => !excluded.includes(e.id) && canRest(e));

  const rest = () => {
    const lines: string[] = [];
    const rested = resting.map((e) => {
      const entries = entriesOf(e, classes);
      const before = e.hpCurrent ?? e.hpMax;
      let next: RosterEntity;
      if (isLong) next = longRest(e, hasEaten, entries);
      else {
        // Ogni dado: Dado Vita + modificatore di Costituzione
        const con = abilityModifier(abilityScore(e, "con"));
        const spent: Record<number, number> = {};
        let healed = 0;
        for (const { die } of hitDicePools(e, entries)) {
          spent[die] = dice[`${e.id}/${die}`] ?? 0;
          for (let i = 0; i < spent[die]; i++) healed += Math.max(0, rollDice(`1d${die}`) + con);
        }
        next = shortRest(e, entries, spent, healed);
      }
      lines.push(`${e.name} ${formatBonus((next.hpCurrent ?? 0) - before)} PF`);
      return next;
    });
    onRest(rested, `Riposo ${kind}: ${lines.join(", ")}`);
  };

  return (
    <section className="sheetPanel" aria-label={`Riposo ${kind}`}>
      <header>
        <h3><Moon size={18} /> Riposo {kind}</h3>
        <button type="button" className="btn" onClick={onClose} aria-label="Chiudi"><X size={16} /></button>
      </header>
      <p className="muted">
        {isLong
          ? "Almeno 8 ore: tornano tutti i punti ferita, gli slot, i privilegi e metà dei Dadi Vita. Uno solo ogni 24 ore."
          : "Almeno 1 ora: si possono spendere Dadi Vita per recuperare punti ferita. Tornano i privilegi legati al riposo breve."}
      </p>
      <ul className="restList">
        {people.map((e) => {
          const pools = hitDicePools(e, entriesOf(e, classes));
          return (
            <li key={e.id}>
              <label className="checkLabel">
                {people.length > 1 && (
                  <input
                    type="checkbox"
                    disabled={!canRest(e)}
                    checked={canRest(e) && !excluded.includes(e.id)}
                    onChange={(ev) => setExcluded(ev.target.checked ? excluded.filter((id) => id !== e.id) : [...excluded, e.id])}
                  />
                )}
                <span><strong>{e.name}</strong> <small>{e.hpCurrent ?? e.hpMax}/{e.hpMax} PF</small></span>
              </label>
              {!canRest(e) && <small className="warnText">A 0 punti ferita non ha i benefici del riposo lungo</small>}
              {!isLong && pools.length === 0 && <small>Scegli la classe per usare i Dadi Vita</small>}
              {!isLong && pools.map(({ die, max, spent }) => {
                const left = max - spent;
                const key = `${e.id}/${die}`;
                return (
                  <label key={die} className="diceField">Dadi Vita (d{die}, ne ha {left})
                    <input
                      type="number" min={0} max={left} value={dice[key] ?? 0}
                      onChange={(ev) => setDice({ ...dice, [key]: Math.max(0, Math.min(left, Math.trunc(Number(ev.target.value)) || 0)) })}
                    />
                  </label>
                );
              })}
            </li>
          );
        })}
      </ul>
      {isLong && people.some((e) => e.sheet?.exhaustion) && (
        <label className="checkLabel">
          <input type="checkbox" checked={hasEaten} onChange={(e) => setHasEaten(e.target.checked)} />
          Hanno mangiato e bevuto: l'indebolimento cala di 1
        </label>
      )}
      <button type="button" className="primaryButton" disabled={resting.length === 0} onClick={rest}>
        <Moon size={18} /> {isLong ? "Riposa" : "Riposa e tira i Dadi Vita"}
      </button>
    </section>
  );
}
