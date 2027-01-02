import { feetToMeters, formatXp } from "../../shared/lib/encounterUtils";
import { newId } from "../../shared/lib/newId";
import type { Equipment, Spell } from "../../shared/srd/types";
import { ABILITY_LABELS, type AbilityKey } from "../../shared/types/dnd";
import { itemLabel } from "../roster/magic";
import { SKILLS, classLabel, formatBonus, levelOf, syncMagic } from "../roster/rules";
import { COINS, type CharacterSheet, type RosterEntity, type SheetItem } from "../roster/types";

/** Ciò che il giocatore chiede di cambiare. Senza `base` è un personaggio nuovo. */
export type Proposal = { id: string; base: RosterEntity | null; next: RosterEntity; note: string };
export type Answer = { isAccepted: boolean; note: string };

/* ---------- Applicare solo ciò che il giocatore ha cambiato ---------- */

type Dict = Record<string, unknown>;
const isDict = (v: unknown): v is Dict => typeof v === "object" && v !== null && !Array.isArray(v);

/** Un campo assente e uno `undefined` valgono uguale. */
function same(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (isDict(a) && isDict(b)) return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => same(a[k], b[k]));
  return a === b;
}

type Entry = Dict & { id: string; className?: string };
const isEntryList = (v: unknown): v is Entry[] => Array.isArray(v) && v.length > 0 && v.every((x) => isDict(x) && typeof x.id === "string");
const keyOf = (e: Entry) => `${e.id}/${e.className ?? ""}`;

/** Parte dai valori di adesso e riporta solo le differenze tra `base` e `next`: le correzioni fatte intanto dal DM restano. */
function merge(base: unknown, next: unknown, now: unknown): unknown {
  if (same(base, next)) return now;
  if (isDict(next) && (isDict(base) || base === undefined) && (isDict(now) || now === undefined)) {
    const b = base ?? {}, n = now ?? {};
    const keys = new Set([...Object.keys(b), ...Object.keys(next), ...Object.keys(n)]);
    return Object.fromEntries([...keys].map((k) => [k, merge(b[k], next[k], n[k])]).filter(([, v]) => v !== undefined));
  }
  if (isEntryList(base) || isEntryList(next)) {
    const before = (base ?? []) as Entry[], after = (next ?? []) as Entry[], current = (now ?? []) as Entry[];
    const find = (l: Entry[], e: Entry) => l.find((x) => keyOf(x) === keyOf(e));
    const kept = current.flatMap((e) => {
      const was = find(before, e), is = find(after, e);
      if (was && !is) return [];
      return was && is ? [merge(was, is, e) as Entry] : [e];
    });
    return [...kept, ...after.filter((e) => !find(before, e) && !find(current, e))];
  }
  return next;
}

/** La scheda come diventerebbe approvando. Calcolata sul dispositivo del DM, a partire dalla scheda di adesso. */
export function applyProposal(now: RosterEntity, { base, next }: Proposal): RosterEntity {
  if (!base) return now;
  const merged = merge(base, next, now) as RosterEntity;
  const hpNow = now.hpCurrent ?? now.hpMax;
  const hpCurrent = Math.max(0, Math.min(merged.hpMax, hpNow + (next.hpCurrent ?? next.hpMax) - (base.hpCurrent ?? base.hpMax)));
  // Le monete si sommano e si tolgono: il DM può averne date altre nel frattempo
  const coins = Object.fromEntries(COINS.map(([k]) => [k, Math.max(0, (now.sheet?.coins?.[k] ?? 0) + (next.sheet?.coins?.[k] ?? 0) - (base.sheet?.coins?.[k] ?? 0))]));
  return syncMagic({
    ...merged, id: now.id, type: now.type, hpCurrent,
    sheet: { ...merged.sheet, ...(!same(base.sheet?.coins ?? {}, next.sheet?.coins ?? {}) && { coins }) },
  });
}

export const newCharacter = (next: RosterEntity, player: string, campaignId?: string): RosterEntity =>
  ({ ...next, id: newId(), campaignId, sheet: { ...next.sheet, player: next.sheet?.player ?? player } });

/* ---------- Spiegare le differenze ---------- */

export type Change = { label: string; before: string; after: string };
export type Names = { spells: Spell[] | null; equipment: Equipment[] | null };

const NONE = "—";
const ABILITIES = Object.keys(ABILITY_LABELS) as AbilityKey[];

function itemText(item: SheetItem, { equipment }: Names) {
  const notes = [item.equipped && "in uso", item.attuned && "in sintonia"].filter(Boolean).join(", ");
  return `${itemLabel(item, equipment ?? [])} ×${item.quantity}${notes && ` (${notes})`}`;
}

