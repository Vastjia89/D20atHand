import { newId } from "../../../shared/lib/newId";
import { abilityModifier } from "../../../shared/lib/encounterUtils";
import { normalizeText } from "../../../shared/srd/srd";
import type { CharacterClass, Equipment, Race, Spell } from "../../../shared/srd/types";
import { ABILITY_LABELS, type AbilityKey, type AbilityScores } from "../../../shared/types/dnd";
import { RACE_LANGUAGES, SKILLS, armorClass, preparedLimit, suggestedHp, weaponAttack } from "../rules";
import type { RosterEntity, SheetItem, SkillRank } from "../types";
import { GEAR_GROUPS, STARTING_GEAR, parsePart } from "./gear";

/** Creazione di un personaggio di 1° livello, nell'ordine del regolamento. */
export const ABILITIES = Object.keys(ABILITY_LABELS) as AbilityKey[];
export const STEPS = ["Inizio", "Razza", "Classe", "Caratteristiche", "Background", "Incantesimi", "Equipaggiamento", "Riepilogo"] as const;
export type Step = (typeof STEPS)[number];

export const METHODS = {
  dadi: "Tira i dadi",
  serie: "Serie standard",
  punti: "27 punti",
  tavolo: "Tirati al tavolo",
};
export type Method = keyof typeof METHODS;
export const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8];
export const POINT_BUDGET = 27;
/** Costo di ogni punteggio con il metodo a punti. */
export const POINT_COST: Record<number, number> = { 8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9 };

const LANGUAGES = [
  "Comune", "Elfico", "Gigante", "Gnomesco", "Goblin", "Halfling", "Nanico", "Orchesco",
  "Abissale", "Celestiale", "Draconico", "Gergo delle Profondità", "Infernale", "Primordiale", "Silvano", "Sottocomune",
];
const ENEMIES = [
  "Aberrazioni", "Bestie", "Celestiali", "Costrutti", "Draghi", "Elementali", "Folletti", "Giganti", "Immondi",
  "Melme", "Mostruosità", "Non morti", "Vegetali", "Due razze di umanoidi",
];
const TERRAINS = ["Artico", "Costa", "Deserto", "Foresta", "Montagna", "Palude", "Prateria"];
const RACE_SKILLS: Record<string, string> = { Elfo: "Percezione", Mezzorco: "Intimidire" };
const THIEVES_TOOLS = "Arnesi da scasso";
const SKILL_NAMES = SKILLS.map((s) => s.name);

/** Dotazione dell'Accolito, l'unico background dell'SRD. */
export const ACOLYTE_GEAR = "Simbolo sacro: amuleto\nLibro di preghiere\n5 Bastoncini di incenso\nVesti\nAbito, Comune\nBorsa";

export type Draft = {
  name: string;
  player: string;
  campaignId: string;
  alignment: string;
  race: string;
  subrace: string;
  className: string;
  background: string;
  method: Method;
  /** Sei tiri di 4d6. */
  rolls: number[][];
  /** Quale dei sei valori va a ogni caratteristica. */
  assigned: Partial<Record<AbilityKey, number>>;
  points: AbilityScores;
  typed: Partial<AbilityScores>;
  /** Risposte alle scelte di `choicesFor`. */
  choices: Record<string, string>;
  /** Alternativa scelta per ogni riga dell'equipaggiamento di classe. */
  gear: Record<number, number>;
  backgroundGear: string;
  gold: number;
  spells: string[];
  prepared: string[];
  traits: string;
  ideal: string;
  bond: string;
  flaw: string;
  notes: string;
};

export const emptyDraft = (campaignId = ""): Draft => ({
  name: "", player: "", campaignId, alignment: "", race: "", subrace: "", className: "", background: "",
  method: "dadi", rolls: [], assigned: {}, points: { str: 8, dex: 8, con: 8, int: 8, wis: 8, cha: 8 }, typed: {},
  choices: {}, gear: {}, backgroundGear: "", gold: 0, spells: [], prepared: [],
  traits: "", ideal: "", bond: "", flaw: "", notes: "",
});

export type Compendium = { races: Race[]; classes: CharacterClass[]; equipment: Equipment[]; spells: Spell[] };

// ---- Punteggi ----

