import type { RecentItem } from "../types";
import type { AppStatus } from "../../../app/state/lib/status";

export type DashboardAction =
  | { type: "DASHBOARD_SET_STATUS"; payload: { status: AppStatus; error?: string | null } }
  | { type: "DASHBOARD_UPDATE_NOTES"; payload: string }
  | { type: "DASHBOARD_ADD_RECENT"; payload: Omit<RecentItem, "at"> };
