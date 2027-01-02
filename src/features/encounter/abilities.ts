import type { SrdBlock } from "../../shared/srd/types";

/**
 * Legge dal testo ufficiale ciò che serve al tavolo: bonus per colpire, danni e usi limitati.
 * Non aggiunge nulla: quello che il testo non dice in numeri resta solo da leggere.
 */

export type AbilitySection = "traits" | "actions" | "reactions" | "legendary";

export type DamagePart = { count: number; sides: number; modifier: number; type: string };

/** Danni che si tirano insieme. Solo quelli dell'attacco raddoppiano i dadi con un colpo critico. */
export type DamageGroup = { parts: DamagePart[]; fromAttack: boolean; /** Quando vale: "a due mani", "ogni turno"... */ note?: string };

export type AbilityLimit =
  | { kind: "recharge"; min: number }
  | { kind: "daily"; uses: number }
  | { kind: "rest"; uses: number };

export type Ability = {
  key: string;
  section: AbilitySection;
  name: string;
  /** Il testo ufficiale completo. */
  blocks: SrdBlock[];
  attackBonus?: number;
  damage: DamageGroup[];
  limit?: AbilityLimit;
  /** Quante azioni leggendarie costa. */
  cost?: number;
};

export type AbilitySheet = { abilities: Ability[]; legendaryUses: number };

type SheetBlocks = Partial<Record<AbilitySection, SrdBlock[]>>;

const TITLE = /^<b>(.+?)\.?<\/b>/;
const DAMAGE =
  /(\d+)(?: \((\d+)d(\d+)(?: ?([+\-–−]) ?(\d+))?\))? dann[io] (?:da )?(acido|contundent[ei]|freddo|fulmine|forza|fuoco|necrotic[io]|perforant[ei]|psichic[io]|radios[io]|taglient[ei]|tuono|veleno)/g;
const NAMED_TYPES = ["acido", "freddo", "fulmine", "forza", "fuoco", "tuono", "veleno"];
/** Cosa segue i danni nel testo, e l'etichetta breve che distingue le alternative. */
const NOTES: Array<[RegExp, string]> = [
  [/due mani/, "a due mani"],
  [/in mischia/, "in mischia"],
  [/a distanza/, "a distanza"],
  [/sciame .*metà dei/, "sciame a metà PF"],
  [/ingrandito/, "ingrandito"],
  [/randello incantato/, "randello incantato"],
  [/forma Piccola/, "forma Piccola o Media"],
];
const REPEATED = /(?:inizio|fine) di ogni|ogni 10 minuti/;
const plain = (text: string) => text.replace(/<\/?[bi]>/g, "");
const toNumber = (sign: string | undefined, value: string | undefined) => (value ? Number(value) * (sign === "+" ? 1 : -1) : 0);

function readDamage(text: string, isAttack: boolean): DamageGroup[] {
  const groups: DamageGroup[] = [];
  const firstSave = text.search(/tiro salvezza/i);
  let lastEnd = -1;
  const matches = [...text.matchAll(DAMAGE)];
  matches.forEach((m, i) => {
    const [all, average, count, sides, sign, extra, type] = m;
    const part: DamagePart = {
      count: count ? Number(count) : 0,
      sides: sides ? Number(sides) : 0,
      modifier: count ? toNumber(sign, extra) : Number(average),
      type: NAMED_TYPES.includes(type) ? `da ${type}` : type,
    };
    // "19 (2d10 + 8) danni perforanti più 7 (2d6) danni da fuoco" è un colpo solo.
    if (lastEnd >= 0 && /^\s*(più|e)\s*$/.test(text.slice(lastEnd, m.index))) {
      groups[groups.length - 1].parts.push(part);
    } else {
      const start = m.index + all.length;
      const sentenceEnd = text.slice(start).search(/[.\n]/);
      const end = Math.min(matches[i + 1]?.index ?? text.length, sentenceEnd < 0 ? text.length : start + sentenceEnd);
      const before = text.slice(Math.max(lastEnd, text.lastIndexOf(".", m.index), 0), m.index);
      const after = text.slice(start, end);
      // I danni che si ripetono nei turni seguenti non fanno parte del colpo: il critico non li raddoppia.
      const isRepeated = REPEATED.test(after) || REPEATED.test(before);
      const note = /ogni 10 minuti/.test(after) ? "ogni 10 minuti" : isRepeated ? "ogni turno" : NOTES.find(([pattern]) => pattern.test(after))?.[1];
      groups.push({
        parts: [part],
        fromAttack: isAttack && !isRepeated && (firstSave < 0 || m.index < firstSave),
        ...(note && { note }),
      });
    }
    lastEnd = m.index + all.length;
  });
  return groups;
}

