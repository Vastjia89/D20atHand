import { useEffect, useMemo, useReducer, useState } from "react";
import { rootReducer } from "../state/rootReducer";
import { initialAppState } from "../state/initialState";
import { AppContext } from "./AppContext";
import { persistenceService } from "../../shared/persistence/persistence.service";

function reportSaveError(error: unknown) {
  console.error("Salvataggio locale non riuscito:", error);
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [isInitializing, setIsInitializing] = useState(true);
  const [state, dispatch] = useReducer(rootReducer, initialAppState);
  const { settings, favorites, encounter, dashboard, session, campaign } = state;
  const { entities, activeIndex, round, isCombatActive, log } = encounter;

  useEffect(() => {
    let cancelled = false;

    async function initStorage() {
      try {
        await persistenceService.init();
        const payload = await persistenceService.loadAppData();
        if (!cancelled) dispatch({ type: "UPDATE_FROM_BACKEND", payload });
      } catch (error) {
        // Senza archivio locale (es. bloccato dal browser) l'app resta usabile.
        console.error("Caricamento dei dati locali non riuscito:", error);
      } finally {
        if (!cancelled) setIsInitializing(false);
      }
    }

    initStorage();
    return () => {
      cancelled = true;
    };
  }, []);

  // Salvataggi: partono solo a caricamento finito, per non sovrascrivere i dati con lo stato vuoto.
  useEffect(() => {
    if (!isInitializing) persistenceService.saveSettings(settings).catch(reportSaveError);
  }, [settings, isInitializing]);

  useEffect(() => {
    if (!isInitializing) persistenceService.saveFavorites(favorites.indices).catch(reportSaveError);
  }, [favorites.indices, isInitializing]);

  useEffect(() => {
    if (!isInitializing) persistenceService.saveRecentItems(dashboard.recentItems).catch(reportSaveError);
  }, [dashboard.recentItems, isInitializing]);

  useEffect(() => {
    if (!isInitializing) persistenceService.saveSessionNote(dashboard.sessionNotes).catch(reportSaveError);
  }, [dashboard.sessionNotes, isInitializing]);

  useEffect(() => {
    if (!isInitializing) persistenceService.saveSession(session).catch(reportSaveError);
  }, [session, isInitializing]);

  useEffect(() => {
    if (!isInitializing) persistenceService.saveCampaign(campaign).catch(reportSaveError);
  }, [campaign, isInitializing]);

  useEffect(() => {
    if (isInitializing) return;
    persistenceService
      .saveActiveEncounter({ entities, activeIndex, round, isCombatActive, log })
      .catch(reportSaveError);
  }, [entities, activeIndex, round, isCombatActive, log, isInitializing]);

  const value = useMemo(() => ({ state, dispatch }), [state, dispatch]);

  if (isInitializing) {
    return <div>Caricamento dati locali...</div>;
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
