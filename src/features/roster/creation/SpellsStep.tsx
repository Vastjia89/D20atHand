import { useState } from "react";
import { Search } from "lucide-react";
import { filterByName } from "../../../shared/srd/srd";
import type { Spell } from "../../../shared/srd/types";
import { useUI } from "../../ui/hooks/useUI";
import type { RosterEntity } from "../types";
import { spellCount, spellPlan, type Compendium, type Draft, type Resolved } from "./creation";

interface SpellsStepProps {
  draft: Draft;
  compendium: Compendium;
  resolved: Resolved;
  hero: RosterEntity;
  onEdit: (patch: Partial<Draft>) => void;
}

export function SpellsStep({ draft, compendium, resolved, hero, onEdit }: SpellsStepProps) {
  const { openDrawer } = useUI();
  const [query, setQuery] = useState("");
  const plan = spellPlan(draft, compendium, hero, resolved.values);
  const count = spellCount(draft, compendium, plan, resolved.values);
  const granted = plan.granted.flatMap((g) => compendium.spells.find((s) => s.id === g.id) ?? []);
  const isBook = plan.prepared !== null && !plan.fromWholeList;

  if (count.cantripTotal === 0 && plan.known === 0) {
    return (
      <>
        <p className="muted">{draft.className ? "Al 1° livello questa classe non lancia incantesimi." : "Scegli prima la classe."} Puoi andare avanti.</p>
        {granted.length > 0 && <p>Dalla razza: <strong>{granted.map((s) => s.name).join(", ")}</strong></p>}
      </>
    );
  }

  const toggle = (s: Spell, isOn: boolean) =>
    onEdit({ spells: isOn ? [...draft.spells, s.id] : draft.spells.filter((id) => id !== s.id), ...(!isOn && { prepared: draft.prepared.filter((id) => id !== s.id) }) });

  const list = (level: number) => (
    <ul className="pickList">
      {filterByName(count.options, query).filter((s) => s.level === level).map((s) => {
        const isOn = draft.spells.includes(s.id);
        return (
          <li key={s.id}>
            <label className="checkLabel">
              <input type="checkbox" checked={isOn} disabled={!isOn && !count.canAdd(s)} aria-label={s.name} onChange={(e) => toggle(s, e.target.checked)} />
            </label>
            <button type="button" className="linkName" onClick={() => openDrawer("spell", s.id)}>{s.name}</button>
            {isBook && level === 1 && isOn && (
              <label className="checkLabel">
                <input
                  type="checkbox" checked={draft.prepared.includes(s.id)}
                  disabled={!draft.prepared.includes(s.id) && count.prepared.length >= plan.prepared!}
                  onChange={(e) => onEdit({ prepared: e.target.checked ? [...draft.prepared, s.id] : draft.prepared.filter((id) => id !== s.id) })}
                /> Preparato
              </label>
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      {granted.length > 0 && <p>Ha già: <strong>{granted.map((s) => s.name).join(", ")}</strong>{plan.granted.some((g) => g.always) && " (sempre preparati, non contano nel limite)"}</p>}
      <div className="sheetSearch">
        <Search size={18} />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cerca per nome" aria-label="Cerca un incantesimo" />
      </div>
      {count.cantripTotal > 0 && (
        <section>
          <h4>Trucchetti <small role="status">{count.cantrips} su {count.cantripTotal}{plan.elfCantrips > 0 && ", uno dalla lista del mago per l'elfo alto"}</small></h4>
          {list(0)}
        </section>
      )}
      {plan.known > 0 && (
        <section>
          <h4>
            {isBook ? "Libro degli incantesimi" : plan.fromWholeList ? "Incantesimi preparati" : "Incantesimi conosciuti"} di 1° livello{" "}
            <small role="status">{count.leveled} su {plan.known}{isBook && `, preparati ${count.prepared.length} su ${plan.prepared}`}</small>
          </h4>
          {plan.fromWholeList && <p className="muted">Dopo ogni riposo lungo può sceglierne altri dalla lista della classe.</p>}
          {list(1)}
        </section>
      )}
    </>
  );
}
