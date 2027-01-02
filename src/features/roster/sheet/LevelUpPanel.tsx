import { useState } from "react";
import { Dices, TrendingUp, X } from "lucide-react";
import { SrdText } from "../../../shared/components/SrdText";
import { formatXp } from "../../../shared/lib/encounterUtils";
import { missingForMulticlass, multiclassProficiencies } from "../../../shared/srd/classes";
import { useSrd } from "../../../shared/srd/useSrd";
import { ABILITY_LABELS, type AbilityKey } from "../../../shared/types/dnd";
import { averageHitDie, canLevelUp, entriesOf, formatBonus, isAbilityIncrease, levelOf, levelUp, levelUpHp, nextLevelXp, proficiencyBonus, rollDice, slotsOf, xpOf, type AbilityRaise } from "../rules";
import type { SheetProps } from "./sheet.types";

const ABILITIES = Object.keys(ABILITY_LABELS) as AbilityKey[];

/** Il Master controlla cosa cambia e solo dopo conferma il nuovo livello. */
export function LevelUpPanel({ entity, cls: mainClass, entries, onChange, onClose }: SheetProps & { onClose: () => void }) {
  const { data: classes } = useSrd("classes");
  const [chosen, setChosen] = useState("");
  const [die, setDie] = useState<number | null>(null);
  const [first, setFirst] = useState<AbilityKey | "">("");
  const [second, setSecond] = useState<AbilityKey | "">("");
  const level = levelOf(entity) + 1;
  const cls = classes?.find((c) => c.name === chosen) ?? mainClass;
  const entry = entries.find((e) => e.cls === cls);
  /** Livello raggiunto nella classe scelta: con più classi è diverso da quello del personaggio. */
  const classLevel = (entry?.level ?? 0) + 1;
  const isNewClass = !!cls && !entry;
  // Per una classe nuova servono i punteggi minimi suoi e di tutte quelle che ha già
  const own = entries.map((e) => missingForMulticlass(e.cls.name, entity.abilities)).filter(Boolean);
  const newClasses = (classes ?? []).filter((c) => !entries.some((e) => e.cls === c)).map((c) => ({
    name: c.name, missing: [...new Set([missingForMulticlass(c.name, entity.abilities), ...own])].filter(Boolean).join(" e "),
  }));
  const hasIncrease = isAbilityIncrease(cls, classLevel);
  const xpNeeded = nextLevelXp(entity);

  // Due scelte da +1: se sono uguali valgono +2 allo stesso punteggio
  const raise: AbilityRaise = {};
  if (hasIncrease) for (const k of [first, second]) if (k) raise[k] = (raise[k] ?? 0) + 1;
  const roll = die ?? (cls ? averageHitDie(cls) : 0);
  const gain = levelUpHp(entity, roll, raise, cls?.name);
  const next = levelUp(entity, cls ? gain : 0, raise, cls?.name);
  const row = cls?.levels[classLevel - 1];
  const before = cls?.levels[classLevel - 2];
  const news = cls ? [...cls.features, ...(entry?.subclass === cls.subclass.name ? cls.subclass.features : [])].filter((f) => f.level === classLevel) : [];
  const slotNews = slotsOf(entriesOf(next, classes)).flatMap((n, i) => (n !== (slotsOf(entries)[i] ?? 0) ? [`slot di ${i + 1}° livello: ${n}`] : []));
  const valueNews = Object.entries(row?.values ?? {}).flatMap(([k, v]) => (v !== before?.values?.[k] ? [`${k}: ${v}`] : []));
  const bonus = proficiencyBonus(level);
  if (bonus !== proficiencyBonus(level - 1)) valueNews.unshift(`Bonus di competenza: ${formatBonus(bonus)}`);
  if (isNewClass && multiclassProficiencies(cls.name)) valueNews.unshift(`Nuove competenze: ${multiclassProficiencies(cls.name)}`);
  const choice = (value: AbilityKey | "", set: (k: AbilityKey | "") => void, other: AbilityKey | "", label: string) => (
    <label>{label}
      <select value={value} onChange={(e) => set(e.target.value as AbilityKey | "")}>
        <option value="">Scegli</option>
        {ABILITIES.map((k) => (
          <option key={k} value={k} disabled={entity.abilities[k] + (other === k ? 1 : 0) >= 20}>{ABILITY_LABELS[k]} ({entity.abilities[k]})</option>
        ))}
      </select>
    </label>
  );

  return (
    <section className="sheetPanel" aria-label={`Passaggio al ${level}° livello`}>
      <header>
        <h3><TrendingUp size={18} /> {entity.name} passa al {level}° livello</h3>
        <button type="button" className="btn" onClick={onClose} aria-label="Chiudi"><X size={16} /></button>
      </header>
      {!canLevelUp(entity) && xpNeeded !== null && (
        <p className="muted">Ha {formatXp(xpOf(entity))} PE su {formatXp(xpNeeded)}. Se non usate l'esperienza puoi confermare lo stesso.</p>
      )}
      {mainClass && (
        <label className="diceField">Classe in cui sale
          <select value={cls?.name ?? ""} onChange={(e) => { setChosen(e.target.value); setDie(null); setFirst(""); setSecond(""); }}>
            {entries.map((e) => <option key={e.cls.name} value={e.cls.name}>{e.cls.name} (al {e.level + 1}°)</option>)}
            <optgroup label="Prendi un'altra classe">
              {newClasses.map((c) => <option key={c.name} value={c.name} disabled={!!c.missing}>{c.name}{c.missing && ` (serve ${c.missing})`}</option>)}
            </optgroup>
          </select>
        </label>
      )}
      {isNewClass && <p className="muted">Multiclasse: il bonus di competenza segue il livello totale. Abilità, strumenti e altre scelte della nuova classe si segnano poi con “Modifica”.</p>}
      {!cls ? <p className="warnText">Senza una classe ufficiale non posso calcolare i punti ferita: sale il livello, il resto lo scrivi con “Modifica”.</p> : (
        <>
          <div className="levelHp">
            <button type="button" className="btn" aria-pressed={die === null} onClick={() => setDie(null)}>Valore fisso ({averageHitDie(cls)})</button>
            <button type="button" className="btn" aria-pressed={die !== null} disabled={die !== null} onClick={() => setDie(rollDice(`1d${cls.hitDie}`))}><Dices size={16} /> {die === null ? `Tira 1d${cls.hitDie}` : `Tirato: ${die}`}</button>
            <p>Punti ferita massimi: {entity.hpMax} → <strong>{next.hpMax}</strong></p>
          </div>
          {hasIncrease && (
            <div className="formRow">
              {choice(first, setFirst, second, "Primo +1")}
              {choice(second, setSecond, first, "Secondo +1")}
              <p className="formHint">Scegli due volte la stessa per avere +2. Nessun punteggio può superare 20.</p>
            </div>
          )}
          {(valueNews.length > 0 || slotNews.length > 0) && <ul className="levelNews">{[...valueNews, ...slotNews].map((n) => <li key={n}>{n}</li>)}</ul>}
          {!!row?.features.length && <p>Dalla tabella della classe: <strong>{row.features.join(", ")}</strong></p>}
          <div className="featureList">
            {news.filter((f) => !/^Aumento dei punteggi/i.test(f.name)).map((f) => (
              <details key={f.name}><summary>{f.name}</summary><SrdText blocks={f.desc} /></details>
            ))}
          </div>
        </>
      )}
      <button
        type="button" className="primaryButton" disabled={hasIncrease && (!first || !second)}
        onClick={() => { onChange(next, `${level}° livello`); onClose(); }}
      >
        <TrendingUp size={18} /> Conferma il {level}° livello
      </button>
      {hasIncrease && (!first || !second) && <small>Scegli prima i due aumenti di caratteristica.</small>}
    </section>
  );
}
