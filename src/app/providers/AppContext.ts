import { createContext } from "react";
import type { AppState } from "../state/app.types";
import type { AppAction } from "../state/app.actions";

export type AppContextValue = {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
};

export const AppContext = createContext<AppContextValue | null>(null);
