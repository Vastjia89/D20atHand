import { abilityModifier } from "../../shared/lib/encounterUtils";
import { canUseAsMulticlass, canUseEquipment, matchClass } from "../../shared/srd/classes";
import type { CharacterClass, Equipment } from "../../shared/srd/types";
import type { AbilityKey } from "../../shared/types/dnd";
import { abilityScore, magicOf, wornGear, type WornGear } from "./magic";
import type { CharacterSheet, RestKind, RosterEntity } from "./types";

/** Regole della scheda, prese dallo SRD 5.1 in italiano. Qui non si tirano dadi e non si salva niente. */

export const SKILLS: Array<{ name: string; ability: AbilityKey }> = [
  { name: "Acrobazia", ability: "dex" },
  { name: "Addestrare Animali", ability: "wis" },
  { name: "Arcano", ability: "int" },
  { name: "Atletica", ability: "str" },
  { name: "Furtività", ability: "dex" },
  { name: "Indagare", ability: "int" },
  { name: "Inganno", ability: "cha" },
  { name: "Intimidire", ability: "cha" },
  { name: "Intrattenere", ability: "cha" },
  { name: "Intuizione", ability: "wis" },
  { name: "Medicina", ability: "wis" },
  { name: "Natura", ability: "int" },
  { name: "Percezione", ability: "wis" },
  { name: "Persuasione", ability: "cha" },
  { name: "Rapidità di Mano", ability: "dex" },
  { name: "Religione", ability: "int" },
  { name: "Sopravvivenza", ability: "wis" },
  { name: "Storia", ability: "int" },
];

/** Punti esperienza per arrivare a ogni livello, dal 1° al 20°. */
export const XP_FOR_LEVEL = [
  0, 300, 900, 2700, 6500, 14000, 23000, 34000, 48000, 64000,
  85000, 100000, 120000, 140000, 165000, 195000, 225000, 265000, 305000, 355000,
];
export const MAX_LEVEL = 20;
export const MAX_ATTUNED = 3;

/** Linguaggi che ogni razza conosce. */
export const RACE_LANGUAGES: Record<string, string> = {
  Dragonide: "Comune, Draconico",
  Elfo: "Comune, Elfico",
  Gnomo: "Comune, Gnomesco",
  Halfling: "Comune, Halfling",
  Mezzelfo: "Comune, Elfico, uno a scelta",
  Mezzorco: "Comune, Orchesco",
  Nano: "Comune, Nanico",
  Tiefling: "Comune, Infernale",
  Umano: "Comune, uno a scelta",
};

/** Armi in cui la razza o la sottorazza dà competenza. */
const RACE_WEAPONS: Record<string, string[]> = {
  "Elfo alto": ["spada-corta", "spada-lunga", "arco-corto", "arco-lungo"],
  Nano: ["ascia", "ascia-da-battaglia", "martello-da-guerra", "martello-leggero"],
};

export const levelOf = (e: RosterEntity) => Math.min(MAX_LEVEL, Math.max(1, e.level ?? 1));
export const proficiencyBonus = (level: number) => 2 + Math.floor((level - 1) / 4);
export const formatBonus = (n: number) => (n >= 0 ? `+${n}` : `−${-n}`);
export const patchSheet = (e: RosterEntity, patch: Partial<CharacterSheet>): RosterEntity =>
  ({ ...e, sheet: { ...e.sheet, ...patch } });

/** Modificatore con gli oggetti magici in uso. */
const mod = (e: RosterEntity, ability: AbilityKey) => abilityModifier(abilityScore(e, ability));
/** Bonus di competenza: conta il livello totale, più la pietra di Ioun della maestria. */
export const proficiencyOf = (e: RosterEntity) => proficiencyBonus(levelOf(e)) + magicOf(e).proficiency;

// ---- Classi ----

export type ClassEntry = { cls: CharacterClass; level: number; subclass?: string };

/** Le classi del personaggio con i loro livelli, dalla prima presa. Una classe non ufficiale resta fuori. */
export function classLevels(e: RosterEntity): Array<{ name: string; level: number; subclass?: string }> {
  const others = e.sheet?.multiclass ?? [];
  const main = Math.max(1, levelOf(e) - others.reduce((sum, m) => sum + m.level, 0));
  return [{ className: e.className, level: main, subclass: e.sheet?.subclass }, ...others].flatMap((m) => {
    const name = matchClass(m.className);
    return name ? [{ name, level: Math.min(MAX_LEVEL, m.level), subclass: m.subclass }] : [];
  });
}

