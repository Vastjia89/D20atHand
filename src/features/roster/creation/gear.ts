import type { Equipment } from "../../../shared/srd/types";

/**
 * Equipaggiamento iniziale delle classi, dalle liste dell'SRD.
 * Per ogni riga della lista ci sono le alternative (a), (b)...; ogni alternativa è un elenco di voci:
 * l'id del compendio, oppure "?gruppo" quando la scelta è libera. "*n" è la quantità.
 */
export const STARTING_GEAR: Record<string, string[][][]> = {
  Barbaro: [
    [["ascia-bipenne"], ["?guerra-mischia"]],
    [["ascia*2"], ["?semplice"]],
    [["dotazione-da-esploratore", "giavellotto*4"]],
  ],
  Bardo: [
    [["stocco"], ["spada-lunga"], ["?semplice"]],
    [["dotazione-da-diplomatico"], ["dotazione-da-intrattenitore"]],
    [["liuto"], ["?strumento"]],
    [["cuoio", "pugnale"]],
  ],
  Chierico: [
    [["mazza"], ["martello-da-guerra"]],
    [["corazza-a-scaglie"], ["cuoio"], ["cotta-di-maglia"]],
    [["balestra-leggera", "munizioni-quadrelli-da-balestra-20"], ["?semplice"]],
    [["dotazione-da-sacerdote"], ["dotazione-da-esploratore"]],
    [["scudo", "?simbolo"]],
  ],
  Druido: [
    [["scudo"], ["?semplice"]],
    [["scimitarra"], ["?semplice-mischia"]],
    [["cuoio", "dotazione-da-esploratore", "?druidico"]],
  ],
  Guerriero: [
    [["cotta-di-maglia"], ["cuoio", "arco-lungo", "munizioni-frecce-20"]],
    [["?guerra", "scudo"], ["?guerra", "?guerra"]],
    [["balestra-leggera", "munizioni-quadrelli-da-balestra-20"], ["ascia*2"]],
    [["dotazione-da-avventuriero"], ["dotazione-da-esploratore"]],
  ],
  Ladro: [
    [["stocco"], ["spada-corta"]],
    [["arco-corto", "faretra", "munizioni-frecce-20"], ["spada-corta"]],
    [["dotazione-da-scassinatore"], ["dotazione-da-avventuriero"], ["dotazione-da-esploratore"]],
    [["cuoio", "pugnale*2", "arnesi-da-scasso"]],
  ],
  Mago: [
    [["bastone-ferrato"], ["pugnale"]],
    [["borsa-per-componenti"], ["?arcano"]],
    [["dotazione-da-studioso"], ["dotazione-da-esploratore"]],
    [["libro-degli-incantesimi"]],
  ],
  Monaco: [
    [["spada-corta"], ["?semplice"]],
    [["dotazione-da-avventuriero"], ["dotazione-da-esploratore"]],
    [["dardo*10"]],
  ],
  Paladino: [
    [["?guerra", "scudo"], ["?guerra", "?guerra"]],
    [["giavellotto*5"], ["?semplice-mischia"]],
    [["dotazione-da-sacerdote"], ["dotazione-da-esploratore"]],
    [["cotta-di-maglia", "?simbolo"]],
  ],
  Ranger: [
    [["corazza-a-scaglie"], ["cuoio"]],
    [["spada-corta*2"], ["?semplice-mischia", "?semplice-mischia"]],
    [["dotazione-da-avventuriero"], ["dotazione-da-esploratore"]],
    [["arco-lungo", "faretra", "munizioni-frecce-20"]],
  ],
  Stregone: [
    [["balestra-leggera", "munizioni-quadrelli-da-balestra-20"], ["?semplice"]],
    [["borsa-per-componenti"], ["?arcano"]],
    [["dotazione-da-avventuriero"], ["dotazione-da-esploratore"]],
    [["pugnale*2"]],
  ],
  Warlock: [
    [["balestra-leggera", "munizioni-quadrelli-da-balestra-20"], ["?semplice"]],
    [["borsa-per-componenti"], ["?arcano"]],
    [["dotazione-da-studioso"], ["dotazione-da-avventuriero"]],
    [["cuoio", "?semplice", "pugnale*2"]],
  ],
};

export const GEAR_GROUPS: Record<string, { label: string; has: (e: Equipment) => boolean }> = {
  guerra: { label: "Arma da guerra", has: (e) => /^Armi.*da guerra$/.test(e.category) },
  "guerra-mischia": { label: "Arma da guerra da mischia", has: (e) => e.category === "Armi da mischia da guerra" },
  semplice: { label: "Arma semplice", has: (e) => /^Armi.*semplici$/.test(e.category) },
  "semplice-mischia": { label: "Arma semplice da mischia", has: (e) => e.category === "Armi da mischia semplici" },
  strumento: { label: "Strumento musicale", has: (e) => e.category === "Strumenti musicali" },
  simbolo: { label: "Simbolo sacro", has: (e) => e.id.startsWith("simbolo-sacro") },
  arcano: { label: "Focus arcano", has: (e) => e.id.startsWith("focus-arcano") },
  druidico: { label: "Focus druidico", has: (e) => e.id.startsWith("focus-druidico") },
};

export function parsePart(part: string) {
  const [name, quantity = "1"] = part.split("*");
  return { group: name.startsWith("?") ? name.slice(1) : null, id: name, quantity: Number(quantity) };
}
