import { useCallback, useEffect, useState } from "react";
import { persistenceService } from "../../../shared/persistence/persistence.service";
import type { EncounterTemplate, HomebrewMonster } from "../types";

const upsert = <T extends { id: string }>(list: T[], item: T) => [
  item,
  ...list.filter((x) => x.id !== item.id),
];

/** Template di incontri e mostri personalizzati salvati in IndexedDB. */
export function useEncounterLibrary() {
  const [templates, setTemplates] = useState<EncounterTemplate[]>([]);
  const [homebrew, setHomebrew] = useState<HomebrewMonster[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([persistenceService.getSavedEncounters(), persistenceService.getCustomMonsters()])
      .then(([savedTemplates, savedMonsters]) => {
        if (cancelled) return;
        setTemplates(savedTemplates);
        setHomebrew(savedMonsters);
      })
      .catch((e) => {
        console.error(e);
        if (!cancelled) setError("Impossibile leggere i dati salvati.");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /** Aggiorna la lista solo se l'archivio ha confermato. Restituisce l'esito. */
  const run = useCallback(async (write: () => Promise<void>, onDone: () => void) => {
    try {
      await write();
      onDone();
      setError("");
      return true;
    } catch (e) {
      console.error(e);
      setError("Operazione non riuscita: i dati salvati non sono cambiati.");
      return false;
    }
  }, []);

  const saveTemplate = useCallback((template: EncounterTemplate) =>
    run(() => persistenceService.saveEncounter(template), () => setTemplates((p) => upsert(p, template))), [run]);

  const removeTemplate = useCallback((id: string) =>
    run(() => persistenceService.removeEncounter(id), () => setTemplates((p) => p.filter((x) => x.id !== id))), [run]);

  const saveHomebrew = useCallback((monster: HomebrewMonster) =>
    run(() => persistenceService.saveCustomMonster(monster), () => setHomebrew((p) => upsert(p, monster))), [run]);

  const removeHomebrew = useCallback((id: string) =>
    run(() => persistenceService.removeCustomMonster(id), () => setHomebrew((p) => p.filter((x) => x.id !== id))), [run]);

  return { templates, homebrew, error, saveTemplate, removeTemplate, saveHomebrew, removeHomebrew };
}
