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
};

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const isEntityList = (v: unknown) =>
  Array.isArray(v) && v.every((x) => isObject(x) && typeof x.id === "string" && typeof x.name === "string");

/** Solo immagini contenute nel file: mai indirizzi esterni. */
const isImageMap = (v: unknown) =>
  isObject(v) && Object.values(v).every((x) => typeof x === "string" && /^data:image\/(webp|jpeg|png);base64,/.test(x));

const isSession = (v: unknown) =>
  isObject(v) &&
  isEntityList(v.plans) &&
  (v.plans as unknown[]).every((p) => isObject(p) && (p.secret === undefined || typeof p.secret === "string") && Array.isArray(p.scenes) && p.scenes.every((s) =>
    isObject(s) && typeof s.id === "string" && typeof s.title === "string" && typeof s.minutes === "number" && typeof s.spent === "number" &&
    (s.events === undefined || (Array.isArray(s.events) && s.events.every((e) =>
      isObject(e) && typeof e.id === "string" && typeof e.text === "string" && typeof e.at === "number"))) &&
    (s.cast === undefined || (isEntityList(s.cast) && (s.cast as Record<string, unknown>[]).every((m) => typeof m.count === "number" && isObject(m.source)))))) &&
  isEntityList(v.timers) &&
  (v.live === null || (isObject(v.live) && typeof v.live.planId === "string" && typeof v.live.sceneId === "string"));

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
    isEntityList(data.customMonsters) &&
    isEntityList(data.encounterTemplates) &&
    Array.isArray(data.favorites) &&
    data.favorites.every((x) => typeof x === "string") &&
    Array.isArray(data.recentItems) &&
    data.recentItems.every(isObject) &&
    typeof data.sessionNotes === "string" &&
    (data.images === undefined || isImageMap(data.images)) &&
    (data.session === undefined || isSession(data.session)) &&
    (fight === null ||
      (isObject(fight) &&
        isEntityList(fight.entities) &&
        typeof fight.activeIndex === "number" &&
        typeof fight.round === "number"));
  if (!isValid) throw new Error("La copia è incompleta o danneggiata.");

  return data as Backup;
}
