import { SrdText } from "../../../shared/components/SrdText";
import type { Race, SrdTrait } from "../../../shared/srd/types";
import { useSrd } from "../../../shared/srd/useSrd";
import { raceTraits } from "../raceTraits";
import type { ClassEntry } from "../rules";
import type { SheetProps } from "./sheet.types";

export function TraitList({ traits }: { traits: Array<SrdTrait & { level?: number }> }) {
  return (
    <div className="featureList">
      {traits.map((t, i) => (
        <details key={`${t.name}-${i}`}>
          <summary>{t.name}{t.level && <small>{t.level}° livello</small>}</summary>
          <SrdText blocks={t.desc} />
        </details>
      ))}
    </div>
  );
}

export function RaceTraits({ race, subrace: name }: { race: Race; subrace?: string }) {
  const traits = raceTraits(race, name);
  return traits.length ? <TraitList traits={traits} /> : <p className="muted">Aumento di 1 a ogni punteggio e un linguaggio in più.</p>;
}

/** Testi ufficiali di classe e razza, solo per i livelli già raggiunti. */
export function FeaturesTab({ entity, entries }: Pick<SheetProps, "entity" | "entries">) {
  const { data: races } = useSrd("races");
  const race = races?.find((r) => r.name === entity.race);
  const subrace = race?.subraces.find((s) => s.name === entity.sheet?.subrace);

  return (
    <div className="sheetColumns">
      {entries.length === 0 && (
        <section className="sheetBox wide">
          <h3>Privilegi di classe</h3>
          <p className="muted">Scegli la classe con “Modifica” per vedere i privilegi ufficiali.</p>
        </section>
      )}
      {entries.map((entry) => <ClassFeatures key={entry.cls.name} {...entry} />)}
      <section className="sheetBox wide">
        <h3>{race ? `Tratti: ${subrace?.name ?? race.name}` : "Tratti razziali"}</h3>
        {race ? <RaceTraits race={race} subrace={entity.sheet?.subrace} />
          : <p className="muted">Scegli la razza con “Modifica” per vedere i tratti ufficiali.</p>}
      </section>
    </div>
  );
}

function ClassFeatures({ cls, level, subclass: chosen }: ClassEntry) {
  const values = Object.entries(cls.levels[level - 1].values ?? {});
  return (
    <>
      <section className="sheetBox wide">
        <h3>Privilegi da {cls.name.toLowerCase()} <small>{level}° livello</small></h3>
        {values.length > 0 && <dl className="sheetFacts">{values.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
        <TraitList traits={cls.features.filter((f) => f.level <= level)} />
      </section>
      <section className="sheetBox wide">
        <h3>{cls.subclassLabel}{chosen && `: ${chosen}`}</h3>
        {chosen === cls.subclass.name ? <TraitList traits={cls.subclass.features.filter((f) => f.level <= level)} />
          : chosen ? <p className="muted">Il testo di questa scelta non è nell'SRD: scrivi i suoi privilegi nelle Note.</p>
          : <p className="muted">Non ancora scelto. Nell'SRD c'è: {cls.subclass.name}.</p>}
      </section>
    </>
  );
}
