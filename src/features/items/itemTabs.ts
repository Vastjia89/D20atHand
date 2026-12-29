export type ItemsTab = "equipment" | "magic-items" | "weapon-properties";

export const ITEM_TAB_LABELS: Record<ItemsTab, string> = {
  equipment: "Equipaggiamento",
  "magic-items": "Oggetti Magici",
  "weapon-properties": "Proprietà delle Armi",
};

export function isItemsTab(value: string | null | undefined): value is ItemsTab {
  return !!value && value in ITEM_TAB_LABELS;
}
