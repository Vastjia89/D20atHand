import { useSrd } from "../../shared/srd/useSrd";
import type { Names } from "./proposal";

/** I nomi ufficiali di incantesimi e oggetti, per spiegare le differenze. */
export function useSheetNames(): Names {
  return { spells: useSrd("spells").data, equipment: useSrd("equipment").data };
}