export const rollAbility = (): number[] => Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 6));
/** 4d6, senza il dado più basso. */
export const rollTotal = (dice: number[]) => dice.reduce((a, b) => a + b, 0) - Math.min(...dice);
export const pointsSpent = (points: AbilityScores) => ABILITIES.reduce((sum, k) => sum + (POINT_COST[points[k]] ?? 99), 0);
export const poolOf = (d: Draft): number[] => (d.method === "serie" ? STANDARD_ARRAY : d.rolls.map(rollTotal));

/** Punteggio scelto, prima degli aumenti della razza. */
export function baseScore(d: Draft, key: AbilityKey): number | undefined {
  if (d.method === "punti") return d.points[key];
  if (d.method === "tavolo") return d.typed[key];
  const index = d.assigned[key];
  return index === undefined ? undefined : poolOf(d)[index];
}

// ---- Scelte ----

export type Choice = {
  id: string;
  step: Step;
  label: string;
  /** Vuoto = testo libero. */
  options: string[];
  /** Nello stesso gruppo un valore si sceglie una volta sola. */
  group?: string;
  optional?: boolean;
};
export type Resolved = { choices: Choice[]; values: Record<string, string>; taken: Record<string, string[]> };

export const raceOf = (d: Draft, c: Compendium) => c.races.find((r) => r.name === d.race);
export const classFor = (d: Draft, c: Compendium) => c.classes.find((x) => x.name === d.className);
const subclassLevel = (cls: CharacterClass) => Math.min(...cls.subclass.features.map((f) => f.level));
const headingsOf = (cls: CharacterClass, feature: string) =>
  cls.features.find((f) => f.name === feature)?.desc.flatMap((b) => (typeof b === "object" && "heading" in b ? [b.heading] : [])) ?? [];
const firstRows = (desc: Race["traits"][number]["desc"] = []) =>
  desc.flatMap((b) => (typeof b === "object" && "rows" in b ? b.rows.map((r) => r[0]) : []));