/** Rimette in ordine le classi: niente doppioni, almeno un livello ciascuna e al massimo 20 in tutto. */
export function tidyClasses(e: RosterEntity): RosterEntity {
  const main = matchClass(e.className);
  const wanted = (e.sheet?.multiclass ?? []).filter((m, i, all) => main && m.className && m.className !== main && all.findIndex((x) => x.className === m.className) === i);
  if (!e.sheet?.multiclass) return e;
  let used = 0;
  const multiclass = wanted.map((m, i) => {
    const level = Math.max(1, Math.min(Math.trunc(m.level) || 1, MAX_LEVEL - 1 - used - (wanted.length - 1 - i)));
    used += level;
    return { ...m, level };
  });
  return patchSheet({ ...e, level: Math.max(levelOf(e), used + 1) }, { multiclass: multiclass.length ? multiclass : undefined });
}

export const entriesOf = (e: RosterEntity, classes: CharacterClass[] | null): ClassEntry[] =>
  classLevels(e).flatMap(({ name, level, subclass }) => {
    const cls = classes?.find((c) => c.name === name);
    return cls ? [{ cls, level, subclass }] : [];
  });

/** "Mago", oppure "Guerriero 3 / Mago 2" per un multiclasse. */
export const classLabel = (e: RosterEntity) =>
  e.sheet?.multiclass?.length ? classLevels(e).map((c) => `${c.name} ${c.level}`).join(" / ") : e.className ?? "";

const levelIn = (e: RosterEntity, className: string) => classLevels(e).find((c) => c.name === className)?.level ?? 0;

/** La prima classe del personaggio, se la riconosciamo. */
export function classOf(e: RosterEntity, classes: CharacterClass[] | null): CharacterClass | undefined {
  const name = matchClass(e.className);
  return name ? classes?.find((c) => c.name === name) : undefined;
}

const hasSubclassFeature = (e: RosterEntity, className: string, subclass: string, level: number) =>
  classLevels(e).some((c) => c.name === className && c.subclass === subclass && c.level >= level);

/** I tiri salvezza competenti vengono solo dalla prima classe. */
export const savesOf = (e: RosterEntity, cls?: CharacterClass): AbilityKey[] => e.sheet?.saves ?? cls?.saves ?? [];

export function saveBonus(e: RosterEntity, ability: AbilityKey, cls?: CharacterClass): number {
  return mod(e, ability) + (savesOf(e, cls).includes(ability) ? proficiencyOf(e) : 0) + magicOf(e).saves;
}

/** Bonus a una prova senza competenza: Factotum (bardo) e Atleta Straordinario (campione). */
function halfProficiency(e: RosterEntity, ability: AbilityKey): number {
  const bonus = proficiencyOf(e);
  if (hasSubclassFeature(e, "Guerriero", "Campione", 7) && ["str", "dex", "con"].includes(ability)) return Math.ceil(bonus / 2);
  return levelIn(e, "Bardo") >= 2 ? Math.floor(bonus / 2) : 0;
}

export const checkBonus = (e: RosterEntity, ability: AbilityKey) =>
  mod(e, ability) + halfProficiency(e, ability) + magicOf(e).checks;

export function skillBonus(e: RosterEntity, skill: string): number {
  const ability = SKILLS.find((s) => s.name === skill)?.ability;
  if (!ability) return 0;
  const rank = e.sheet?.skills?.[skill];
  return rank ? mod(e, ability) + proficiencyOf(e) * rank + magicOf(e).checks : checkBonus(e, ability);
}

export const passivePerception = (e: RosterEntity) => 10 + skillBonus(e, "Percezione");

export function spellcasting(e: RosterEntity, cls?: CharacterClass) {
  if (!cls?.spellAbility) return null;
  const base = mod(e, cls.spellAbility) + proficiencyOf(e);
  const magic = magicOf(e);
  return { ability: cls.spellAbility, attack: base + magic.spellAttack, dc: 8 + base + magic.spellDc };
}

// ---- Slot e incantesimi ----

