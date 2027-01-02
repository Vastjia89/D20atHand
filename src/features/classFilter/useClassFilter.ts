import { useFilterParams } from "../../shared/hooks/useFilterParams";
import { matchClass } from "../../shared/srd/classes";
import { classLevels } from "../roster/rules";
import { useRoster } from "../roster/hooks/useRoster";

/** La classe scelta, direttamente o attraverso un personaggio salvato. */
export function useClassFilter() {
  const { params, update } = useFilterParams();
  const { entities } = useRoster();
  const characters = entities.filter((e) => matchClass(e.className));
  const character = characters.find((e) => e.id === params.get("pg")) ?? null;
  const className = matchClass(character?.className ?? params.get("classe") ?? "");
  const chosen = Number(params.get("liv"));
  const level = character ? classLevels(character)[0]?.level ?? 1 : className && chosen >= 1 && chosen <= 20 ? chosen : null;
  /** Tutte le classi da considerare: più di una solo per un personaggio multiclasse. */
  const classes = character ? classLevels(character) : className ? [{ name: className, level }] : [];
  return { params, update, characters, character, className, level, classes };
}

export type ClassFilterState = ReturnType<typeof useClassFilter>;