/** Tutte le scelte del personaggio, con le risposte ancora valide. Una razza o classe cambiata scarta quelle vecchie. */
export function choicesFor(d: Draft, c: Compendium): Resolved {
  const race = raceOf(d, c);
  const cls = classFor(d, c);
  const knownLanguages = (RACE_LANGUAGES[d.race] ?? "").split(", ").filter((l) => LANGUAGES.includes(l));
  const taken: Record<string, string[]> = { lingua: knownLanguages, abilità: RACE_SKILLS[d.race] ? [RACE_SKILLS[d.race]] : [] };
  const choices: Choice[] = [];
  const values: Record<string, string> = {};

  const ask = (choice: Choice) => {
    choices.push(choice);
    const value = d.choices[choice.id];
    const used = choice.group ? (taken[choice.group] ??= []) : [];
    if (!value || (choice.options.length > 0 && !choice.options.includes(value)) || used.includes(value)) return;
    values[choice.id] = value;
    if (choice.group) used.push(value);
  };
  const many = (count: number, choice: Omit<Choice, "label"> & { label: (n: number) => string }) => {
    for (let n = 1; n <= count; n++) ask({ ...choice, id: `${choice.id}-${n}`, label: count > 1 ? choice.label(n) : choice.label(0).trim() });
  };
  const named = (text: string) => (n: number) => `${text} ${n || ""}`;
  const toolNames = (category: string) => c.equipment.filter((e) => e.category === category).map((e) => e.name);

  if (race) {
    const from = `razza-${race.name}`;
    if (race.name === "Dragonide") {
      ask({ id: `${from}-drago`, step: "Razza", label: "Discendenza draconica", options: firstRows(race.traits.find((t) => t.name === "Discendenza draconica")?.desc) });
    }
    if (race.name === "Mezzelfo") {
      many(2, { id: `${from}-punteggio`, step: "Razza", label: (n) => `Punteggio da aumentare di 1 (${n} di 2)`, options: ABILITIES.filter((k) => k !== "cha").map((k) => ABILITY_LABELS[k]), group: "punteggio" });
      many(2, { id: `${from}-abilità`, step: "Razza", label: named("Abilità"), options: SKILL_NAMES, group: "abilità" });
    }
    if (race.name === "Nano") {
      ask({ id: `${from}-strumenti`, step: "Razza", label: "Competenza negli strumenti", options: ["Strumenti da fabbro", "Scorte da birraio", "Strumenti da muratore"], group: "strumento" });
    }
    if (RACE_LANGUAGES[race.name]?.includes("a scelta") || d.subrace === "Elfo alto") {
      ask({ id: `${from}-lingua`, step: "Razza", label: "Linguaggio extra", options: LANGUAGES, group: "lingua" });
    }
  }

  if (cls) {
    const from = `classe-${cls.name}`;
    many(cls.skills.count, { id: `${from}-abilità`, step: "Classe", label: named("Abilità"), options: cls.skills.from, group: "abilità" });
    if (subclassLevel(cls) === 1) ask({ id: `${from}-sottoclasse`, step: "Classe", label: cls.subclassLabel, options: [cls.subclass.name] });
    if (values[`${from}-sottoclasse`] === "Discendenza draconica") {
      ask({ id: `${from}-drago`, step: "Classe", label: "Antenato draconico", options: firstRows(cls.subclass.features.find((f) => f.name === "Antenato draconico")?.desc) });
      if (!taken.lingua.includes("Draconico")) taken.lingua.push("Draconico");
    }
    if (cls.name === "Guerriero") ask({ id: `${from}-stile`, step: "Classe", label: "Stile di Combattimento", options: headingsOf(cls, "Stile di Combattimento") });
    if (cls.name === "Bardo") many(3, { id: `${from}-strumento`, step: "Classe", label: named("Strumento musicale"), options: toolNames("Strumenti musicali"), group: "strumento" });
    if (cls.name === "Monaco") ask({ id: `${from}-strumento`, step: "Classe", label: "Strumenti da artigiano o strumento musicale", options: [...toolNames("Strumenti da artigiano"), ...toolNames("Strumenti musicali")], group: "strumento" });
    if (cls.name === "Ranger") {
      ask({ id: `${from}-nemico`, step: "Classe", label: "Nemico Prescelto", options: ENEMIES });
      if (values[`${from}-nemico`] === ENEMIES.at(-1)) many(2, { id: `${from}-umanoidi`, step: "Classe", label: named("Razza di umanoidi"), options: [] });
      ask({ id: `${from}-lingua`, step: "Classe", label: "Linguaggio del nemico, se ne parla uno", options: LANGUAGES, group: "lingua", optional: true });
      ask({ id: `${from}-terreno`, step: "Classe", label: "Terreno prescelto", options: TERRAINS });
    }
  }

  if (d.background) {
    many(2, { id: "background-abilità", step: "Background", label: named("Abilità"), options: SKILL_NAMES, group: "abilità" });
    const isAcolyte = d.background === "Accolito";
    const tools = [...toolNames("Strumenti"), ...toolNames("Strumenti da artigiano"), ...toolNames("Strumenti musicali"), ...toolNames("Giochi")];
    // Nello stesso elenco: un nome già noto come linguaggio o strumento non si ripete
    const known = [...taken.lingua, ...(taken.strumento ?? [])];
    many(2, {
      id: "background-extra", step: "Background", label: named(isAcolyte ? "Linguaggio" : "Linguaggio o strumento"),
      options: (isAcolyte ? LANGUAGES : [...LANGUAGES, ...tools]).filter((o) => !known.includes(o)), group: "extra",
    });
  }

  // Maestria del ladro: si sceglie tra le competenze che ha già
  if (cls?.name === "Ladro") {
    many(2, { id: "classe-Ladro-maestria", step: "Classe", label: named("Maestria"), options: [...taken.abilità, THIEVES_TOOLS], group: "maestria" });
  }

  STARTING_GEAR[cls?.name ?? ""]?.forEach((alternatives, row) => {
    const chosen = alternatives.length === 1 ? 0 : d.gear[row];
    alternatives[chosen]?.forEach((part, i) => {
      const { group } = parsePart(part);
      if (group) ask({ id: `gear-${cls!.name}-${row}-${chosen}-${i}`, step: "Equipaggiamento", label: GEAR_GROUPS[group].label, options: c.equipment.filter(GEAR_GROUPS[group].has).map((e) => e.name) });
    });
  });

  return { choices, values, taken };
}

/** Punteggio finale con gli aumenti di razza e sottorazza. */
export function raceBonus(d: Draft, c: Compendium, key: AbilityKey, { values }: Resolved): number {
  const race = raceOf(d, c);
  const picks = Object.entries(values).filter(([id, v]) => id.startsWith("razza-Mezzelfo-punteggio") && v === ABILITY_LABELS[key]).length;
  return (race?.bonuses[key] ?? 0) + (race?.subraces.find((s) => s.name === d.subrace)?.bonuses[key] ?? 0) + picks;
}

