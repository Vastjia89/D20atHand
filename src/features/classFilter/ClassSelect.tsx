import { SRD_CLASSES } from "../../shared/srd/srd";
import { classLabel } from "../roster/rules";
import type { ClassFilterState } from "./useClassFilter";

interface ClassSelectProps {
  filter: ClassFilterState;
  /** Classi tra cui scegliere; di solito tutte. */
  classes?: string[];
  /** Mostra anche il livello del personaggio. */
  withLevel?: boolean;
}

export function ClassSelect({ filter, classes = SRD_CLASSES, withLevel }: ClassSelectProps) {
  const { characters, character, className, level, update } = filter;
  const value = character ? `pg:${character.id}` : className ?? "";

  const choose = (choice: string) =>
    update(choice.startsWith("pg:")
      ? { pg: choice.slice(3), classe: "", liv: "", livello: "" }
      : { pg: "", classe: choice, livello: "", ...(choice ? {} : { liv: "" }) });

  return (
    <>
      <select aria-label="Classe o personaggio" value={value} onChange={(e) => choose(e.target.value)}>
        <option value="">Tutte le classi</option>
        {characters.length > 0 && (
          <optgroup label="Personaggi">
            {characters.map((c) => (
              <option key={c.id} value={`pg:${c.id}`}>{c.name} ({c.sheet?.multiclass?.length ? classLabel(c) : `${c.className} liv. ${c.level ?? 1}`})</option>
            ))}
          </optgroup>
        )}
        <optgroup label="Classi">
          {(className && !character && !classes.includes(className) ? [...classes, className] : classes).map((c) => (
            <option key={c}>{c}</option>
          ))}
        </optgroup>
      </select>
      {withLevel && className && !character && (
        <select aria-label="Livello del personaggio" value={level ?? ""} onChange={(e) => update({ liv: e.target.value, livello: "" })}>
          <option value="">Qualsiasi livello</option>
          {Array.from({ length: 20 }, (_, i) => (
            <option key={i} value={i + 1}>Personaggio di {i + 1}° livello</option>
          ))}
        </select>
      )}
    </>
  );
}
