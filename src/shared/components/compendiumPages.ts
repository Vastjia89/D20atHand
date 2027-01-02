export const COMPENDIUM_PAGES = [
  { to: "/spells", label: "Incantesimi" },
  { to: "/monsters", label: "Mostri" },
  { to: "/items", label: "Oggetti" },
];

/** Vale anche per la pagina di una singola voce, per esempio /spells/scudo. */
export const isCompendiumPage = (path: string) => COMPENDIUM_PAGES.some((p) => path === p.to || path.startsWith(`${p.to}/`));
