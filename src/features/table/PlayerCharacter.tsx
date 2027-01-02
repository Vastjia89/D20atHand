import { useState } from "react";
import { feetToMeters, formatXp, rollD20 } from "../../shared/lib/encounterUtils";
import { useSrd } from "../../shared/srd/useSrd";
import { ABILITY_LABELS, type AbilityKey } from "../../shared/types/dnd";
import { formatCoins } from "../loot/loot";
import { abilityScore, itemLabel, wornGear } from "../roster/magic";
import {
  SKILLS, checkBonus, classLabel, classResources, entriesOf, formatBonus, hitDicePools, levelOf, pactOf, passivePerception, proficiencyOf,
  rollDice, saveBonus, savesOf, skillBonus, slotsOf, spellcasting, weaponAttack, xpOf,
} from "../roster/rules";
import { FeaturesTab } from "../roster/sheet/FeaturesTab";
import type { SheetRoll } from "../roster/sheet/sheet.types";
import type { RosterEntity } from "../roster/types";
import type { PlayerSheet } from "./playerSheet";
import { ItemInfo, SpellInfo } from "./SrdInfo";

const TABS = { scheda: "Scheda", incantesimi: "Incantesimi", zaino: "Zaino", privilegi: "Privilegi" };
type Tab = keyof typeof TABS;
const MODES = { normale: "Normale", vantaggio: "Vantaggio", svantaggio: "Svantaggio" };
type Mode = keyof typeof MODES;
const ABILITY_NAMES: Record<AbilityKey, string> = {
  str: "Forza", dex: "Destrezza", con: "Costituzione", int: "Intelligenza", wis: "Saggezza", cha: "Carisma",
};
const ABILITIES = Object.keys(ABILITY_NAMES) as AbilityKey[];

/** La scheda in sola lettura. I tiri restano sul telefono e non cambiano niente. */
export function PlayerCharacter({ sheet: { character: e, fight } }: { sheet: PlayerSheet }) {
  const [tab, setTab] = useState<Tab>("scheda");
  const [mode, setMode] = useState<Mode>("normale");
  const [roll, setRoll] = useState<SheetRoll | null>(null);
  const { data: classes } = useSrd("classes");
  const entries = entriesOf(e, classes);
  const sheet = e.sheet ?? {};
  const hp = e.hpCurrent ?? e.hpMax;

  const rollCheck = (title: string, bonus: number, isAttack = false) => {
    const dice = mode === "normale" ? [rollD20()] : [rollD20(), rollD20()];
    const kept = mode === "svantaggio" ? Math.min(...dice) : Math.max(...dice);
    setRoll({
      title, total: kept + bonus,
      detail: `d20: ${dice.join(" e ")}${dice.length > 1 ? ` (${mode})` : ""} ${formatBonus(bonus)}`,
      tone: isAttack && kept === 20 ? "critical" : isAttack && kept === 1 ? "failure" : undefined,
    });
  };

  return (
    <article className="characterSheet playerSheet">
      <header className="sheetHeader">
        <div>
          <h1>{e.name}</h1>
          <p>{[sheet.subrace ?? e.race, sheet.multiclass?.length ? classLabel(e) : e.className, `${levelOf(e)}° livello`, sheet.subclass, e.background].filter(Boolean).join(" · ")}</p>
        </div>
      </header>

      <div className="playerVitals">
        <div className="playerVitals__hp">
          <small>Punti ferita</small>
          <strong>{hp}<span> / {e.hpMax}</span></strong>
          {!!sheet.tempHp && <small>+{sheet.tempHp} temporanei</small>}
          <div className="hpBar"><span style={{ width: `${Math.min(100, (hp / Math.max(1, e.hpMax)) * 100)}%` }} className={hp <= e.hpMax / 2 ? "low" : ""} /></div>
        </div>
        <div><small>Classe Armatura</small><strong>{e.ac ?? "—"}</strong></div>
        <button type="button" onClick={() => rollCheck("Iniziativa", e.initiativeBonus ?? 0)}><small>Iniziativa</small><strong>{formatBonus(e.initiativeBonus ?? 0)}</strong></button>
      </div>
      {(!!fight?.conditions.length || !!sheet.exhaustion || sheet.inspiration) && (
        <p className="sheetNotice">{[...(fight?.conditions ?? []), !!sheet.exhaustion && `Indebolimento ${sheet.exhaustion}`, sheet.inspiration && "Hai l'ispirazione"].filter(Boolean).join(" · ")}</p>
      )}

      <div className="sheetTabs">
        <div className="diaryKinds" role="group" aria-label="Parti della scheda">
          {(Object.keys(TABS) as Tab[]).map((t) => <button key={t} type="button" aria-pressed={tab === t} onClick={() => setTab(t)}>{TABS[t]}</button>)}
        </div>
      </div>

      {tab === "scheda" && (
        <>
          <div className="diaryKinds" role="group" aria-label="Tiri di d20">
            {(Object.keys(MODES) as Mode[]).map((m) => <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)}>{MODES[m]}</button>)}
          </div>
          <MainPart e={e} entries={entries} onRoll={rollCheck} onResult={setRoll} />
        </>
      )}
      {tab === "incantesimi" && <SpellsPart e={e} entries={entries} onRoll={rollCheck} />}
      {tab === "zaino" && <GearPart e={e} />}
      {tab === "privilegi" && <FeaturesTab entity={e} entries={entries} />}

      {roll && (
        <div className={`sheetRoll ${roll.tone ?? ""}`} role="status">
          <strong>{roll.total}</strong>
          <span>{roll.title}<small>{roll.detail}</small></span>
          <button type="button" onClick={() => setRoll(null)} aria-label="Chiudi il risultato">×</button>
        </div>
      )}
    </article>
  );
}

