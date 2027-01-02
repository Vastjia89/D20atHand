import { isDead, isOut, isStable, maxHp } from "../encounter/combatRules";
import { sourceKey } from "../encounter/combatants";
import type { ActiveEncounter, EncounterEntity } from "../encounter/types";
import type { ScreenState } from "./screen.reducer";

export type PlayerRow = {
  id: string;
  name: string;
  image?: string;
  isActive: boolean;
  isOut: boolean;
  status?: string;
  conditions: string[];
  /** Solo per i personaggi dei giocatori. */
  hp?: { current: number; max: number };
};

/** Tutto ciò che esce verso lo schermo dei giocatori. Quello che non è qui, non può comparire. */
export type PlayerView =
  | { mode: "logo" }
  | { mode: "image"; image: string }
  | { mode: "text"; text: string }
  | { mode: "fight"; round: number; rows: PlayerRow[] };

function status(e: EncounterEntity): string | undefined {
  if (isDead(e)) return "Morto";
  if (isStable(e)) return "Stabile";
  if (e.type === "pc") return e.hpCurrent === 0 ? "Morente" : undefined;
  return isOut(e) ? "Sconfitto" : undefined;
}

/**
 * Costruisce la vista campo per campo, senza mai copiare un combattente intero:
 * punti ferita e note dei mostri, creature nascoste e segreti restano al Master.
 */
export function buildPlayerView(
  screen: ScreenState,
  fight: ActiveEncounter,
  imageOf: (key: string) => string | undefined
): PlayerView {
  if (screen.mode === "image" && screen.image) return { mode: "image", image: screen.image };
  if (screen.mode === "text" && screen.text.trim()) return { mode: "text", text: screen.text };
  if (screen.mode !== "fight" || fight.entities.length === 0) return { mode: "logo" };

  const activeId = fight.entities[fight.activeIndex]?.id;
  const visible = fight.entities.filter((e) => !e.hidden);
  // I combattimenti salvati prima di questa funzione non hanno numeri: vale la posizione tra i mostri
  const others = visible.filter((e) => e.type !== "pc");
  const rows = visible.map((e): PlayerRow => {
    const isPlayer = e.type === "pc";
    return {
      id: e.id,
      name: isPlayer || screen.showMonsterNames ? e.name : `Creatura ${e.number ?? others.indexOf(e) + 1}`,
      image: imageOf(sourceKey(e.source)),
      isActive: e.id === activeId,
      isOut: isOut(e),
      status: status(e),
      conditions: e.conditions,
      ...(isPlayer && { hp: { current: e.hpCurrent, max: maxHp(e) } }),
    };
  });
  return { mode: "fight", round: fight.round, rows };
}
