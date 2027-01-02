export const CAMPAIGN_PAGES = [
  { to: "/campaign", label: "Panoramica" },
  { to: "/diary", label: "Diario" },
  { to: "/bonds", label: "Legami" },
  { to: "/timeline", label: "Cronologia" },
  { to: "/calendar", label: "Calendario" },
  { to: "/loot", label: "Bottino" },
  { to: "/maps", label: "Mappe" },
];

export const isCampaignPage = (path: string) => CAMPAIGN_PAGES.some((p) => p.to === path);
