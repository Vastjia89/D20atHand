import type { Race } from "../../shared/srd/types";

const PLAIN_TRAITS = ["Incremento dei punteggi di caratteristica", "Allineamento", "Età", "Taglia", "Velocità", "Linguaggi"];

/** Tratti di razza e sottorazza, senza quelli già scritti altrove nella scheda. */
export const raceTraits = (race: Race, subrace?: string) =>
  [...race.traits, ...(race.subraces.find((s) => s.name === subrace)?.traits ?? [])].filter((t) => !PLAIN_TRAITS.includes(t.name));
