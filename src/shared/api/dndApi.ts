import { getCache, setCache } from "./cache";

const BASE = "https://www.dnd5eapi.co/api/2014";
const MAX_AGE = 1000 * 60 * 30; // 30 minuti

async function fetchJson<T>(path: string): Promise<T> {
  const url = `${BASE}${path}`;

  const cached = getCache<T>(url, MAX_AGE);
  if (cached) return cached;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`API error ${res.status} for ${url}`);

  const data = (await res.json()) as T;
  setCache(url, data);
  return data;
}

// =====================
// Shared API types
// =====================
export type ApiListItem = {
  index: string;
  name: string;
  url: string;
};

export type ApiListResponse = {
  count: number;
  results: ApiListItem[];
};

export type ApiRef = {
  index: string;
  name: string;
  url: string;
};

// =====================
// Spells
// =====================
export type Spell = {
  index: string;
  name: string;
  level: number;
  desc: string[];
  range: string;
  duration: string;
  casting_time: string;
  components: string[];
  ritual: boolean;
  concentration: boolean;
  school?: ApiRef;
  classes?: ApiRef[];
};

export function listSpells() {
  return fetchJson<ApiListResponse>("/spells");
}

export function getSpell(index: string) {
  return fetchJson<Spell>(`/spells/${index}`);
}

// =====================
// Monsters
// =====================
export type MonsterListItem = ApiListItem;
export type MonsterListResponse = ApiListResponse;

export type Monster = {
  index: string;
  name: string;
  size: string;
  type: string;
  alignment: string;
  armor_class: Array<{ type: string; value: number }>;
  hit_points: number;
  hit_dice: string;
  challenge_rating: number;
  actions?: Array<{ name: string; desc: string }>;
  special_abilities?: Array<{ name: string; desc: string }>;
};

export function listMonsters() {
  return fetchJson<MonsterListResponse>("/monsters");
}

export function getMonster(index: string) {
  return fetchJson<Monster>(`/monsters/${index}`);
}
// =====================
// Compendium (generic)
// =====================
export type ApiEndpoints = Record<string, string>; 
// esempio: { "spells": "/api/2014/spells", "monsters": "/api/2014/monsters", ... }

export function listEndpoints() {
  // ritorna mappa endpoint -> url
  return fetchJson<ApiEndpoints>("/");
}

export function listByEndpoint(endpoint: string) {
  // endpoint esempio: "spells", "equipment", "classes"...
  return fetchJson<ApiListResponse>(`/${endpoint}`);
}

export function getByEndpoint<T>(endpoint: string, index: string) {
  return fetchJson<T>(`/${endpoint}/${index}`);
}

// =====================
// Items (Equipment / Magic Items / Weapon Properties)
// =====================

// Equipment
export type Equipment = {
  index: string;
  name: string;
  equipment_category?: { index: string; name: string; url: string };
  gear_category?: { index: string; name: string; url: string };
  weapon_category?: string;
  weapon_range?: string;
  category_range?: string;
  cost?: { quantity: number; unit: string };
  damage?: { damage_dice: string; damage_type: { index: string; name: string; url: string } };
  range?: { normal: number; long?: number };
  weight?: number;
  properties?: Array<{ index: string; name: string; url: string }>;
  desc?: string[];
};

// Equipment Categories
export type EquipmentCategory = {
  index: string;
  name: string;
  equipment: Array<{ index: string; name: string; url: string }>;
};

// Magic Items
export type MagicItem = {
  index: string;
  name: string;
  equipment_category?: { index: string; name: string; url: string };
  desc?: string[];
  rarity?: { name: string };
  variant?: boolean;
};

// Weapon Properties
export type WeaponProperty = {
  index: string;
  name: string;
  desc?: string[];
};

export function listEquipment() {
  return fetchJson<ApiListResponse>("/equipment");
}
export function getEquipment(index: string) {
  return fetchJson<Equipment>(`/equipment/${index}`);
}

export function listEquipmentCategories() {
  return fetchJson<ApiListResponse>("/equipment-categories");
}
export function getEquipmentCategory(index: string) {
  return fetchJson<EquipmentCategory>(`/equipment-categories/${index}`);
}

export function listMagicItems() {
  return fetchJson<ApiListResponse>("/magic-items");
}
export function getMagicItem(index: string) {
  return fetchJson<MagicItem>(`/magic-items/${index}`);
}

export function listWeaponProperties() {
  return fetchJson<ApiListResponse>("/weapon-properties");
}
export function getWeaponProperty(index: string) {
  return fetchJson<WeaponProperty>(`/weapon-properties/${index}`);
}
