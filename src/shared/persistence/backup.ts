import { TONES } from "../../features/bonds/bonds";
import { AGO_UNITS } from "../../features/calendar/calendar";
import type { CampaignState } from "../../features/campaign/campaign.reducer";
import type { RecentItem } from "../../features/dashboard/types";
import type { ActiveEncounter, EncounterTemplate, HomebrewMonster } from "../../features/encounter/types";
import type { RosterEntity } from "../../features/roster/types";
import type { SessionState } from "../../features/session/session.reducer";

export type Backup = {
  app: "d20-at-hand";
  version: 1;
  createdAt: string;
  roster: RosterEntity[];
  customMonsters: HomebrewMonster[];
  encounterTemplates: EncounterTemplate[];
  activeEncounter: ActiveEncounter | null;
  favorites: string[];
  recentItems: RecentItem[];
  sessionNotes: string;
  /** Assente nelle copie più vecchie. */
  images?: Record<string, string>;
  /** Scalette e timer. Assente nelle copie più vecchie. */
  session?: SessionState;
  /** Diario della campagna. Assente nelle copie più vecchie. */
  campaign?: CampaignState;
};

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isNumber = (v: unknown) => typeof v === "number";
const isText = (v: unknown) => typeof v === "string";
const isEntityList = (v: unknown) =>
  Array.isArray(v) && v.every((x) => isObject(x) && typeof x.id === "string" && typeof x.name === "string");

/** Solo immagini contenute nel file: mai indirizzi esterni. */
const isImageMap = (v: unknown) =>
  isObject(v) && Object.values(v).every((x) => typeof x === "string" && /^data:image\/(webp|jpeg|png);base64,/.test(x));

const isSession = (v: unknown) =>
  isObject(v) &&
  isEntityList(v.plans) &&
  (v.plans as unknown[]).every((p) => isObject(p) && isOptional(p.campaignId, isText) && (p.secret === undefined || typeof p.secret === "string") && Array.isArray(p.scenes) && p.scenes.every((s) =>
    isObject(s) && typeof s.id === "string" && typeof s.title === "string" && typeof s.minutes === "number" && typeof s.spent === "number" &&
    (s.events === undefined || (Array.isArray(s.events) && s.events.every((e) =>
      isObject(e) && typeof e.id === "string" && typeof e.text === "string" && typeof e.at === "number" && isOptional(e.day, isNumber) && isOptional(e.who, isStringList)))) &&
    (s.cast === undefined || (isEntityList(s.cast) && (s.cast as Record<string, unknown>[]).every((m) => typeof m.count === "number" && isObject(m.source)))))) &&
  isEntityList(v.timers) &&
  (v.live === null || (isObject(v.live) && typeof v.live.planId === "string" && typeof v.live.sceneId === "string"));

const isNumberMap = (v: unknown) => isObject(v) && Object.values(v).every((x) => typeof x === "number");
const isOptional = (v: unknown, check: (v: unknown) => boolean) => v === undefined || check(v);

/** Le schede complete: controlla le parti che l'app scorre o somma. */
const isSheet = (v: unknown) =>
  isObject(v) &&
  isOptional(v.saves, isStringList) && isOptional(v.skills, isNumberMap) && isOptional(v.spent, isNumberMap) && isOptional(v.coins, isNumberMap) &&
  isOptional(v.slotsSpent, (x) => Array.isArray(x) && x.every((n) => typeof n === "number")) &&
  isOptional(v.spells, (x) => Array.isArray(x) && x.every((s) => isObject(s) && typeof s.id === "string")) &&
  isOptional(v.items, isItemList) && isOptional(v.resources, isEntityList) && isOptional(v.otherDiceSpent, isNumberMap) && isOptional(v.fromMagic, isMagicPart) &&
  isOptional(v.multiclass, (x) => Array.isArray(x) && x.every((m) => isObject(m) && isText(m.className) && Number.isInteger(m.level) && (m.level as number) >= 1 && (m.level as number) <= 19));

const isMagicPart = (v: unknown) => isObject(v) && typeof v.hp === "number" && typeof v.initiative === "number";
const isItemList = (v: unknown) =>
  isEntityList(v) && (v as Record<string, unknown>[]).every((i) =>
    typeof i.quantity === "number" && isOptional(i.bonus, (n) => typeof n === "number") && isOptional(i.base, isText) && isOptional(i.variant, isText));