// ---- Incantesimi ----

export type SpellPlan = {
  cantrips: number;
  /** Trucchetti in più dell'elfo alto, dalla lista del mago. */
  elfCantrips: number;
  known: number;
  /** Quanti ne prepara: null se la classe non prepara. */
  prepared: number | null;
  /** Chi prepara dall'intera lista di classe non ha un libro. */
  fromWholeList: boolean;
  granted: Array<{ id: string; always?: boolean }>;
};

const spellNames = (cls: CharacterClass | undefined, feature: RegExp) => {
  const blocks = [...(cls?.subclass.desc ?? []), ...(cls?.subclass.features.filter((f) => feature.test(f.name)).flatMap((f) => f.desc) ?? [])];
  return blocks.flatMap((b) => (typeof b === "object" && "rows" in b && b.rows[0]?.[0] === "1°" ? b.rows[0][1].split(", ").map(normalizeText) : []));
};

export function spellPlan(d: Draft, c: Compendium, entity: RosterEntity, values: Resolved["values"]): SpellPlan {
  const cls = classFor(d, c);
  const row = cls?.levels[0].values ?? {};
  const isBook = cls?.name === "Mago";
  const canCast = !!(cls?.levels[0].slots?.[0] || row["Slot incantesimo"]);
  const prepared = cls && canCast ? preparedLimit(entity, { cls, level: 1 }) : null;
  const domain = values["classe-Chierico-sottoclasse"] ? spellNames(cls, /$^/) : [];
  return {
    cantrips: parseInt(row["Trucchetti conosciuti"] ?? "0", 10),
    elfCantrips: d.subrace === "Elfo alto" ? 1 : 0,
    known: isBook ? 6 : parseInt(row["Incantesimi conosciuti"] ?? "0", 10) || (prepared ?? 0),
    prepared,
    fromWholeList: prepared !== null && !isBook,
    granted: [
      ...(d.race === "Tiefling" ? [{ id: "taumaturgia" }] : []),
      ...c.spells.filter((s) => domain.includes(normalizeText(s.name))).map((s) => ({ id: s.id, always: true })),
    ],
  };
}

/** Incantesimi tra cui scegliere, esclusi quelli già dati da razza e dominio. */
export function spellOptions(d: Draft, c: Compendium, plan: SpellPlan, values: Resolved["values"]): Spell[] {
  const cls = classFor(d, c);
  const name = cls?.name.toLowerCase() ?? "";
  const patron = values["classe-Warlock-sottoclasse"] ? spellNames(cls, /^Lista ampliata/) : [];
  return c.spells.filter((s) =>
    !plan.granted.some((g) => g.id === s.id) &&
    ((s.level === 0 && ((plan.cantrips > 0 && s.classes.includes(name)) || (plan.elfCantrips > 0 && s.classes.includes("mago")))) ||
      (s.level === 1 && plan.known > 0 && (s.classes.includes(name) || patron.includes(normalizeText(s.name))))));
}

/** Quanti trucchetti scelti sono validi: quelli fuori dalla lista di classe usano il posto dell'elfo alto. */
export function spellCount(d: Draft, c: Compendium, plan: SpellPlan, values: Resolved["values"]) {
  const options = spellOptions(d, c, plan, values);
  const chosen = options.filter((s) => d.spells.includes(s.id));
  const cantrips = chosen.filter((s) => s.level === 0);
  const name = d.className.toLowerCase();
  const onlyClass = cantrips.filter((s) => s.classes.includes(name) && !s.classes.includes("mago")).length;
  const onlyElf = cantrips.filter((s) => plan.cantrips === 0 || !s.classes.includes(name)).length;
  const total = plan.cantrips + plan.elfCantrips;
  const leveled = chosen.filter((s) => s.level === 1);
  const prepared = plan.fromWholeList ? leveled : leveled.filter((s) => d.prepared.includes(s.id));
  const canAdd = (s: Spell) => {
    if (s.level === 1) return leveled.length < plan.known;
    const isClass = plan.cantrips > 0 && s.classes.includes(name);
    const isMage = s.classes.includes("mago");
    return cantrips.length < total && (isMage || onlyClass < plan.cantrips) && (isClass || onlyElf < plan.elfCantrips);
  };
  return { options, chosen, cantrips: cantrips.length, cantripTotal: total, leveled: leveled.length, prepared, canAdd };
}

