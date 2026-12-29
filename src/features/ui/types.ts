export type DrawerType = "spell" | "monster" | "item" | "roster" | "homebrew";

export type UIState = {
  isSearchOpen: boolean;
  activeDrawer: { type: DrawerType; index: string } | null;
  filters: Record<string, string>;
};
