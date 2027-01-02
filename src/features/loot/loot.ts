import { COIN_KEYS, type CoinKey, type RosterEntity, type SheetItem } from "../roster/types";

/** Quello che il gruppo ha trovato e non ha ancora diviso. */
export type Loot = { coins: Coins; items: SheetItem[] };
export type Coins = Partial<Record<CoinKey, number>>;
export const emptyLoot: Loot = { coins: {}, items: [] };

const isTwin = (a: SheetItem, b: Omit<SheetItem, "id">) =>
  !!a.srd && a.srd.file === b.srd?.file && a.srd.id === b.srd?.id &&
  a.bonus === b.bonus && a.base === b.base && a.variant === b.variant && !a.attuned;

/** Aggiunge alla lista; due oggetti identici del compendio diventano uno con quantità maggiore. */
export function stackItem(items: SheetItem[], item: Omit<SheetItem, "id">, id: string): SheetItem[] {
  const twin = items.find((i) => isTwin(i, item));
  return twin
    ? items.map((i) => (i === twin ? { ...i, quantity: i.quantity + item.quantity } : i))
    : [...items, { ...item, id, equipped: undefined, attuned: undefined }];
}

/** Divide ogni tipo di moneta in parti uguali; quelle che avanzano restano nel bottino. */
export function splitCoins(coins: Coins, people: number): { each: Coins; left: Coins } {
  const each: Coins = {};
  const left: Coins = {};
  for (const key of COIN_KEYS) {
    const total = coins[key] ?? 0;
    each[key] = people > 0 ? Math.floor(total / people) : 0;
    left[key] = total - each[key] * people;
  }
  return { each, left };
}

export const hasCoins = (coins: Coins) => COIN_KEYS.some((k) => (coins[k] ?? 0) > 0);
export const formatCoins = (coins: Coins) =>
  [...COIN_KEYS].reverse().flatMap((k) => (coins[k] ? [`${coins[k]} ${k}`] : [])).join(", ") || "nessuna moneta";

export function giveCoins(e: RosterEntity, coins: Coins): RosterEntity {
  const own = { ...e.sheet?.coins };
  for (const key of COIN_KEYS) if (coins[key]) own[key] = (own[key] ?? 0) + coins[key];
  return { ...e, sheet: { ...e.sheet, coins: own } };
}

/** Sposta `quantity` pezzi dal bottino allo zaino. */
export function giveItem(loot: Loot, e: RosterEntity, itemId: string, quantity: number, newId: string): { loot: Loot; person: RosterEntity } {
  const item = loot.items.find((i) => i.id === itemId);
  if (!item) return { loot, person: e };
  const count = Math.min(item.quantity, Math.max(1, quantity));
  const items = loot.items.flatMap((i) => (i.id !== itemId ? [i] : i.quantity > count ? [{ ...i, quantity: i.quantity - count }] : []));
  return {
    loot: { ...loot, items },
    person: { ...e, sheet: { ...e.sheet, items: stackItem(e.sheet?.items ?? [], { ...item, quantity: count }, newId) } },
  };
}
