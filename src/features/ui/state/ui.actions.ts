import type { DrawerType } from "../types";

export type UIAction =
  | { type: "UI_TOGGLE_SEARCH"; payload?: boolean }
  | { type: "UI_OPEN_DRAWER"; payload: { type: DrawerType; index: string } }
  | { type: "UI_CLOSE_DRAWER" }
  | { type: "UI_SET_FILTER"; payload: { key: string; value: string } };