/** Bottino, calendario e note di una campagna. */
const isBook = (v: unknown) =>
  isObject(v) && isOptional(v.notes, isText) &&
  isOptional(v.loot, (x) => isObject(x) && isNumberMap(x.coins) && isItemList(x.items)) &&
  isOptional(v.calendar, (x) => isObject(x) && typeof x.day === "number" && Array.isArray(x.events) &&
    x.events.every((e) => isObject(e) && isText(e.id) && isText(e.text) && typeof e.day === "number" && isOptional(e.who, isStringList))) &&
  isOptional(v.past, (x) => Array.isArray(x) && x.every((e) => isObject(e) && isText(e.id) && isText(e.text) && typeof e.n === "number" && isText(e.unit) && (e.unit as string) in AGO_UNITS && isOptional(e.who, isStringList)));

const isBond = (v: unknown) =>
  isObject(v) && [v.id, v.from, v.to].every(isText) && Array.isArray(v.steps) && v.steps.length > 0 &&
  v.steps.every((s) => isObject(s) && isText(s.label) && isText(s.tone) && (s.tone as string) in TONES && isOptional(s.day, isNumber));

const isMap = (v: unknown) =>
  isObject(v) && isText(v.id) && isText(v.name) && isOptional(v.campaignId, isText) && typeof v.isCovered === "boolean" &&
  isEntityList(v.zones) && (v.zones as Record<string, unknown>[]).every((z) => typeof z.isOpen === "boolean" && [z.x, z.y, z.w, z.h].every((n) => typeof n === "number"));

const isStringList = (v: unknown) => Array.isArray(v) && v.every((x) => typeof x === "string");

const isCampaign = (v: unknown) =>
  isObject(v) && isEntityList(v.entries) &&
  isOptional(v.npcMerge, (m) => m === "off" || (isObject(m) && isNumber(m.at) && isNumber(m.linked) && isNumber(m.created))) &&
  isOptional(v.books, (b) => isObject(b) && Object.values(b).every(isBook)) &&
  isOptional(v.bonds, (b) => Array.isArray(b) && b.every(isBond)) &&
  isOptional(v.maps, (m) => Array.isArray(m) && m.every(isMap)) &&
  (v.campaigns === undefined || (isEntityList(v.campaigns) && (v.campaigns as Record<string, unknown>[]).every((c) => typeof c.name === "string" && isOptional(c.story, isText) && isOptional(c.pacts, isText)))) &&
  (v.entries as Record<string, unknown>[]).every((e) =>
    typeof e.kind === "string" && typeof e.text === "string" && isStringList(e.links) && isStringList(e.plans) && isOptional(e.rosterId, isText) && isOptional(e.role, isText) && isOptional(e.campaignId, isText) && isOptional(e.dueDay, (d) => typeof d === "number") &&
    (e.secret === undefined || typeof e.secret === "string"));

const isLog = (v: unknown) => Array.isArray(v) && v.every((x) => isObject(x) && typeof x.n === "number" && typeof x.text === "string");

/** Controlla il file prima di toccare i dati salvati. Lancia un errore se non è una copia valida. */
export function parseBackup(text: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Il file non è leggibile.");
  }

  if (!isObject(data) || data.app !== "d20-at-hand") throw new Error("Questo file non è una copia di D20 at Hand.");
  if (data.version !== 1) throw new Error("Questa copia viene da una versione dell'app non supportata.");

  const { activeEncounter: fight } = data;
  const isValid =
    isEntityList(data.roster) &&
    (data.roster as Record<string, unknown>[]).every((e) => isOptional(e.sheet, isSheet)) &&
    isEntityList(data.customMonsters) &&
    isEntityList(data.encounterTemplates) &&
    Array.isArray(data.favorites) &&
    data.favorites.every((x) => typeof x === "string") &&
    Array.isArray(data.recentItems) &&
    data.recentItems.every(isObject) &&
    typeof data.sessionNotes === "string" &&
    (data.images === undefined || isImageMap(data.images)) &&
    (data.session === undefined || isSession(data.session)) &&
    (data.campaign === undefined || isCampaign(data.campaign)) &&
    (fight === null ||
      (isObject(fight) &&
        isEntityList(fight.entities) &&
        (fight.log === undefined || isLog(fight.log)) &&
        typeof fight.activeIndex === "number" &&
        typeof fight.round === "number"));
  if (!isValid) throw new Error("La copia è incompleta o danneggiata.");

  return data as Backup;
}
