import type { Theme } from "../types";

export type SettingsAction =
  | { type: "SET_THEME"; payload: Theme }
  | { type: "SET_LANGUAGE"; payload: "en" | "it" }
  | { type: "TOGGLE_DICE_DETAILS" };
