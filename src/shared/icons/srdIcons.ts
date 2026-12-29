import type { SrdFile } from "../srd/srd";
import type { SrdEntry } from "../srd/types";

/** Icone di game-icons.net (CC BY 3.0): autori citati in SrdCredits. */
const files = import.meta.glob<string>("./compendio/*.svg", { eager: true, query: "?url&no-inline", import: "default" });

export function iconUrl(name: string): string | undefined {
  return files[`./compendio/${name}.svg`];
}

const MONSTERS: Record<string, string> = {
  Aberrazione: "gooey-eyed-sun",
  Umanoide: "visored-helm",
  Vegetale: "carnivorous-plant",
  Bestia: "paw-print",
  Melma: "slime",
  "Mostruosità": "hydra",
  Costrutto: "rock-golem",
  Elementale: "burning-embers",
  Immondo: "imp-laugh",
  Folletto: "fairy",
  Celestiale: "angel-wings",
  Drago: "dragon-head",
  Gigante: "giant",
  "Non morto": "raise-skeleton",
  Sciame: "wasp-sting",
};

export const DEFAULT_MONSTER_ICON = "hydra";
export const CHARACTER_ICON = "visored-helm";

const EQUIPMENT: Record<string, string> = {
  "Equipaggiamento d'avventura": "backpack",
  Dotazioni: "light-backpack",
  "Armi da mischia semplici": "crossed-swords",
  "Armi da mischia da guerra": "crossed-swords",
  "Armi a distanza semplici": "pocket-bow",
  "Armi a distanza da guerra": "pocket-bow",
  "Armature leggere": "leather-armor",
  "Armature medie": "chain-mail",
  "Armature pesanti": "breastplate",
  Scudi: "roman-shield",
  Strumenti: "toolbox",
  "Strumenti da artigiano": "hammer-nails",
  "Strumenti musicali": "lyre",
  Giochi: "rolling-dices",
  "Cavalcature e altri animali": "horse-head",
  "Finimenti e veicoli da tiro": "old-wagon",
  Imbarcazioni: "sailboat",
};

const MAGIC_ITEMS: Record<string, string> = {
  "Oggetto meraviglioso": "crystal-ball",
  Arma: "rune-sword",
  Armatura: "magic-shield",
  Anello: "diamond-ring",
  Bacchetta: "crystal-wand",
  Bastone: "wizard-staff",
  Verga: "orb-wand",
  Pozione: "standing-potion",
  Pergamena: "tied-scroll",
};

/** Icona del tipo di creatura; undefined se il tipo non è uno di quelli ufficiali. */
export function monsterIcon(type: string): string | undefined {
  const lower = type.toLowerCase();
  const key = Object.keys(MONSTERS).find((k) => lower.startsWith(k.toLowerCase()));
  return key && MONSTERS[key];
}

export function srdIcon(file: SrdFile, entry: SrdEntry): string | undefined {
  if (file === "weapon-properties") return "broadsword";
  if ("category" in entry) return EQUIPMENT[String(entry.category)];
  if (!("type" in entry)) return undefined;
  const type = String(entry.type);
  return file === "monsters" ? monsterIcon(type) : MAGIC_ITEMS[type.split(/[,(]/)[0].trim()];
}
