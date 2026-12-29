import type { AsyncFeatureState } from "../../app/state/lib/status";

export type RecentItem = {
  index: string;
  name: string;
  type: "spell" | "monster" | "item";
  category?: string;
  at: number;
};

export type DashboardState = AsyncFeatureState & {
  sessionNotes: string;
  recentItems: RecentItem[];
};
