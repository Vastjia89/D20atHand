import { useUI } from "../../ui/hooks/useUI";
import type { EncounterSource } from "../types";

/** Funzione che apre la scheda della creatura, se ne ha una. */
export function useOpenSheet() {
  const { openDrawer } = useUI();
  return (source?: EncounterSource): (() => void) | undefined => {
    if (!source) return undefined;
    if ("rosterId" in source) return () => openDrawer("roster", source.rosterId);
    if ("homebrewId" in source) return () => openDrawer("homebrew", source.homebrewId);
    // Gli incontri salvati prima del compendio italiano non hanno un riferimento valido.
    if (!("srdId" in source)) return undefined;
    return () => openDrawer("monster", source.srdId);
  };
}