/** Tutte le differenze tra due schede, in parole. Con `isQuiet` salta ciò che cambia di continuo giocando. */
export function changesBetween(a: RosterEntity, b: RosterEntity, names: Names, { isQuiet = false } = {}): Change[] {
  const out: Change[] = [];
  const s: CharacterSheet = a.sheet ?? {}, t: CharacterSheet = b.sheet ?? {};
  const add = (label: string, x: unknown, y: unknown) => {
    const before = x === undefined || x === "" ? NONE : String(x), after = y === undefined || y === "" ? NONE : String(y);
    if (before !== after) out.push({ label, before, after });
  };
  const yes = (v?: boolean) => (v ? "sì" : "no");

  add("Nome", a.name, b.name);
  add("Livello", levelOf(a), levelOf(b));
  add("Classe", a.className && classLabel(a), b.className && classLabel(b));
  add("Sottoclasse", s.subclass, t.subclass);
  const others = (x: CharacterSheet) => x.multiclass?.map((m) => `${m.className} ${m.level}${m.subclass ? ` (${m.subclass})` : ""}`).join(", ");
  add("Altre classi", others(s), others(t));
  add("Razza", a.race, b.race);
  add("Sottorazza", s.subrace, t.subrace);
  add("Background", a.background, b.background);
  add("Allineamento", a.alignment, b.alignment);
  add("Giocatore", s.player, t.player);
  add("Punti ferita massimi", a.hpMax, b.hpMax);
  if (!isQuiet) {
    add("Punti ferita attuali", a.hpCurrent ?? a.hpMax, b.hpCurrent ?? b.hpMax);
    add("Punti ferita temporanei", s.tempHp ?? 0, t.tempHp ?? 0);
    add("Indebolimento", s.exhaustion ?? 0, t.exhaustion ?? 0);
    add("Ispirazione", yes(s.inspiration), yes(t.inspiration));
  }
  add("Classe Armatura", a.ac, b.ac);
  add("Iniziativa", formatBonus(a.initiativeBonus ?? 0), formatBonus(b.initiativeBonus ?? 0));
  const speeds = (e: RosterEntity) => Object.entries({ walk: 30, ...e.speed }).filter(([, v]) => v).map(([k, v]) => `${{ walk: "", fly: "volare ", swim: "nuotare ", climb: "scalare ", burrow: "scavare " }[k] ?? ""}${feetToMeters(Number(v))}`).join(", ");
  add("Velocità", speeds(a), speeds(b));
  for (const k of ABILITIES) add(ABILITY_LABELS[k], a.abilities[k], b.abilities[k]);
  const saves = (x: CharacterSheet) => x.saves?.map((k) => ABILITY_LABELS[k]).join(", ") ?? "quelli della classe";
  add("Tiri salvezza", saves(s), saves(t));
  for (const { name } of SKILLS) add(name, ["nessuna competenza", "competenza", "maestria"][s.skills?.[name] ?? 0], ["nessuna competenza", "competenza", "maestria"][t.skills?.[name] ?? 0]);
  add("Stile di Combattimento", s.fightingStyle, t.fightingStyle);
  add("Linguaggi", s.languages, t.languages);
  add("Strumenti e altre competenze", s.proficiencies, t.proficiencies);
  add("Punti esperienza", formatXp(s.xp ?? 0), formatXp(t.xp ?? 0));

  const spellName = (id: string) => names.spells?.find((x) => x.id === id)?.name ?? id;
  type Known = NonNullable<CharacterSheet["spells"]>[number];
  const spellText = (x?: Known) => x && ["lo conosce", x.always ? "sempre preparato" : x.prepared && "preparato", x.className].filter(Boolean).join(", ");
  const spellKey = (x: Known) => `${x.id}/${x.className ?? ""}`;
  for (const key of new Set([...(s.spells ?? []), ...(t.spells ?? [])].map(spellKey))) {
    const x = s.spells?.find((e) => spellKey(e) === key), y = t.spells?.find((e) => spellKey(e) === key);
    add(`Incantesimo: ${spellName((x ?? y)!.id)}`, spellText(x), spellText(y));
  }
  for (const id of new Set([...(s.items ?? []), ...(t.items ?? [])].map((i) => i.id))) {
    const x = s.items?.find((i) => i.id === id), y = t.items?.find((i) => i.id === id);
    add("Zaino", x && itemText(x, names), y && itemText(y, names));
  }
  for (const [k, label] of COINS) add(`Monete: ${label.toLowerCase()}`, s.coins?.[k] ?? 0, t.coins?.[k] ?? 0);
  for (const id of new Set([...(s.resources ?? []), ...(t.resources ?? [])].map((r) => r.id))) {
    const show = (r?: NonNullable<CharacterSheet["resources"]>[number]) => r && `${r.name}: ${r.max} usi, riposo ${r.rest}${isQuiet ? "" : `, spesi ${r.spent}`}`;
    add("Contatore", show(s.resources?.find((r) => r.id === id)), show(t.resources?.find((r) => r.id === id)));
  }
  if (!isQuiet) {
    for (let i = 0; i < 9; i++) add(`Slot spesi di ${i + 1}° livello`, s.slotsSpent?.[i] ?? 0, t.slotsSpent?.[i] ?? 0);
    add("Slot del patto spesi", s.pactSpent ?? 0, t.pactSpent ?? 0);
    add("Dadi Vita spesi", s.hitDiceSpent ?? 0, t.hitDiceSpent ?? 0);
    for (const k of new Set([...Object.keys(s.otherDiceSpent ?? {}), ...Object.keys(t.otherDiceSpent ?? {})])) add(`Dadi Vita d${k} spesi`, s.otherDiceSpent?.[k] ?? 0, t.otherDiceSpent?.[k] ?? 0);
    for (const k of new Set([...Object.keys(s.spent ?? {}), ...Object.keys(t.spent ?? {})])) add(`Usi spesi: ${k}`, s.spent?.[k] ?? 0, t.spent?.[k] ?? 0);
  }
  return out;
}