// ---- Equipaggiamento ----

function itemsOf(d: Draft, c: Compendium, values: Resolved["values"]): SheetItem[] {
  const items: SheetItem[] = [];
  const add = (name: string, quantity: number) => {
    const found = c.equipment.find((e) => normalizeText(e.name) === normalizeText(name));
    const twin = found && items.find((i) => i.srd?.id === found.id);
    if (twin) twin.quantity += quantity;
    else items.push({ id: newId(), name: found?.name ?? name, quantity, ...(found && { srd: { file: "equipment", id: found.id } }) });
  };
  STARTING_GEAR[d.className]?.forEach((alternatives, row) => {
    const chosen = alternatives.length === 1 ? 0 : d.gear[row];
    alternatives[chosen]?.forEach((part, i) => {
      const { group, id, quantity } = parsePart(part);
      const name = group ? values[`gear-${d.className}-${row}-${chosen}-${i}`] : c.equipment.find((e) => e.id === id)?.name;
      if (name) add(name, quantity);
    });
  });
  for (const line of d.background ? d.backgroundGear.split("\n") : []) {
    const [, quantity, name] = /^\s*(\d+)?\s*(.*?)\s*$/.exec(line) ?? [];
    if (name) add(name, Math.max(1, Number(quantity ?? 1)));
  }
  // Armatura, scudo e armi sono già in uso: CA e attacchi compaiono subito
  return items.map((i) => {
    const category = c.equipment.find((e) => e.id === i.srd?.id)?.category ?? "";
    return /^(Arm(i|ature)|Scudi)/.test(category) ? { ...i, equipped: true } : i;
  });
}

/** Vero se la classe, la razza o il dominio danno competenza: serve per le righe "se ha competenza". */
export function canTakeGear(d: Draft, entity: RosterEntity, item: Equipment, values: Resolved["values"]): boolean {
  if (d.className !== "Chierico") return true;
  if (item.id === "martello-da-guerra") return !!weaponAttack(entity, item)?.isProficient;
  return item.id !== "cotta-di-maglia" || values["classe-Chierico-sottoclasse"] === "Dominio della Vita";
}

// ---- Personaggio ----

export function buildCharacter(d: Draft, c: Compendium, id: string): RosterEntity {
  const resolved = choicesFor(d, c);
  const { values, taken, choices } = resolved;
  const cls = classFor(d, c);
  const race = raceOf(d, c);
  const abilities = Object.fromEntries(ABILITIES.map((k) => [k, (baseScore(d, k) ?? 10) + raceBonus(d, c, k, resolved)])) as AbilityScores;
  const experts = Object.entries(values).filter(([key]) => key.startsWith("classe-Ladro-maestria")).map(([, v]) => v);
  const extras = taken.extra ?? [];
  const tools = [...(taken.strumento ?? []), ...extras.filter((e) => !LANGUAGES.includes(e))]
    .concat(experts.includes(THIEVES_TOOLS) ? ["Maestria negli arnesi da scasso"] : []);
  const secret = cls?.name === "Druido" ? ["Druidico"] : cls?.name === "Ladro" ? ["Gergo Ladresco"] : [];
  const subclass = cls && values[`classe-${cls.name}-sottoclasse`];

  // Le scelte senza un posto nella scheda finiscono nelle note
  const remembered = choices.filter((x) => /-(drago|nemico|umanoidi-\d|terreno)$/.test(x.id) && values[x.id] && values[x.id] !== ENEMIES.at(-1)).map((x) => `${x.label}: ${values[x.id]}`);
  const notes = [
    ...remembered,
    d.traits.trim() && `Tratti caratteriali: ${d.traits.trim()}`,
    d.ideal.trim() && `Ideale: ${d.ideal.trim()}`,
    d.bond.trim() && `Legame: ${d.bond.trim()}`,
    d.flaw.trim() && `Difetto: ${d.flaw.trim()}`,
    d.notes.trim(),
  ].filter(Boolean).join("\n");

  const base: RosterEntity = {
    id, type: "pc", name: d.name.trim(), level: 1, abilities, hpMax: 1,
    race: d.race || undefined, className: d.className || undefined, background: d.background.trim() || undefined, alignment: d.alignment || undefined,
    speed: { walk: race?.speed ?? 30 }, initiativeBonus: abilityModifier(abilities.dex),
    campaignId: d.campaignId || undefined, notes: notes || undefined,
    sheet: {
      player: d.player.trim() || undefined,
      subrace: race?.subraces.some((s) => s.name === d.subrace) ? d.subrace : undefined,
      subclass,
      skills: Object.fromEntries(taken.abilità.map((s) => [s, (experts.includes(s) ? 2 : 1) as SkillRank])),
      fightingStyle: values["classe-Guerriero-stile"],
      languages: [...taken.lingua, ...extras.filter((e) => LANGUAGES.includes(e)), ...secret].join(", ") || undefined,
      proficiencies: tools.join(", ") || undefined,
      xp: 0,
      items: itemsOf(d, c, values),
      coins: { mo: d.background ? d.gold : 0 },
    },
  };
  const gear = base.sheet!.items!.flatMap((i) => (i.equipped ? c.equipment.find((e) => e.id === i.srd?.id) ?? [] : []));
  const hpMax = cls ? suggestedHp(base, [{ cls, level: 1, subclass }]) : 1;
  const plan = spellPlan(d, c, base, values);
  const { chosen, prepared } = spellCount(d, c, plan, values);
  const spells = [
    ...plan.granted.map((g) => ({ ...g, ...(g.always && { prepared: true }) })),
    ...chosen.map((s) => ({ id: s.id, ...(prepared.includes(s) && plan.prepared !== null && { prepared: true }) })),
  ];
  return { ...base, hpMax, hpCurrent: hpMax, ac: armorClass(base, gear), sheet: { ...base.sheet, spells } };
}

