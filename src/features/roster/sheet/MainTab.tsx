import { useState } from "react";
import { feetToMeters } from "../../../shared/lib/encounterUtils";
import { SrdText } from "../../../shared/components/SrdText";
import { multiclassProficiencies } from "../../../shared/srd/classes";
import { useSrd } from "../../../shared/srd/useSrd";
import { ABILITY_LABELS, type AbilityKey } from "../../../shared/types/dnd";
import { abilityScore, wornGear } from "../magic";
import {
  SKILLS, armorClass, checkBonus, classResources, formatBonus, healTo, hitDicePools, passivePerception, patchSheet,
  proficiencyOf, rollDice, saveBonus, savesOf, setHitDice, skillBonus, takeDamage, weaponAttack,
} from "../rules";
import type { CustomResource, RestKind } from "../types";
import { Pips } from "./Pips";
import type { RollProps, SheetProps } from "./sheet.types";

const ABILITY_NAMES: Record<AbilityKey, string> = {
  str: "Forza", dex: "Destrezza", con: "Costituzione", int: "Intelligenza", wis: "Saggezza", cha: "Carisma",
};
const ABILITIES = Object.keys(ABILITY_NAMES) as AbilityKey[];

export function MainTab({ entity, cls, entries, onChange, onRoll, onResult }: SheetProps & RollProps) {
  const { data: equipment } = useSrd("equipment");
  const { data: races } = useSrd("races");
  const [amount, setAmount] = useState("");
  const sheet = entity.sheet ?? {};
  const saves = savesOf(entity, cls);
  const hp = entity.hpCurrent ?? entity.hpMax;
  const value = Math.max(0, Math.trunc(Number(amount)) || 0);

  const gear = wornGear(entity, equipment ?? []);
  const gearAc = equipment ? armorClass(entity, gear) : null;
  const attacks = gear.flatMap((weapon) => {
    const attack = weaponAttack(entity, weapon);
    return attack ? [{ weapon, attack }] : [];
  });

  const race = races?.find((r) => r.name === entity.race);
  const facts = [
    ["Percezione passiva", passivePerception(entity)],
    ["Bonus di competenza", formatBonus(proficiencyOf(entity))],
    ["Velocità", feetToMeters(entity.speed?.walk ?? 30)],
    race && ["Taglia", race.size],
    race?.darkvision && ["Sensi", "Scurovisione 18 m"],
    sheet.fightingStyle && ["Stile di Combattimento", sheet.fightingStyle],
    sheet.languages && ["Linguaggi", sheet.languages],
    cls && ["Armature", cls.armor],
    cls && ["Armi", cls.weapons],
    ...entries.slice(1).map((e) => multiclassProficiencies(e.cls.name) && [`Competenze da ${e.cls.name.toLowerCase()}`, multiclassProficiencies(e.cls.name)]),
    (sheet.proficiencies || cls) && ["Strumenti e altro", [cls && cls.tools !== "Nessuno" && cls.tools, sheet.proficiencies].filter(Boolean).join(", ") || "Nessuno"],
  ].filter(Boolean) as Array<[string, string | number]>;

  const changeHp = (kind: "danno" | "cura" | "temp") => {
    if (!value) return;
    if (kind === "danno") onChange(takeDamage(entity, value), `${value} danni`);
    if (kind === "cura") onChange(healTo(entity, value), `cura di ${value}`);
    // I punti ferita temporanei non si sommano: si tiene il valore più alto
    if (kind === "temp") onChange(patchSheet(entity, { tempHp: Math.max(sheet.tempHp ?? 0, value) }), `${value} PF temporanei`);
    setAmount("");
  };

  const rollWeapon = (name: string, dice: string, bonus: number, type: string, isCritical = false) => {
    const total = Math.max(0, rollDice(dice, isCritical) + bonus);
    onResult({ title: name, total, detail: `${isCritical ? "critico, " : ""}${dice}${bonus ? ` ${formatBonus(bonus)}` : ""} ${type}`, tone: isCritical ? "critical" : undefined });
  };

  return (
    <div className="sheetColumns">
      <section className="sheetBox">
        <h3>Punti ferita</h3>
        <p className="bigHp"><strong>{hp}</strong> / {entity.hpMax}{!!sheet.tempHp && <span> +{sheet.tempHp} temporanei</span>}</p>
        <div className="hpBar"><span style={{ width: `${Math.min(100, (hp / entity.hpMax) * 100)}%` }} className={hp <= entity.hpMax / 2 ? "low" : ""} /></div>
        <div className="hpRow">
          <input type="number" min={0} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="PF" aria-label="Quantità di punti ferita" />
          <button type="button" className="hpAction damage" disabled={!value} onClick={() => changeHp("danno")}>Danno</button>
          <button type="button" className="hpAction heal" disabled={!value} onClick={() => changeHp("cura")}>Cura</button>
          <button type="button" className="hpAction" disabled={!value} onClick={() => changeHp("temp")}>Temp.</button>
        </div>
        {hitDicePools(entity, entries).map((pool, i) => (
          <div key={pool.die} className="resourceRow">
            <span>Dadi Vita <small>d{pool.die}</small></span>
            <Pips label={i ? `Dadi Vita d${pool.die}` : "Dadi Vita"} max={pool.max} spent={pool.spent} onChange={(spent) => onChange(setHitDice(entity, entries, pool.die, spent))} />
          </div>
        ))}
        <div className="resourceRow">
          <span>Indebolimento</span>
          <select value={sheet.exhaustion ?? 0} aria-label="Livello di indebolimento" onChange={(e) => onChange(healTo(patchSheet(entity, { exhaustion: Number(e.target.value) }), 0))}>
            {[0, 1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n || "Nessuno"}</option>)}
          </select>
        </div>
        <label className="checkLabel">
          <input type="checkbox" checked={!!sheet.inspiration} onChange={(e) => onChange(patchSheet(entity, { inspiration: e.target.checked }))} />
          Ispirazione
        </label>
      </section>

      <section className="sheetBox">
        <h3>Difesa e attacchi</h3>
        <div className="sheetStats">
          <div><small>Classe Armatura</small><strong>{entity.ac ?? "—"}</strong></div>
          <button type="button" onClick={() => onRoll("Iniziativa", entity.initiativeBonus ?? 0)}>
            <small>Iniziativa</small><strong>{formatBonus(entity.initiativeBonus ?? 0)}</strong>
          </button>
        </div>
        {gearAc !== null && gearAc !== entity.ac && (sheet.items?.length ?? 0) > 0 && (
          <p className="formHint">
            Con ciò che indossa sarebbe {gearAc}.
            <button type="button" className="btn" onClick={() => onChange({ ...entity, ac: gearAc }, `CA ${gearAc}`)}>Usa {gearAc}</button>
          </p>
        )}
        {attacks.length === 0 ? <p className="muted">Le armi impugnate nell'Equipaggiamento compaiono qui.</p> : (
          <ul className="attackList">
            {attacks.map(({ weapon, attack }) => (
              <li key={weapon.itemId}>
                <strong>{weapon.name}</strong>
                {!attack.isProficient && <small className="warnText">senza competenza</small>}
                <div className="abilityButtons">
                  <button type="button" className="btn" title="Tiro per colpire" onClick={() => onRoll(`${weapon.name}, per colpire`, attack.attack)}>{formatBonus(attack.attack)}</button>
                  <button type="button" className="hpAction damage" onClick={() => rollWeapon(weapon.name, attack.dice, attack.bonus, attack.type)}>
                    {attack.dice}{attack.bonus ? ` ${formatBonus(attack.bonus)}` : ""} {attack.type}
                  </button>
                  {attack.versatile && (
                    <button type="button" className="hpAction damage" title="Impugnata a due mani" onClick={() => rollWeapon(weapon.name, attack.versatile!, attack.bonus, attack.type)}>{attack.versatile} a due mani</button>
                  )}
                  <button type="button" className="hpAction" title="Danni di un colpo critico: i dadi raddoppiano" onClick={() => rollWeapon(weapon.name, attack.dice, attack.bonus, attack.type, true)}>Critico</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Resources entity={entity} entries={entries} onChange={onChange} />

      <section className="sheetBox wide">
        <h3>Caratteristiche <small>tocca un valore per tirare{ABILITIES.some((k) => abilityScore(entity, k) !== entity.abilities[k]) && ", ✦ cambiato da un oggetto magico"}</small></h3>
        <div className="abilityCards">
          {ABILITIES.map((k) => (
            <div key={k}>
              <button type="button" onClick={() => onRoll(`Prova di ${ABILITY_NAMES[k]}`, checkBonus(entity, k))} aria-label={`Prova di ${ABILITY_NAMES[k]}`}>
                <small>{ABILITY_LABELS[k]} {abilityScore(entity, k)}{abilityScore(entity, k) !== entity.abilities[k] && " ✦"}</small><strong>{formatBonus(checkBonus(entity, k))}</strong>
              </button>
              <button type="button" className={saves.includes(k) ? "proficient" : ""} onClick={() => onRoll(`Tiro salvezza su ${ABILITY_NAMES[k]}`, saveBonus(entity, k, cls))} aria-label={`Tiro salvezza su ${ABILITY_NAMES[k]}`}>
                <small>TS</small> {formatBonus(saveBonus(entity, k, cls))}
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="sheetBox wide">
        <h3>Abilità</h3>
        <div className="skillGrid">
          {SKILLS.map(({ name, ability }) => {
            const rank = sheet.skills?.[name] ?? 0;
            return (
              <button key={name} type="button" className={rank ? "proficient" : ""} onClick={() => onRoll(name, skillBonus(entity, name))}>
                <span>{name} <small>{ABILITY_LABELS[ability]}{rank === 2 && " · maestria"}</small></span>
                <strong>{formatBonus(skillBonus(entity, name))}</strong>
              </button>
            );
          })}
        </div>
      </section>

      <section className="sheetBox wide">
        <h3>Altri dati</h3>
        <dl className="sheetFacts">
          {facts.map(([label, text]) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}
        </dl>
        {entity.notes && <><h4>Note</h4><SrdText blocks={[entity.notes]} /></>}
      </section>
    </div>
  );
}

/** Privilegi con usi limitati: quelli della classe e quelli aggiunti a mano. */
function Resources({ entity, entries, onChange }: SheetProps) {
  const [name, setName] = useState("");
  const [max, setMax] = useState(1);
  const [rest, setRest] = useState<RestKind>("lungo");
  const sheet = entity.sheet ?? {};
  const own = sheet.resources ?? [];
  const saveOwn = (resources: CustomResource[], label?: string) => onChange(patchSheet(entity, { resources }), label);

  return (
    <section className="sheetBox">
      <h3>Privilegi e cariche</h3>
      {classResources(entity, entries).map((r) => (
        <div key={r.name} className="resourceRow">
          <span>{r.name} <small>riposo {r.rest === "breve" ? "breve o lungo" : "lungo"}</small></span>
          <Pips label={r.name} max={r.max} spent={sheet.spent?.[r.name] ?? 0} onChange={(spent) => onChange(patchSheet(entity, { spent: { ...sheet.spent, [r.name]: spent } }))} />
        </div>
      ))}
      {own.map((r) => (
        <div key={r.id} className="resourceRow">
          <span>{r.name} <small>riposo {r.rest === "breve" ? "breve o lungo" : "lungo"}</small></span>
          <Pips label={r.name} max={r.max} spent={r.spent} onChange={(spent) => saveOwn(own.map((x) => (x.id === r.id ? { ...x, spent } : x)))} />
          <button type="button" className="btn small" aria-label={`Togli ${r.name}`} onClick={() => saveOwn(own.filter((x) => x.id !== r.id), `togli ${r.name}`)}>×</button>
        </div>
      ))}
      <details className="addResource">
        <summary>Aggiungi un contatore</summary>
        <form onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          saveOwn([...own, { id: crypto.randomUUID(), name: name.trim(), max: Math.max(1, Math.min(99, Math.trunc(max) || 1)), spent: 0, rest }]);
          setName("");
        }}>
          <label>Nome<input value={name} onChange={(e) => setName(e.target.value)} placeholder="Es: cariche della bacchetta" maxLength={60} /></label>
          <label>Usi<input type="number" min={1} max={99} value={max} onChange={(e) => setMax(Number(e.target.value))} /></label>
          <label>Torna con
            <select value={rest} onChange={(e) => setRest(e.target.value as RestKind)}>
              <option value="lungo">Riposo lungo</option>
              <option value="breve">Riposo breve o lungo</option>
            </select>
          </label>
          <button type="submit" className="btn">Aggiungi</button>
        </form>
      </details>
    </section>
  );
}
