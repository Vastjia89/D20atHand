import { Dices } from "lucide-react";
import { abilityModifier } from "../../../shared/lib/encounterUtils";
import { ABILITY_LABELS, type AbilityKey } from "../../../shared/types/dnd";
import { formatBonus } from "../rules";
import { PRIORITIES, RANKS, rankOf } from "./priorities";
import { ABILITIES, METHODS, POINT_BUDGET, POINT_COST, baseScore, pointsSpent, poolOf, raceBonus, rollAbility, rollTotal, type Compendium, type Draft, type Method, type Resolved } from "./creation";

const ABILITY_NAMES: Record<AbilityKey, string> = { str: "Forza", dex: "Destrezza", con: "Costituzione", int: "Intelligenza", wis: "Saggezza", cha: "Carisma" };

const HELP: Record<Method, string> = {
  dadi: "Per ogni punteggio si tirano 4d6 e si toglie il dado più basso. Sei volte, poi assegni i totali come vuoi.",
  serie: "Sei valori uguali per tutti: 15, 14, 13, 12, 10 e 8. Li assegni come vuoi.",
  punti: "Parti da 8 in tutto e spendi 27 punti. Prima degli aumenti di razza nessun punteggio supera 15.",
  tavolo: "Scrivi i risultati dei dadi tirati dal giocatore, da 3 a 18, senza gli aumenti di razza.",
};

/** La gerarchia delle caratteristiche per la classe scelta. */
function PriorityGuide({ className }: { className: string }) {
  const priority = PRIORITIES[className];
  if (!priority) return <p className="muted">Scegli prima la classe per vedere quali caratteristiche contano di più.</p>;
  return (
    <section className="priorityGuide" aria-label={`Priorità per ${className}`}>
      <h4>Priorità per la classe {className} <small>un consiglio, non una regola</small></h4>
      <dl>
        {RANKS.map((r) => (
          <div key={r}>
            <dt><span className={`rank ${r.toLowerCase()}`}>{r}</span></dt>
            <dd>{priority[r].map((k) => ABILITY_NAMES[k]).join(r === "Sacrificabile" ? ", " : " o ")}</dd>
          </div>
        ))}
      </dl>
      {priority.note && <p className="muted">{priority.note}</p>}
    </section>
  );
}

interface AbilitiesStepProps {
  draft: Draft;
  compendium: Compendium;
  resolved: Resolved;
  onEdit: (patch: Partial<Draft>) => void;
}

export function AbilitiesStep({ draft, compendium, resolved, onEdit }: AbilitiesStepProps) {
  const pool = poolOf(draft);
  const left = POINT_BUDGET - pointsSpent(draft.points);
  const usesPool = draft.method === "dadi" || draft.method === "serie";

  const assign = (key: AbilityKey, index: number | undefined) => {
    const assigned = { ...draft.assigned };
    // Un valore già usato si scambia con quello di questa caratteristica
    const other = ABILITIES.find((k) => k !== key && assigned[k] === index);
    if (index !== undefined && other) assigned[other] = assigned[key];
    assigned[key] = index;
    onEdit({ assigned });
  };
  const setPoint = (key: AbilityKey, score: number) => onEdit({ points: { ...draft.points, [key]: score } });
  const reroll = () => {
    if (draft.rolls.length && !window.confirm("Buttare via questi tiri e tirarne altri sei?")) return;
    onEdit({ rolls: Array.from({ length: 6 }, rollAbility), assigned: {} });
  };

  return (
    <>
      <div className="diaryKinds" role="group" aria-label="Metodo per i punteggi">
        {(Object.keys(METHODS) as Method[]).map((m) => (
          <button key={m} type="button" aria-pressed={draft.method === m} onClick={() => onEdit({ method: m, assigned: {} })}>{METHODS[m]}</button>
        ))}
      </div>
      <p className="muted">{HELP[draft.method]}</p>
      <PriorityGuide className={draft.className} />

      {draft.method === "dadi" && (
        <>
          <button type="button" className={draft.rolls.length ? "btn" : "primaryButton"} onClick={reroll}><Dices size={18} /> {draft.rolls.length ? "Tira di nuovo" : "Tira i sei punteggi"}</button>
          {draft.rolls.length > 0 && (
            <ul className="rollGrid" aria-label="Tiri">
              {draft.rolls.map((dice, i) => {
                const lowest = dice.indexOf(Math.min(...dice));
                return (
                  <li key={i}>
                    <strong>{rollTotal(dice)}</strong>
                    <span>{dice.map((n, j) => (j === lowest ? <s key={j} title="Il più basso non conta">{n}</s> : <b key={j}>{n}</b>))}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
      {draft.method === "punti" && <p role="status">Punti rimasti: <strong>{left}</strong> su {POINT_BUDGET}</p>}

      {(!usesPool || pool.length > 0) && (
        <div className="scoreGrid">
          {ABILITIES.map((k) => {
            const base = baseScore(draft, k);
            const bonus = raceBonus(draft, compendium, k, resolved);
            const label = ABILITY_LABELS[k];
            const point = draft.points[k];
            const rank = rankOf(draft.className, k);
            return (
              <div key={k}>
                <strong>{label}</strong>
                {PRIORITIES[draft.className] && <span className={`rank ${rank?.toLowerCase() ?? ""}`}>{rank ?? "Libera"}</span>}
                {usesPool && (
                  <select value={draft.assigned[k] ?? ""} aria-label={`Punteggio di ${label}`} onChange={(e) => assign(k, e.target.value === "" ? undefined : Number(e.target.value))}>
                    <option value="">—</option>
                    {pool.map((n, i) => {
                      const user = ABILITIES.find((x) => x !== k && draft.assigned[x] === i);
                      return <option key={i} value={i}>{n}{user && ` (${ABILITY_LABELS[user]})`}</option>;
                    })}
                  </select>
                )}
                {draft.method === "punti" && (
                  <div className="pips">
                    <button type="button" className="btn" disabled={point <= 8} aria-label={`Abbassa ${label}`} onClick={() => setPoint(k, point - 1)}>−</button>
                    <span>{point}</span>
                    <button type="button" className="btn" disabled={point >= 15 || POINT_COST[point + 1] - POINT_COST[point] > left} aria-label={`Alza ${label}`} onClick={() => setPoint(k, point + 1)}>+</button>
                  </div>
                )}
                {draft.method === "tavolo" && (
                  <input type="number" min={3} max={18} inputMode="numeric" value={base ?? ""} aria-label={`Punteggio di ${label}`}
                    onChange={(e) => onEdit({ typed: { ...draft.typed, [k]: e.target.value === "" ? undefined : Math.trunc(Number(e.target.value)) } })} />
                )}
                <small>{bonus ? `razza ${formatBonus(bonus)}` : "razza —"}</small>
                <span className="finalScore">{base === undefined ? "—" : <>{base + bonus} <b>{formatBonus(abilityModifier(base + bonus))}</b></>}</span>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
