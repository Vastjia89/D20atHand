import { useMemo, useReducer, type ReactNode } from "react";
import { AppContext } from "../../app/providers/AppContext";
import { initialAppState } from "../../app/state/initialState";
import { rootReducer } from "../../app/state/rootReducer";

/** Uno stato vuoto e solo in memoria: fa funzionare sul telefono i moduli della scheda, senza toccare alcun archivio. */
export function PlayerAppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(rootReducer, initialAppState);
  const value = useMemo(() => ({ state, dispatch }), [state]);
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
