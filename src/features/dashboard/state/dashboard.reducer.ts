import type { DashboardState } from "../types";
import type { DashboardAction } from "./dashboard.actions";

export const initialDashboardState: DashboardState = {
  status: "idle",
  error: null,
  sessionNotes: "",
  recentItems: [],
};

export function dashboardReducer(
  state: DashboardState = initialDashboardState,
  action: DashboardAction
): DashboardState {
  switch (action.type) {
    case "DASHBOARD_SET_STATUS":
      return { ...state, status: action.payload.status, error: action.payload.error ?? null };

    case "DASHBOARD_UPDATE_NOTES":
      return { ...state, sessionNotes: action.payload };

    case "DASHBOARD_ADD_RECENT": {
      const items = [
        { ...action.payload, at: Date.now() },
        ...state.recentItems.filter(
          // "Scudo" è sia un incantesimo sia un oggetto: conta anche il tipo.
          ({ index, type, category }) =>
            index !== action.payload.index || type !== action.payload.type || category !== action.payload.category
        ),
      ].slice(0, 10);
      return { ...state, recentItems: items };
    }

    default:
      return state;
  }
}