/** Tabella "Incantatore multiclasse" dello SRD 5.1. */
const MULTICLASS_SLOTS = [
  "2", "3", "42", "43", "432", "433", "4331", "4332", "43331", "43332",
  "433321", "433321", "4333211", "4333211", "43332111", "43332111", "433321111", "433331111", "433332111", "433332211",
].map((row) => Array.from({ length: 9 }, (_, i) => Number(row[i] ?? 0)));

const hasSlots = ({ cls, level }: ClassEntry) => !!cls.levels[level - 1].slots?.some(Boolean);

/** Slot disponibili dal 1° al 9° livello di incantesimo. Con più classi da incantatore i livelli si sommano. */
export function slotsOf(entries: ClassEntry[]): number[] {
  const casters = entries.filter(hasSlots);
  if (casters.length === 0) return [];
  if (casters.length === 1) return casters[0].cls.levels[casters[0].level - 1].slots ?? [];
  const total = casters.reduce((sum, c) => sum + (["Paladino", "Ranger"].includes(c.cls.name) ? Math.floor(c.level / 2) : c.level), 0);
  return MULTICLASS_SLOTS[Math.min(MAX_LEVEL, total) - 1];
}

/** Slot della Magia del Patto: tutti dello stesso livello, tornano anche con un riposo breve. */
export function pactOf(entries: ClassEntry[]): { count: number; level: number } | null {
  for (const { cls, level } of entries) {
    const values = cls.levels[level - 1].values;
    const count = parseInt(values?.["Slot incantesimo"] ?? "", 10);
    if (count) return { count, level: parseInt(values?.["Livello di slot"] ?? "", 10) };
  }
  return null;
}

const PREPARED: Record<string, (level: number) => number> = {
  Chierico: (level) => level,
  Druido: (level) => level,
  Mago: (level) => level,
  Paladino: (level) => Math.floor(level / 2),
};

/** Quanti incantesimi può preparare con una classe, o null se quella classe non li prepara. */
export function preparedLimit(e: RosterEntity, entry: ClassEntry): number | null {
  const { cls, level } = entry;
  const fromLevel = PREPARED[cls.name];
  if (!fromLevel || !cls.spellAbility || !hasSlots(entry)) return null;
  return Math.max(1, mod(e, cls.spellAbility) + fromLevel(level));
}

export type Slot = { level: number; isPact: boolean };

/** Slot ancora liberi con cui può lanciare un incantesimo. Quelli del patto valgono anche per le altre classi. */
export function castOptions(e: RosterEntity, entries: ClassEntry[], spellLevel: number): Slot[] {
  const pact = pactOf(entries);
  const options = slotsOf(entries).flatMap((max, i) =>
    (i + 1 >= spellLevel && (e.sheet?.slotsSpent?.[i] ?? 0) < max ? [{ level: i + 1, isPact: false }] : []));
  if (pact && pact.level >= spellLevel && (e.sheet?.pactSpent ?? 0) < pact.count) options.push({ level: pact.level, isPact: true });
  return options.sort((a, b) => a.level - b.level);
}

export function spendSlot(e: RosterEntity, entries: ClassEntry[], slot: Slot): RosterEntity {
  if (slot.isPact) return patchSheet(e, { pactSpent: (e.sheet?.pactSpent ?? 0) + 1 });
  const spent = slotsOf(entries).map((_, i) => (e.sheet?.slotsSpent?.[i] ?? 0) + (i + 1 === slot.level ? 1 : 0));
  return patchSheet(e, { slotsSpent: spent });
}

// ---- Privilegi con usi limitati ----

export type ClassResource = { name: string; max: number; rest: RestKind };

/** Privilegi a usi limitati delle sue classi. Se due classi danno lo stesso privilegio vale il numero più alto. */
export function classResources(e: RosterEntity, entries: ClassEntry[]): ClassResource[] {
  const list: ClassResource[] = [];
  for (const r of entries.flatMap((entry) => resourcesOf(e, entry))) {
    const same = list.find((x) => x.name === r.name);
    if (same) same.max = Math.max(same.max, r.max);
    else list.push(r);
  }
  return list;
}

