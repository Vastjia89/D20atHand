import { useState } from "react";
import { Link } from "react-router-dom";
import { Award, Coffee, Moon, Undo2 } from "lucide-react";
import { feetToMeters, formatXp } from "../../../shared/lib/encounterUtils";
import { useSrd } from "../../../shared/srd/useSrd";
import { useRoster } from "../hooks/useRoster";
import { canLevelUp, classLabel, entriesOf, levelOf, nextLevelXp, passivePerception, skillBonus, spellcasting, xpOf } from "../rules";
import type { RosterEntity } from "../types";
import { RestPanel } from "./RestPanel";
import { XpPanel } from "./XpPanel";

type Panel = "breve" | "lungo" | "pe" | null;

/** Tutto il gruppo a colpo d'occhio, così il Master non deve chiedere i valori al tavolo. */
export function PartyTable({ people }: { people: RosterEntity[] }) {
  const { updateEntity } = useRoster();
  const { data: classes } = useSrd("classes");
  const [panel, setPanel] = useState<Panel>(null);
  const [done, setDone] = useState<{ text: string; before: RosterEntity[] } | null>(null);

  const apply = (updated: RosterEntity[], text: string) => {
    setDone({ text, before: people.filter((p) => updated.some((u) => u.id === p.id)) });
    updated.forEach(updateEntity);
    setPanel(null);
  };
  const toggle = (next: Panel) => setPanel(panel === next ? null : next);

  return (
    <section className="partySection" aria-labelledby="partyTitle">
      <header>
        <h3 id="partyTitle">Il gruppo</h3>
        <div className="partyActions">
          <button type="button" className="btn" aria-expanded={panel === "breve"} onClick={() => toggle("breve")}><Coffee size={16} /> Riposo breve</button>
          <button type="button" className="btn" aria-expanded={panel === "lungo"} onClick={() => toggle("lungo")}><Moon size={16} /> Riposo lungo</button>
          <button type="button" className="btn" aria-expanded={panel === "pe"} onClick={() => toggle("pe")}><Award size={16} /> Assegna PE</button>
        </div>
      </header>

      {panel === "pe" && <XpPanel people={people} onAward={apply} onClose={() => setPanel(null)} />}
      {(panel === "breve" || panel === "lungo") && (
        <RestPanel key={panel} people={people} kind={panel} onRest={apply} onClose={() => setPanel(null)} />
      )}
      {done && (
        <p className="sheetNotice" role="status">
          <span>{done.text}</span>
          <button type="button" className="btn" onClick={() => { done.before.filter((b) => people.some((p) => p.id === b.id)).forEach(updateEntity); setDone(null); }}><Undo2 size={16} /> Annulla</button>
        </p>
      )}

      <div className="partyTable">
        <table>
          <thead>
            <tr>
              <th>Personaggio</th><th>PF</th><th>CA</th>
              <th title="Percezione passiva">Perc. pass.</th><th title="Intuizione passiva">Int. pass.</th><th title="CD del tiro salvezza sugli incantesimi">CD inc.</th>
              <th>Velocità</th><th>PE</th>
            </tr>
          </thead>
          <tbody>
            {people.map((e) => {
              const hp = e.hpCurrent ?? e.hpMax;
              const next = nextLevelXp(e);
              const dcs = entriesOf(e, classes).flatMap((c) => spellcasting(e, c.cls)?.dc ?? []);
              return (
                <tr key={e.id}>
                  <th scope="row">
                    <Link to={`/roster/${e.id}`}>{e.name}</Link>
                    <small>{e.sheet?.multiclass?.length ? classLabel(e) : [e.className, `${levelOf(e)}°`].filter(Boolean).join(" ")}{e.sheet?.player && ` · ${e.sheet.player}`}</small>
                  </th>
                  <td className={hp === 0 ? "down" : hp <= e.hpMax / 2 ? "hurt" : ""}><strong>{hp}</strong>/{e.hpMax}</td>
                  <td>{e.ac ?? "—"}</td>
                  <td>{passivePerception(e)}</td>
                  <td>{10 + skillBonus(e, "Intuizione")}</td>
                  <td>{[...new Set(dcs)].join(" / ") || "—"}</td>
                  <td>{feetToMeters(e.speed?.walk ?? 30)}</td>
                  <td>
                    {canLevelUp(e)
                      ? <Link className="levelReady" to={`/roster/${e.id}?livello`}>Livello {levelOf(e) + 1}!</Link>
                      : <>{formatXp(xpOf(e))}{next !== null && <small>/{formatXp(next)}</small>}</>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
