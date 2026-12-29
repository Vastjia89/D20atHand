export type Theme = "light" | "dark";

export type SettingsState = {
  theme: Theme;
  showDiceDetails: boolean;
  language: "en" | "it";
};
