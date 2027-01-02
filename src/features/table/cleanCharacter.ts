import { SKILLS } from "../roster/rules";
import { COIN_KEYS, type CharacterSheet, type RosterEntity } from "../roster/types";
import { ABILITY_LABELS, type AbilityKey, type AbilityScores } from "../../shared/types/dnd";

type Raw = Record<string, unknown>;
const ABILITIES = Object.keys(ABILITY_LABELS) as AbilityKey[];

const isObject = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);
const object = (v: unknown): Raw => (isObject(v) ? v : {});
const text = (v: unknown, max = 80) => (typeof v === "string" ? v.trim().slice(0, max) || undefined : undefined);
const whole = (v: unknown, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.max(min, Math.min(max, Math.trunc(v))) : undefined;
const flag = (v: unknown) => (v === true ? true : undefined);
const list = <T>(v: unknown, max: number, clean: (raw: Raw) => T | undefined): T[] | undefined =>
  Array.isArray(v) ? v.slice(0, max).filter(isObject).flatMap((x) => clean(x) ?? []) : undefined;
const numbers = (v: unknown, max: number) => (Array.isArray(v) ? v.slice(0, 9).map((n) => whole(n, 0, max) ?? 0) : undefined);
const counters = (v: unknown) => (isObject(v)
  ? Object.fromEntries(Object.entries(v).slice(0, 40).flatMap(([k, n]) => (whole(n, 0, 999) === undefined ? [] : [[k.slice(0, 80), whole(n, 0, 999)!]])))
  : undefined);

/** Toglie i campi vuoti, così due schede uguali restano uguali. */
const compact = <T extends object>(o: T): T => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) as T;

function cleanSheet(raw: Raw): CharacterSheet {
  const skills = object(raw.skills);
  const coins = object(raw.coins);
  return compact<CharacterSheet>({
    player: text(raw.player, 60),
    subrace: text(raw.subrace),
    subclass: text(raw.subclass),
    multiclass: list(raw.multiclass, 11, (m) => {
      const className = text(m.className);
      return className ? compact({ className, level: whole(m.level, 1, 19) ?? 1, subclass: text(m.subclass) }) : undefined;
    }),
    saves: Array.isArray(raw.saves) ? ABILITIES.filter((k) => (raw.saves as unknown[]).includes(k)) : undefined,
    skills: raw.skills === undefined ? undefined : Object.fromEntries(SKILLS.flatMap(({ name }) => (skills[name] === 1 || skills[name] === 2 ? [[name, skills[name]]] : []))) as CharacterSheet["skills"],
    fightingStyle: text(raw.fightingStyle),
    languages: text(raw.languages, 200),
    proficiencies: text(raw.proficiencies, 300),
    xp: whole(raw.xp, 0, 9_999_999),
    inspiration: flag(raw.inspiration),
    exhaustion: whole(raw.exhaustion, 0, 6),
    tempHp: whole(raw.tempHp, 0, 9999),
    hitDiceSpent: whole(raw.hitDiceSpent, 0, 20),
    otherDiceSpent: counters(raw.otherDiceSpent),
    fromMagic: isObject(raw.fromMagic) ? { hp: whole(raw.fromMagic.hp, -9999, 9999) ?? 0, initiative: whole(raw.fromMagic.initiative, -99, 99) ?? 0 } : undefined,
    slotsSpent: numbers(raw.slotsSpent, 99),
    pactSpent: whole(raw.pactSpent, 0, 99),
    spent: counters(raw.spent),
    resources: list(raw.resources, 40, (r) => {
      const id = text(r.id), name = text(r.name);
      return id && name ? { id, name, max: whole(r.max, 1, 99) ?? 1, spent: whole(r.spent, 0, 99) ?? 0, rest: r.rest === "breve" ? "breve" as const : "lungo" as const } : undefined;
    }),
    spells: list(raw.spells, 400, (s) => {
      const id = text(s.id);
      return id ? compact({ id, prepared: flag(s.prepared), always: flag(s.always), className: text(s.className) }) : undefined;
    }),
    items: list(raw.items, 400, (i) => {
      const id = text(i.id), name = text(i.name);
      const srd = object(i.srd), srdId = text(srd.id), file = srd.file;
      return id && name ? compact({
        id, name, quantity: whole(i.quantity, 1, 9999) ?? 1,
        srd: srdId && (file === "equipment" || file === "magic-items") ? { file: file as "equipment" | "magic-items", id: srdId } : undefined,
        equipped: flag(i.equipped), attuned: flag(i.attuned), bonus: whole(i.bonus, 1, 3), base: text(i.base), variant: text(i.variant),
      }) : undefined;
    }),
    coins: raw.coins === undefined ? undefined : compact(Object.fromEntries(COIN_KEYS.map((k) => [k, whole(coins[k], 0, 9_999_999)]))),
  });
}

/**
 * Una scheda che arriva da un telefono va letta campo per campo: passa solo ciò che l'app conosce,
 * con valori possibili. Le note si accettano solo per un personaggio nuovo.
 */
export function cleanCharacter(raw: unknown, { withNotes = false } = {}): RosterEntity | null {
  if (!isObject(raw)) return null;
  const name = text(raw.name);
  if (!name) return null;
  const scores = object(raw.abilities), speed = object(raw.speed);
  const hpMax = whole(raw.hpMax, 1, 9999) ?? 1;
  return compact<RosterEntity>({
    id: text(raw.id) ?? "", type: "pc", name,
    level: whole(raw.level, 1, 20) ?? 1,
    className: text(raw.className), race: text(raw.race), background: text(raw.background), alignment: text(raw.alignment),
    abilities: Object.fromEntries(ABILITIES.map((k) => [k, whole(scores[k], 1, 30) ?? 10])) as AbilityScores,
    initiativeBonus: whole(raw.initiativeBonus, -20, 99), ac: whole(raw.ac, 0, 99),
    speed: compact({ walk: whole(speed.walk, 0, 999) ?? 30, ...Object.fromEntries(["fly", "swim", "climb", "burrow"].map((k) => [k, whole(speed[k], 0, 999)])) }),
    hpMax, hpCurrent: whole(raw.hpCurrent, 0, 9999) ?? hpMax,
    notes: withNotes ? text(raw.notes, 12_000) : undefined,
    sheet: cleanSheet(object(raw.sheet)),
  });
}
