import type { CampaignState } from "../../features/campaign/campaign.reducer";
import type { ScreenState } from "../../features/players/screen.reducer";
import type { SessionState } from "../../features/session/session.reducer";
import type { ImagesState } from "../../features/images/state/images.reducer";
// Tipi = "contratto" dello stato globale.
import type { EncounterState } from "../../features/encounter/types";
import type { RosterState } from "../../features/roster/types";
import type { DashboardState } from "../../features/dashboard/types";
import type { SettingsState } from "../../features/settings/types";
import type { UIState } from "../../features/ui/types";
import type { FavoritesState } from "../../features/favorites/types";

export type AppState = {
  // Config & UI State
  settings: SettingsState;
  ui: UIState;
  favorites: FavoritesState;

  // Domain State (with Status)
  encounter: EncounterState;
  roster: RosterState;
  dashboard: DashboardState;
  images: ImagesState;
  session: SessionState;
  campaign: CampaignState;
  /** Schermo dei giocatori: vale solo per la scheda del browser aperta. */
  screen: ScreenState;
};