function resourcesOf(e: RosterEntity, { cls, level }: ClassEntry): ClassResource[] {
  const values = cls.levels[level - 1].values ?? {};
  const cha = mod(e, "cha");
  const list: Array<[string, number, RestKind]> = {
    Barbaro: [["Ira", parseInt(values.Ira, 10), "lungo"]],
    Bardo: [["Ispirazione Bardica", Math.max(1, cha), level >= 5 ? "breve" : "lungo"]],
    Chierico: [["Incanalare Divinità", level >= 18 ? 3 : level >= 6 ? 2 : level >= 2 ? 1 : 0, "breve"]],
    Druido: [["Forma Selvatica", level >= 2 && level < 20 ? 2 : 0, "breve"]],
    Guerriero: [
      ["Recuperare Energie", 1, "breve"],
      ["Azione Impetuosa", level >= 17 ? 2 : level >= 2 ? 1 : 0, "breve"],
      ["Indomabile", level >= 17 ? 3 : level >= 13 ? 2 : level >= 9 ? 1 : 0, "lungo"],
    ],
    Ladro: [["Colpo di Fortuna", level >= 20 ? 1 : 0, "breve"]],
    Mago: [["Recupero Arcano", 1, "lungo"]],
    Monaco: [["Punti Ki", parseInt(values["Punti Ki"], 10), "breve"]],
    Paladino: [
      ["Percezione del Divino", 1 + Math.max(0, cha), "lungo"],
      ["Imposizione delle Mani", 5 * level, "lungo"],
      ["Incanalare Divinità", level >= 3 ? 1 : 0, "breve"],
      ["Tocco Purificatore", level >= 14 ? Math.max(1, cha) : 0, "lungo"],
    ],
    Stregone: [["Punti stregoneria", parseInt(values["Punti stregoneria"], 10), "lungo"]],
    Warlock: [[11, 6], [13, 7], [15, 8], [17, 9]].map(([from, spell]) =>
      [`Arcanum Mistico (${spell}° livello)`, level >= from ? 1 : 0, "lungo"]),
  }[cls.name] as Array<[string, number, RestKind]> | undefined ?? [];
  return list.filter(([, max]) => max > 0).map(([name, max, rest]) => ({ name, max, rest }));
}

// ---- Punti ferita ----

/** Punti ferita in più salendo in una classe: Robustezza nanica sempre, Resilienza draconica per i livelli da stregone. */
export const extraHpPerLevel = (e: RosterEntity, className = matchClass(e.className)): number =>
  (e.sheet?.subrace === "Nano delle colline" ? 1 : 0) +
  (className === "Stregone" && hasSubclassFeature(e, "Stregone", "Discendenza draconica", 1) ? 1 : 0);

/** Valore fisso del Dado Vita: la media arrotondata per eccesso. */
export const averageHitDie = (cls: CharacterClass) => cls.hitDie / 2 + 1;

/** Massimo dei punti ferita usando sempre il valore fisso, senza oggetti magici. */
export function suggestedHp(e: RosterEntity, entries: ClassEntry[]): number {
  const con = abilityModifier(e.abilities.con);
  return Math.max(1, entries.reduce((sum, { cls, level }, i) => {
    const perLevel = averageHitDie(cls) + con + extraHpPerLevel(e, cls.name);
    // Il massimo del dado si prende solo al 1° livello del personaggio
    return sum + level * perLevel + (i === 0 ? cls.hitDie - averageHitDie(cls) : 0);
  }, 0));
}

export type HitDicePool = { die: number; max: number; spent: number };

/** Riserva di Dadi Vita, divisa per tipo di dado. La prima è quella della prima classe. */
export function hitDicePools(e: RosterEntity, entries: ClassEntry[]): HitDicePool[] {
  const pools: HitDicePool[] = [];
  for (const { cls, level } of entries) {
    const same = pools.find((p) => p.die === cls.hitDie);
    if (same) same.max += level;
    else pools.push({ die: cls.hitDie, max: level, spent: pools.length ? e.sheet?.otherDiceSpent?.[cls.hitDie] ?? 0 : e.sheet?.hitDiceSpent ?? 0 });
  }
  return pools.map((p) => ({ ...p, spent: Math.min(p.max, p.spent) }));
}

/** Segna i Dadi Vita spesi di un tipo. */
export function setHitDice(e: RosterEntity, entries: ClassEntry[], die: number, spent: number): RosterEntity {
  return entries[0]?.cls.hitDie === die || entries.length === 0
    ? patchSheet(e, { hitDiceSpent: spent })
    : patchSheet(e, { otherDiceSpent: { ...e.sheet?.otherDiceSpent, [die]: spent } });
}

