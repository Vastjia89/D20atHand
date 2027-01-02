import type { AppState } from "./app.types";

import { initialSettingsState } from "../../features/settings/state/settings.reducer";
import { initialUIState } from "../../features/ui/state/ui.reducer";
import { initialFavoritesState } from "../../features/favorites/state/favorites.reducer";
import { initialEncounterState } from "../../features/encounter/state/encounter.reducer";
import { initialRosterState } from "../../features/roster/state/roster.reducer";
import { initialDashboardState } from "../../features/dashboard/state/dashboard.reducer";
import { initialImagesState } from "../../features/images/state/images.reducer";
import { initialSessionState } from "../../features/session/session.reducer";
import { initialCampaignState } from "../../features/campaign/campaign.reducer";
import { restoreScreen } from "../../features/players/screen.reducer";

export const initialAppState: AppState = {
  settings: initialSettingsState,
  ui: initialUIState,
  favorites: initialFavoritesState,
  encounter: initialEncounterState,
  roster: initialRosterState,
  dashboard: initialDashboardState,
  images: initialImagesState,
  session: initialSessionState,
  campaign: initialCampaignState,
  screen: restoreScreen(),
};