function readLimit(title: string): AbilityLimit | undefined {
  const recharge = /ricarica (\d)(?:\s?[–-]\s?\d)?/i.exec(title);
  if (recharge) return { kind: "recharge", min: Number(recharge[1]) };
  if (/ricarica dopo un riposo/i.test(title)) return { kind: "rest", uses: 1 };
  const daily = /(\d+)\/giorno/i.exec(title);
  return daily ? { kind: "daily", uses: Number(daily[1]) } : undefined;
}

export function readAbilities(sheet: SheetBlocks): AbilitySheet {
  const abilities: Ability[] = [];
  let legendaryUses = 0;

  for (const section of ["traits", "actions", "reactions", "legendary"] as const) {
    const found: Ability[] = [];
    for (const block of sheet[section] ?? []) {
      const title = typeof block === "string" ? TITLE.exec(block)?.[1] : undefined;
      if (title === undefined) {
        const pool = typeof block === "string" && section === "legendary" ? /(\d+) azioni leggendarie/.exec(block) : null;
        if (pool) legendaryUses = Number(pool[1]);
        // Un paragrafo senza titolo continua la voce precedente.
        else found[found.length - 1]?.blocks.push(block);
        continue;
      }
      const cost = /costa (\d) azion/i.exec(title);
      found.push({
        key: `${section}/${title}`,
        section,
        name: title.replace(/\s*\((?:costa|ricarica|\d+\/giorno)[^)]*\)/gi, "").trim(),
        blocks: [block],
        damage: [],
        limit: readLimit(title),
        ...(section === "legendary" && { cost: cost ? Number(cost[1]) : 1 }),
      });
    }
    for (const ability of found) {
      const text = ability.blocks.filter((b) => typeof b === "string").map(plain).join("\n");
      // Il bonus conta solo se la voce è un attacco: "Attacco con arma...: +4 al tiro per colpire".
      const bonus = section === "traits" ? null : /attacco[^.]{0,60}?:\s*([+\-–−])\s?(\d+) al tiro per colpire/i.exec(text);
      if (bonus) ability.attackBonus = toNumber(bonus[1], bonus[2]);
      ability.damage = readDamage(text, !!bonus);
    }
    abilities.push(...found);
  }
  return { abilities, legendaryUses };
}

const signed = (n: number) => (n === 0 ? "" : n > 0 ? ` + ${n}` : ` − ${-n}`);

export function formatDamage(group: DamageGroup, critical: boolean): string {
  return group.parts
    .map(({ count, sides, modifier, type }) =>
      `${count ? `${critical && group.fromAttack ? count * 2 : count}d${sides}${signed(modifier)}` : modifier} ${type}`)
    .join(" + ");
}

export type DamageRoll = { total: number; detail: string };

/** Con un colpo critico si tirano il doppio dei dadi dell'attacco; i modificatori restano uguali. */
export function rollDamage(group: DamageGroup, critical: boolean, random: () => number = Math.random): DamageRoll {
  const parts = group.parts.map(({ count, sides, modifier, type }) => {
    const dice = critical && group.fromAttack ? count * 2 : count;
    let sum = modifier;
    for (let i = 0; i < dice; i++) sum += Math.floor(random() * sides) + 1;
    return { value: Math.max(0, sum), type };
  });
  return {
    total: parts.reduce((sum, p) => sum + p.value, 0),
    detail: parts.map((p) => `${p.value} ${p.type}`).join(" + "),
  };
}

export type AttackMode = "normal" | "advantage" | "disadvantage";
export type AttackRoll = { natural: number; total: number; discarded?: number };

export function rollAttack(bonus: number, mode: AttackMode, random: () => number = Math.random): AttackRoll {
  const d20 = () => Math.floor(random() * 20) + 1;
  const first = d20();
  if (mode === "normal") return { natural: first, total: first + bonus };
  const second = d20();
  const natural = mode === "advantage" ? Math.max(first, second) : Math.min(first, second);
  return { natural, total: natural + bonus, discarded: natural === first ? second : first };
}

/** Un 20 naturale colpisce sempre, un 1 naturale manca sempre. Senza CA l'esito resta al Master. */
export function attackOutcome(roll: AttackRoll, ac?: number): string {
  if (roll.natural === 20) return "Colpo critico!";
  if (roll.natural === 1) return "Manca sempre (1 naturale)";
  if (ac === undefined) return `Colpisce una CA fino a ${roll.total}`;
  return roll.total >= ac ? "Colpisce" : "Manca";
}