/** Danni: prima si consumano i punti ferita temporanei. */
export function takeDamage(e: RosterEntity, amount: number): RosterEntity {
  const temp = e.sheet?.tempHp ?? 0;
  const absorbed = Math.min(temp, amount);
  const hpCurrent = Math.max(0, (e.hpCurrent ?? e.hpMax) - (amount - absorbed));
  return patchSheet({ ...e, hpCurrent }, { tempHp: temp - absorbed });
}

/** Con 4 livelli di indebolimento il massimo dei punti ferita è dimezzato. */
export const hpLimit = (e: RosterEntity) => ((e.sheet?.exhaustion ?? 0) >= 4 ? Math.floor(e.hpMax / 2) : e.hpMax);

export const healTo = (e: RosterEntity, amount: number): RosterEntity =>
  ({ ...e, hpCurrent: Math.min(hpLimit(e), (e.hpCurrent ?? e.hpMax) + amount) });

// ---- Riposi ----

const freshSlots = { slotsSpent: [], pactSpent: 0 };

/** Riposo breve: punti ferita dai Dadi Vita spesi, slot del patto e privilegi che tornano. `dice` è per tipo di dado. */
export function shortRest(e: RosterEntity, entries: ClassEntry[], dice: Record<number, number>, hpGained: number): RosterEntity {
  const spent = { ...e.sheet?.spent };
  for (const r of classResources(e, entries)) if (r.rest === "breve") delete spent[r.name];
  // Ripristino Stregonesco: 4 punti stregoneria a ogni riposo breve
  if (levelIn(e, "Stregone") >= 20) spent["Punti stregoneria"] = Math.max(0, (spent["Punti stregoneria"] ?? 0) - 4);
  let next = healTo(e, hpGained);
  for (const pool of hitDicePools(e, entries)) {
    if (dice[pool.die]) next = setHitDice(next, entries, pool.die, Math.min(pool.max, pool.spent + dice[pool.die]));
  }
  return patchSheet(next, {
    spent,
    pactSpent: 0,
    resources: e.sheet?.resources?.map((r) => (r.rest === "breve" ? { ...r, spent: 0 } : r)),
  });
}

/** Serve almeno 1 punto ferita per avere i benefici di un riposo lungo. */
export const canLongRest = (e: RosterEntity) => (e.hpCurrent ?? e.hpMax) >= 1;

/** Riposo lungo. L'indebolimento cala di 1 solo se il personaggio ha anche mangiato e bevuto. */
export function longRest(e: RosterEntity, hasEaten: boolean, entries: ClassEntry[] = []): RosterEntity {
  if (!canLongRest(e)) return e;
  let regained = Math.max(1, Math.floor(levelOf(e) / 2));
  let rested = patchSheet(e, {
    ...freshSlots,
    spent: {},
    tempHp: 0,
    exhaustion: Math.max(0, (e.sheet?.exhaustion ?? 0) - (hasEaten ? 1 : 0)),
    resources: e.sheet?.resources?.map((r) => ({ ...r, spent: 0 })),
  });
  // Con dadi diversi tornano prima i più grandi; dalla scheda si può correggere
  const pools = entries.length ? hitDicePools(e, entries) : [{ die: 0, max: levelOf(e), spent: e.sheet?.hitDiceSpent ?? 0 }];
  for (const pool of pools.sort((a, b) => b.die - a.die)) {
    const back = Math.min(regained, pool.spent);
    regained -= back;
    rested = setHitDice(rested, entries, pool.die, pool.spent - back);
  }
  return { ...rested, hpCurrent: hpLimit(rested) };
}

// ---- Esperienza e livelli ----

/** Mai sotto la soglia del livello: chi è salito senza segnare i PE parte da lì. */
export const xpOf = (e: RosterEntity) => Math.max(e.sheet?.xp ?? 0, XP_FOR_LEVEL[levelOf(e) - 1]);
/** Punti esperienza del prossimo livello, o null al 20°. */
export const nextLevelXp = (e: RosterEntity): number | null => XP_FOR_LEVEL[levelOf(e)] ?? null;

export function canLevelUp(e: RosterEntity): boolean {
  const next = nextLevelXp(e);
  return next !== null && xpOf(e) >= next;
}

export const isAbilityIncrease = (cls: CharacterClass | undefined, level: number) =>
  !!cls?.levels[level - 1].features.some((f) => /^Aumento dei punteggi/i.test(f));

export type AbilityRaise = Partial<Record<AbilityKey, number>>;