type PartProps = { e: RosterEntity; entries: ReturnType<typeof entriesOf> };
type Roll = { onRoll: (title: string, bonus: number, isAttack?: boolean) => void };

/** Quanti usi restano: pieni quelli disponibili. */
const Left = ({ name, max, spent = 0, note }: { name: string; max: number; spent?: number; note?: string }) => (
  <div className="resourceRow"><span>{name}{note && <small> {note}</small>}</span><strong>{Math.max(0, max - spent)} su {max}</strong></div>
);

function MainPart({ e, entries, onRoll, onResult }: PartProps & Roll & { onResult: (roll: SheetRoll) => void }) {
  const { data: equipment } = useSrd("equipment");
  const sheet = e.sheet ?? {};
  const cls = entries[0]?.cls;
  const saves = savesOf(e, cls);
  const resources = [...classResources(e, entries).map((r) => ({ ...r, spent: sheet.spent?.[r.name] ?? 0 })), ...(sheet.resources ?? [])];
  const attacks = wornGear(e, equipment ?? []).flatMap((weapon) => {
    const attack = weaponAttack(e, weapon);
    return attack ? [{ weapon, attack }] : [];
  });
  const damage = (name: string, dice: string, bonus: number, type: string, isCritical = false) => onResult({
    title: `${name}, danni`, total: Math.max(0, rollDice(dice, isCritical) + bonus),
    detail: `${isCritical ? "critico, " : ""}${dice}${bonus ? ` ${formatBonus(bonus)}` : ""} ${type}`, tone: isCritical ? "critical" : undefined,
  });

  return (
    <div className="sheetColumns">
      {attacks.length > 0 && (
        <section className="sheetBox">
          <h2>Attacchi</h2>
          <ul className="attackList">
            {attacks.map(({ weapon, attack: a }) => (
              <li key={weapon.itemId}>
                <strong>{weapon.name}</strong>
                <div className="abilityButtons">
                  <button type="button" className="btn" aria-label={`${weapon.name}, per colpire`} onClick={() => onRoll(`${weapon.name}, per colpire`, a.attack, true)}>{formatBonus(a.attack)}</button>
                  <button type="button" className="hpAction damage" onClick={() => damage(weapon.name, a.dice, a.bonus, a.type)}>{a.dice}{a.bonus ? ` ${formatBonus(a.bonus)}` : ""} {a.type}</button>
                  {a.versatile && <button type="button" className="hpAction damage" onClick={() => damage(weapon.name, a.versatile!, a.bonus, a.type)}>{a.versatile} a due mani</button>}
                  <button type="button" className="hpAction" onClick={() => damage(weapon.name, a.dice, a.bonus, a.type, true)}>Critico</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="sheetBox wide">
        <h2>Caratteristiche <small>tocca per tirare</small></h2>
        <div className="abilityCards">
          {ABILITIES.map((k) => (
            <div key={k}>
              <button type="button" aria-label={`Prova di ${ABILITY_NAMES[k]}`} onClick={() => onRoll(`Prova di ${ABILITY_NAMES[k]}`, checkBonus(e, k))}><small>{ABILITY_LABELS[k]} {abilityScore(e, k)}</small><strong>{formatBonus(checkBonus(e, k))}</strong></button>
              <button type="button" className={saves.includes(k) ? "proficient" : ""} aria-label={`Tiro salvezza su ${ABILITY_NAMES[k]}`} onClick={() => onRoll(`Tiro salvezza su ${ABILITY_NAMES[k]}`, saveBonus(e, k, cls))}><small>TS</small> {formatBonus(saveBonus(e, k, cls))}</button>
            </div>
          ))}
        </div>
      </section>
      <section className="sheetBox wide">
        <h2>Abilità</h2>
        <div className="skillGrid">
          {SKILLS.map(({ name, ability }) => (
            <button key={name} type="button" className={sheet.skills?.[name] ? "proficient" : ""} onClick={() => onRoll(name, skillBonus(e, name))}>
              <span>{name} <small>{ABILITY_LABELS[ability]}{sheet.skills?.[name] === 2 && " · maestria"}</small></span><strong>{formatBonus(skillBonus(e, name))}</strong>
            </button>
          ))}
        </div>
      </section>
      <section className="sheetBox">
        <h2>Usi rimasti</h2>
        {hitDicePools(e, entries).map((p) => <Left key={p.die} name={`Dadi Vita d${p.die}`} max={p.max} spent={p.spent} />)}
        {resources.map((r) => <Left key={r.name} name={r.name} max={r.max} spent={r.spent} note={`riposo ${r.rest === "breve" ? "breve o lungo" : "lungo"}`} />)}
      </section>
      <section className="sheetBox">
        <h2>Altri dati</h2>
        <dl className="sheetFacts">
          {([
            ["Percezione passiva", passivePerception(e)], ["Bonus di competenza", formatBonus(proficiencyOf(e))], ["Velocità", feetToMeters(e.speed?.walk ?? 30)],
            ["Punti esperienza", formatXp(xpOf(e))], ["Allineamento", e.alignment], ["Linguaggi", sheet.languages], ["Armature", cls?.armor], ["Armi", cls?.weapons],
            ["Strumenti e altro", [cls && cls.tools !== "Nessuno" && cls.tools, sheet.proficiencies].filter(Boolean).join(", ")],
          ] as Array<[string, string | number | undefined]>).filter(([, v]) => v !== undefined && v !== "").map(([label, v]) => <div key={label}><dt>{label}</dt><dd>{v}</dd></div>)}
        </dl>
      </section>
    </div>
  );
}

function SpellsPart({ e, entries, onRoll }: PartProps & Roll) {
  const { data: spells } = useSrd("spells");
  const sheet = e.sheet ?? {};
  const slots = slotsOf(entries);
  const pact = pactOf(entries);
  const casters = entries.flatMap((x) => {
    const casting = spellcasting(e, x.cls);
    return casting ? [{ name: x.cls.name, ...casting }] : [];
  });
  const known = (sheet.spells ?? []).flatMap((k) => {
    const spell = spells?.find((s) => s.id === k.id);
    return spell ? [{ ...k, spell }] : [];
  });
  if (casters.length === 0 && known.length === 0) return <p className="emptyState">{spells ? "Questo personaggio non ha incantesimi." : "Carico gli incantesimi..."}</p>;

  return (
    <div className="sheetColumns">
      <section className="sheetBox wide">
        <h2>Lanciare incantesimi</h2>
        {casters.map((c) => (
          <div key={c.name} className="sheetStats">
            <div><small>{casters.length > 1 ? `${c.name}, CD` : "CD tiro salvezza"}</small><strong>{c.dc}</strong></div>
            <button type="button" onClick={() => onRoll("Attacco con incantesimo", c.attack, true)}><small>Attacco</small><strong>{formatBonus(c.attack)}</strong></button>
          </div>
        ))}
        {pact && <Left name={`Slot del patto di ${pact.level}° livello`} max={pact.count} spent={sheet.pactSpent} />}
        {slots.map((max, i) => max > 0 && <Left key={i} name={`Slot di ${i + 1}° livello`} max={max} spent={sheet.slotsSpent?.[i]} />)}
      </section>
      {Array.from({ length: 10 }, (_, level) => {
        const list = known.filter((k) => k.spell.level === level).sort((a, b) => a.spell.name.localeCompare(b.spell.name, "it"));
        return list.length > 0 && (
          <section key={level} className="sheetBox wide">
            <h2>{level ? `${level}° livello` : "Trucchetti"}</h2>
            <div className="featureList">
              {list.map(({ spell, prepared, always, className }) => (
                <details key={`${spell.id}/${className ?? ""}`}>
                  <summary>{spell.name}<small>{[level > 0 && (prepared || always) && "preparato", spell.castingTime, spell.concentration && "concentrazione", spell.ritual && "rituale"].filter(Boolean).join(" · ")}</small></summary>
                  <SpellInfo spell={spell} />
                </details>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function GearPart({ e }: { e: RosterEntity }) {
  const { data: equipment } = useSrd("equipment");
  const { data: magic } = useSrd("magic-items");
  const items = e.sheet?.items ?? [];
  return (
    <div className="sheetColumns">
      <section className="sheetBox wide"><h2>Monete</h2><p>{formatCoins(e.sheet?.coins ?? {}) || "Nessuna"}</p></section>
      <section className="sheetBox wide">
        <h2>Zaino</h2>
        {items.length === 0 && <p className="muted">Vuoto.</p>}
        <div className="featureList">
          {items.map((item) => {
            const gear = item.srd?.file === "equipment" ? equipment?.find((g) => g.id === item.srd?.id) : undefined;
            const wonder = item.srd?.file === "magic-items" ? magic?.find((m) => m.id === item.srd?.id) : undefined;
            return (
              <details key={item.id}>
                <summary>{itemLabel(item, equipment ?? [])}{item.quantity > 1 && ` ×${item.quantity}`}<small>{[item.equipped && "in uso", item.attuned && "in sintonia"].filter(Boolean).join(" · ")}</small></summary>
                <ItemInfo gear={gear} wonder={wonder} />
              </details>
            );
          })}
        </div>
      </section>
    </div>
  );
}