export type Missing = { step: Step; text: string; required?: boolean };

/** Cosa resta da scegliere. Senza le voci `required` il personaggio non si può creare. */
export function missingFor(d: Draft, c: Compendium): Missing[] {
  const list: Missing[] = [];
  const race = raceOf(d, c);
  const cls = classFor(d, c);
  const resolved = choicesFor(d, c);
  if (!d.name.trim()) list.push({ step: "Inizio", text: "il nome", required: true });
  if (!race) list.push({ step: "Razza", text: "la razza", required: true });
  if (race?.subraces.length && !race.subraces.some((s) => s.name === d.subrace)) list.push({ step: "Razza", text: "la sottorazza" });
  if (!cls) list.push({ step: "Classe", text: "la classe", required: true });
  const scores = ABILITIES.map((k) => baseScore(d, k));
  if (scores.some((s) => s === undefined || s < 3 || s > 18)) list.push({ step: "Caratteristiche", text: "i sei punteggi", required: true });
  if (d.method === "punti" && pointsSpent(d.points) < POINT_BUDGET) list.push({ step: "Caratteristiche", text: `${POINT_BUDGET - pointsSpent(d.points)} punti da spendere` });
  if (d.method === "punti" && pointsSpent(d.points) > POINT_BUDGET) list.push({ step: "Caratteristiche", text: "troppi punti spesi", required: true });
  if (!d.background.trim()) list.push({ step: "Background", text: "il background" });
  for (const x of resolved.choices) if (!x.optional && !resolved.values[x.id]) list.push({ step: x.step, text: x.label });
  STARTING_GEAR[d.className]?.forEach((alternatives, row) => {
    if (alternatives.length > 1 && !alternatives[d.gear[row]]) list.push({ step: "Equipaggiamento", text: `scelta ${row + 1}` });
  });
  if (cls && race) {
    const plan = spellPlan(d, c, buildCharacter(d, c, ""), resolved.values);
    const count = spellCount(d, c, plan, resolved.values);
    if (count.cantrips < count.cantripTotal) list.push({ step: "Incantesimi", text: `${count.cantripTotal - count.cantrips} trucchetti` });
    if (count.leveled < plan.known) list.push({ step: "Incantesimi", text: `${plan.known - count.leveled} incantesimi di 1° livello` });
    if (plan.prepared !== null && !plan.fromWholeList && count.prepared.length < plan.prepared) list.push({ step: "Incantesimi", text: `${plan.prepared - count.prepared.length} da preparare` });
  }
  return list;
}
