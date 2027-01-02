import { SrdText } from "../../../shared/components/SrdText";
import type { RosterEntity } from "../types";
import { ChoiceFields } from "./ChoiceFields";
import { canTakeGear, classFor, type Compendium, type Draft, type Resolved } from "./creation";
import { GEAR_GROUPS, STARTING_GEAR, parsePart } from "./gear";

interface GearStepProps {
  draft: Draft;
  compendium: Compendium;
  resolved: Resolved;
  hero: RosterEntity;
  onEdit: (patch: Partial<Draft>) => void;
  onChoose: (id: string, value: string) => void;
}

export function GearStep({ draft, compendium, resolved, hero, onEdit, onChoose }: GearStepProps) {
  const cls = classFor(draft, compendium);
  const rows = STARTING_GEAR[draft.className];
  if (!cls || !rows) return <p className="muted">Scegli prima la classe.</p>;

  const find = (id: string) => compendium.equipment.find((e) => e.id === id);
  const partName = (part: string) => {
    const { group, id, quantity } = parsePart(part);
    const name = group ? `${GEAR_GROUPS[group].label} a scelta` : find(id)?.name ?? id;
    return quantity > 1 ? `${quantity} × ${name}` : name;
  };

  return (
    <>
      <details className="addResource"><summary>Testo del regolamento</summary><SrdText blocks={cls.equipment} /></details>
      {rows.map((alternatives, row) => (
        <fieldset key={row}>
          <legend>{alternatives.length > 1 ? `Scelta ${row + 1}` : "Riceve sempre"}</legend>
          {alternatives.length === 1 ? <p>{alternatives[0].map(partName).join(", ")}</p> : (
            <div className="gearOptions">
              {alternatives.map((parts, i) => {
                const item = find(parts[0]);
                const isAllowed = !item || canTakeGear(draft, hero, item, resolved.values);
                return (
                  <label key={i} className="checkLabel">
                    <input type="radio" name={`gear-${row}`} checked={draft.gear[row] === i} disabled={!isAllowed} onChange={() => onEdit({ gear: { ...draft.gear, [row]: i } })} />
                    <span>{parts.map(partName).join(", ")}{!isAllowed && <small> (non ha la competenza)</small>}</span>
                  </label>
                );
              })}
            </div>
          )}
          <ChoiceFields
            step="Equipaggiamento"
            resolved={{ ...resolved, choices: resolved.choices.filter((c) => c.id.startsWith(`gear-${draft.className}-${row}-`)) }}
            onChoose={onChoose}
          />
        </fieldset>
      ))}
    </>
  );
}
