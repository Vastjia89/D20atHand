import { Sparkles } from "lucide-react";
import { FilterPanel } from "../../shared/components/FilterPanel";
import { ResourceList } from "../../shared/components/ResourceList";
import { isCaster, maxSpellLevel } from "../../shared/srd/classes";
import { SRD_CLASSES } from "../../shared/srd/srd";
import type { Spell } from "../../shared/srd/types";
import { useSrd } from "../../shared/srd/useSrd";
import { ClassSelect } from "../classFilter/ClassSelect";
import { useClassFilter } from "../classFilter/useClassFilter";
import { useUI } from "../ui/hooks/useUI";
import { CompendiumTabs } from "../../shared/components/CompendiumTabs";

const CASTERS = SRD_CLASSES.filter(isCaster);
const LEVEL_NAMES = ["Trucchetti", ...Array.from({ length: 9 }, (_, i) => `${i + 1}° livello`)];
const groupOf = (spell: Spell) => LEVEL_NAMES[spell.level];

export default function SpellsPage() {
  const { openDrawer } = useUI();
  const { data, error } = useSrd("spells");
  const filter = useClassFilter();
  const { params, update, className, character, level, classes } = filter;

  // Tutto quello che la classe può lanciare a quel livello
  const available = !data || !className ? data : data.filter((spell) => classes.some((c) =>
    spell.classes.includes(c.name.toLowerCase()) && spell.level <= (c.level === null ? 9 : maxSpellLevel(c.name, c.level))));

  const levels = LEVEL_NAMES.map((_, i) => i).filter((i) => available?.some((spell) => spell.level === i));
  const wanted = params.get("livello");
  const spellLevel = wanted !== null && levels.includes(Number(wanted)) ? Number(wanted) : null;
  const items = spellLevel === null ? available : available?.filter((spell) => spell.level === spellLevel) ?? null;

  const who = character?.name ?? className;
  let hint = "";
  if (classes.length > 1) {
    hint = `${who} è multiclasse (${classes.map((c) => `${c.name} ${c.level}`).join(" / ")}): vedi gli incantesimi di ogni classe, fino al livello che quella classe permette da sola.`;
  } else if (className && !isCaster(className)) {
    hint = `Nello SRD la classe ${className} non ha una lista di incantesimi.`;
  } else if (className && level !== null) {
    const max = maxSpellLevel(className, level);
    hint = max < 0
      ? `${who} ottiene i primi incantesimi al 2° livello.`
      : `${who} al ${level}° livello può lanciare incantesimi fino al ${max}° livello. Quelli extra di sottoclasse o razza non sono inclusi.`;
  }

  const active = [
    who ?? "",
    className && !character && level !== null ? `personaggio di ${level}° livello` : "",
    spellLevel === null ? "" : `incantesimi: ${LEVEL_NAMES[spellLevel].toLowerCase()}`,
  ].filter(Boolean);

  return (
    <section>
      <CompendiumTabs />
      <header className="pageHeader">
        <h2 className="pageTitle">Incantesimi</h2>
      </header>
      <ResourceList
        items={items}
        total={data?.length}
        error={error}
        renderIcon={() => <Sparkles size={14} className="muted" />}
        label="incantesimi"
        placeholder="Cerca incantesimo nel compendio..."
        onOpen={(id) => openDrawer("spell", id)}
        groupOf={groupOf}
        groups={LEVEL_NAMES}
        filters={
          <>
            <FilterPanel active={active} onReset={() => update({ pg: "", classe: "", liv: "", livello: "" })}>
              <div className="resourceFilters">
                <ClassSelect filter={filter} classes={CASTERS} withLevel />
                {levels.length > 0 && (
                  <div className="levelChips" role="group" aria-label="Livello dell'incantesimo">
                    <button className={`tabButton ${spellLevel === null ? "active" : ""}`} aria-pressed={spellLevel === null} onClick={() => update({ livello: "" })}>
                      Tutti
                    </button>
                    {levels.map((i) => (
                      <button
                        key={i}
                        className={`tabButton ${spellLevel === i ? "active" : ""}`}
                        aria-pressed={spellLevel === i}
                        aria-label={LEVEL_NAMES[i]}
                        onClick={() => update({ livello: String(i) })}
                      >
                        {i === 0 ? "Trucchetti" : `${i}°`}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </FilterPanel>
            {hint && <p className="filterHint">{hint}</p>}
          </>
        }
      />
    </section>
  );
}