/** Punti ferita guadagnati: Dado Vita + Costituzione, e +1 per livello già acquisito se il modificatore cresce. */
export function levelUpHp(e: RosterEntity, die: number, raise: AbilityRaise = {}, className?: string): number {
  const before = abilityModifier(e.abilities.con);
  const after = abilityModifier(Math.min(20, e.abilities.con + (raise.con ?? 0)));
  return die + after + extraHpPerLevel(e, className) + (after - before) * levelOf(e);
}

/** Aggiunge un livello alla classe scelta; senza nome sale la prima. */
function addClassLevel(e: RosterEntity, className?: string): RosterEntity {
  const others = e.sheet?.multiclass ?? [];
  const next = { ...e, level: levelOf(e) + 1 };
  if (!className || className === matchClass(e.className)) return next;
  const isKnown = others.some((m) => m.className === className);
  return patchSheet(next, {
    multiclass: isKnown ? others.map((m) => (m.className === className ? { ...m, level: m.level + 1 } : m)) : [...others, { className, level: 1 }],
  });
}

/** Passa al livello successivo. `hpGain` è già il totale da aggiungere al massimo dei punti ferita. */
export function levelUp(e: RosterEntity, hpGain: number, raise: AbilityRaise = {}, className?: string): RosterEntity {
  if (levelOf(e) >= MAX_LEVEL) return e;
  const abilities = { ...e.abilities };
  for (const [key, plus] of Object.entries(raise) as Array<[AbilityKey, number]>) {
    abilities[key] = Math.max(abilities[key], Math.min(20, abilities[key] + plus));
  }
  const hpMax = Math.max(1, e.hpMax + hpGain);
  const wasFull = (e.hpCurrent ?? e.hpMax) >= e.hpMax;
  return syncMagic({
    ...addClassLevel(e, className),
    abilities,
    hpMax,
    hpCurrent: wasFull ? hpMax : Math.min(hpMax, e.hpCurrent ?? hpMax),
    initiativeBonus: (e.initiativeBonus ?? 0) + abilityModifier(abilities.dex) - abilityModifier(e.abilities.dex),
  });
}

// ---- Oggetti magici in uso ----

/**
 * Porta punti ferita massimi e iniziativa in pari con gli oggetti in uso.
 * Ricorda quanto ha aggiunto, così togliendo l'oggetto torna tutto come prima.
 */
export function syncMagic(e: RosterEntity): RosterEntity {
  const magic = magicOf(e);
  const applied = e.sheet?.fromMagic ?? { hp: 0, initiative: 0 };
  const hp = (mod(e, "con") - abilityModifier(e.abilities.con) + magic.hpPerLevel) * levelOf(e);
  const initiative = mod(e, "dex") - abilityModifier(e.abilities.dex) + magic.checks;
  if (hp === applied.hp && initiative === applied.initiative) return e;
  const hpMax = Math.max(1, e.hpMax + hp - applied.hp);
  const current = e.hpCurrent ?? e.hpMax;
  return patchSheet({
    ...e,
    hpMax,
    hpCurrent: current >= e.hpMax ? hpMax : Math.min(hpMax, current),
    initiativeBonus: (e.initiativeBonus ?? 0) + initiative - applied.initiative,
  }, { fromMagic: { hp, initiative } });
}

/** Dopo un cambio di equipaggiamento. La CA segue solo se prima era quella calcolata: un valore scritto a mano resta. */
export function changeGear(before: RosterEntity, after: RosterEntity, equipment: Equipment[]): RosterEntity {
  const next = syncMagic(after);
  const wasAutomatic = before.ac === armorClass(before, wornGear(before, equipment));
  return wasAutomatic ? { ...next, ac: armorClass(next, wornGear(next, equipment)) } : next;
}

// ---- Equipaggiamento ----

