import type { AppState } from "./app.types";

import { settingsReducer } from "../../features/settings/state/settings.reducer";
import type { SettingsAction } from "../../features/settings/state/settings.actions";

import { uiReducer } from "../../features/ui/state/ui.reducer";
import type { UIAction } from "../../features/ui/state/ui.actions";

import { favoritesReducer } from "../../features/favorites/state/favorites.reducer";
import type { FavoritesAction } from "../../features/favorites/state/favorites.actions";

import { encounterReducer } from "../../features/encounter/state/encounter.reducer";
import type { EncounterAction } from "../../features/encounter/state/encounter.actions";

import { rosterReducer } from "../../features/roster/state/roster.reducer";
import type { RosterAction } from "../../features/roster/state/roster.actions";

import { dashboardReducer } from "../../features/dashboard/state/dashboard.reducer";
import type { DashboardAction } from "../../features/dashboard/state/dashboard.actions";

import { imagesReducer, type ImagesAction } from "../../features/images/state/images.reducer";
import { sessionReducer, type SessionAction } from "../../features/session/session.reducer";
import { campaignReducer, type CampaignAction } from "../../features/campaign/campaign.reducer";
import { screenReducer, type ScreenAction } from "../../features/players/screen.reducer";

/** Dati ricaricati dall'archivio locale: ogni sezione può essere assente o parziale. */
export type StoredAppData = {
  [K in Exclude<keyof AppState, "ui" | "images" | "screen">]?: Partial<AppState[K]>;
} & { images?: AppState["images"] };

export type AppAction =
  | SettingsAction
  | UIAction
  | FavoritesAction
  | EncounterAction
  | RosterAction
  | DashboardAction
  | ImagesAction
  | SessionAction
  | CampaignAction
  | ScreenAction
  | { type: "UPDATE_FROM_BACKEND"; payload: StoredAppData };

export function rootReducer(state: AppState, action: AppAction): AppState {
  if (action.type === "UPDATE_FROM_BACKEND") {
    const { settings, favorites, encounter, roster, dashboard, images, session, campaign } = action.payload;
    return {
      ...state,
      settings: { ...state.settings, ...settings },
      favorites: { ...state.favorites, ...favorites },
      encounter: { ...state.encounter, ...encounter },
      roster: { ...state.roster, ...roster },
      dashboard: { ...state.dashboard, ...dashboard },
      images: images ?? state.images,
      session: { ...state.session, ...session },
      campaign: { ...state.campaign, ...campaign },
    };
  }

  return {
    settings: settingsReducer(state.settings, action as SettingsAction),
    ui: uiReducer(state.ui, action as UIAction),
    favorites: favoritesReducer(state.favorites, action as FavoritesAction),
    encounter: encounterReducer(state.encounter, action as EncounterAction),
    roster: rosterReducer(state.roster, action as RosterAction),
    dashboard: dashboardReducer(state.dashboard, action as DashboardAction),
    images: imagesReducer(state.images, action as ImagesAction),
    session: sessionReducer(state.session, action as SessionAction),
    campaign: campaignReducer(state.campaign, action as CampaignAction),
    screen: screenReducer(state.screen, action as ScreenAction),
  };
}
