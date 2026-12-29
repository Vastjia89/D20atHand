import { useFilterParams } from "../../shared/hooks/useFilterParams";
import { matchClass } from "../../shared/srd/classes";
import { useRoster } from "../roster/hooks/useRoster";

/** La classe scelta, direttamente o attraverso un personaggio salvato. */
export function useClassFilter() {
  const { params, update } = useFilterParams();
  const { entities } = useRoster();
  const characters = entities.filter((e) => matchClass(e.className));
  const character = characters.find((e) => e.id === params.get("pg")) ?? null;
  const className = matchClass(character?.className ?? params.get("classe") ?? "");
  const chosen = Number(params.get("liv"));
  const level = character ? character.level ?? 1 : className && chosen >= 1 && chosen <= 20 ? chosen : null;
  return { params, update, characters, character, className, level };
}

export type ClassFilterState = ReturnType<typeof useClassFilter>;