/** Classe Armatura con ciò che indossa. `gear` viene da `wornGear`, o direttamente dal compendio. */
export function armorClass(e: RosterEntity, gear: WornGear[]): number {
  const dex = mod(e, "dex");
  const magic = magicOf(e);
  const shields = gear.filter((g) => g.category === "Scudi").map((g) => 2 + (g.magic ?? 0));
  const shield = Math.max(0, ...shields) + magic.ac;
  const armors = gear.filter((g) => g.category.startsWith("Armature")).map((g) => {
    const [, base, plus, max] = /^(\d+)( \+ modificatore di Des)?(?: \(max (\d+)\))?/.exec(g.armorClass ?? "") ?? [];
    return Number(base ?? 10) + (g.magic ?? 0) + (plus ? Math.min(dex, max ? Number(max) : dex) : 0);
  });
  if (armors.length > 0) return Math.max(...armors) + shield + (e.sheet?.fightingStyle === "Difesa" ? 1 : 0);
  const options = [10 + dex];
  // Difesa Senza Armatura si ottiene una volta sola: vale quella della classe presa prima
  const unarmored = classLevels(e).find((c) => c.name === "Barbaro" || c.name === "Monaco")?.name;
  if (unarmored === "Barbaro") options.push(10 + dex + mod(e, "con"));
  if (unarmored === "Monaco" && shields.length === 0) options.push(10 + dex + mod(e, "wis"));
  if (hasSubclassFeature(e, "Stregone", "Discendenza draconica", 1)) options.push(13 + dex);
  if (magic.baseAc) options.push(magic.baseAc + dex);
  return Math.max(...options) + shield + (shields.length === 0 ? magic.acUnarmored : 0);
}

/** Competenza in un'arma: tutta quella della prima classe, quella ridotta delle altre, la razza e i bracciali dell'arciere. */
function isProficientWith(e: RosterEntity, weapon: Equipment, isBow: boolean): boolean {
  const [main, ...others] = [matchClass(e.className), ...(e.sheet?.multiclass ?? []).map((m) => matchClass(m.className))];
  return canUseEquipment(main ?? "", weapon) || others.some((name) => !!name && canUseAsMulticlass(name, weapon)) ||
    [e.race, e.sheet?.subrace].some((r) => RACE_WEAPONS[r ?? ""]?.includes(weapon.id)) ||
    (isBow && magicOf(e).bows > 0);
}

export type WeaponAttack = { attack: number; dice: string; bonus: number; type: string; versatile?: string; isProficient: boolean };

/** Tiro per colpire e danni di un'arma del compendio, o null se non ha un danno. */
export function weaponAttack(e: RosterEntity, weapon: WornGear): WeaponAttack | null {
  const [, dice, type] = /^(\d+(?:d\d+)?) (.+)$/.exec(weapon.damage ?? "") ?? [];
  if (!dice || !weapon.category.startsWith("Armi")) return null;
  const str = mod(e, "str");
  const dex = mod(e, "dex");
  const properties = weapon.properties ?? "";
  const isMelee = weapon.category.startsWith("Armi da mischia");
  const isBow = weapon.id === "arco-corto" || weapon.id === "arco-lungo";
  const isMonkWeapon = levelIn(e, "Monaco") > 0 && (weapon.id === "spada-corta" ||
    (isMelee && weapon.category.endsWith("semplici") && !/Due mani|Pesante/.test(properties)));
  const modifier = /Accurata/.test(properties) || isMonkWeapon ? Math.max(str, dex) : isMelee ? str : dex;
  const isProficient = isProficientWith(e, weapon, isBow);
  const magic = weapon.magic ?? 0;
  return {
    attack: modifier + (isProficient ? proficiencyOf(e) : 0) + (!isMelee && e.sheet?.fightingStyle === "Tiro" ? 2 : 0) + magic,
    dice, bonus: modifier + magic + (isBow ? magicOf(e).bows : 0), type, isProficient,
    versatile: /Versatile \((\d+d\d+)\)/.exec(properties)?.[1],
  };
}

/** Peso trasportabile in kg: Forza × 7,5. */
export const carryingCapacity = (e: RosterEntity) => abilityScore(e, "str") * 7.5;
export const weightOf = (item: Pick<Equipment, "weight">) => parseFloat((item.weight ?? "0").replace(",", ".")) || 0;
export const formatKg = (kg: number) => `${String(Math.round(kg * 100) / 100).replace(".", ",")} kg`;

/** Tira "2d6"; un numero semplice vale se stesso. Con `isCritical` i dadi raddoppiano. */
export function rollDice(dice: string, isCritical = false): number {
  const [, count, sides] = /^(\d+)d(\d+)$/.exec(dice) ?? [];
  if (!count) return Number(dice) || 0;
  let total = 0;
  for (let i = 0; i < Number(count) * (isCritical ? 2 : 1); i++) total += 1 + Math.floor(Math.random() * Number(sides));
  return total;
}
