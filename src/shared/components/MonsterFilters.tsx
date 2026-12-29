import type { ReactNode } from "react";
import { formatCr } from "../lib/encounterUtils";
import { activeMonsterFilters, ALIGNMENTS, FEATURES, monsterType, MOVEMENTS, NO_MONSTER_FILTERS, SIZES, type MonsterFilterValues } from "../srd/monsterFilters";
import type { Monster } from "../srd/types";
import { FilterPanel } from "./FilterPanel";

interface MonsterFiltersProps {
  monsters: Monster[];
  values: MonsterFilterValues;
  /** Riceve solo i filtri cambiati; "" ne toglie uno. */
  onChange: (changes: MonsterFilterValues) => void;
  /** Altre scelte da mettere nello stesso pannello. */
  children?: ReactNode;
}

const plain = (list: string[]): Array<[string, string]> => list.map((v) => [v, v]);

export function MonsterFilters({ monsters, values, onChange, children }: MonsterFiltersProps) {
  const types = [...new Set(monsters.map(monsterType))].sort((a, b) => a.localeCompare(b, "it"));
  const ratings = [...new Set(monsters.map((m) => m.cr))].sort((a, b) => a - b).map((cr): [string, string] => [String(cr), formatCr(cr)]);

  const select = (key: keyof MonsterFilterValues, label: string, empty: string, options: Array<[string, string]>, prefix = "") => (
    <select aria-label={label} value={values[key] ?? ""} onChange={(e) => onChange({ [key]: e.target.value })}>
      <option value="">{empty}</option>
      {options.map(([value, text]) => <option key={value} value={value}>{prefix}{text}</option>)}
    </select>
  );

  return (
    <FilterPanel active={activeMonsterFilters(values)} onReset={() => onChange(NO_MONSTER_FILTERS)}>
      <div className="resourceFilters monsterFilters">
        {select("tipo", "Tipo di creatura", "Tutti i tipi", plain(types))}
        {select("taglia", "Taglia", "Tutte le taglie", plain(SIZES))}
        {select("gsmin", "Grado di sfida minimo", "GS minimo", ratings, "Da GS ")}
        {select("gsmax", "Grado di sfida massimo", "GS massimo", ratings, "Fino a GS ")}
        {select("movimento", "Movimento", "Movimento", Object.entries(MOVEMENTS))}
        {select("allineamento", "Allineamento", "Allineamento", plain(ALIGNMENTS))}
        {select("capacita", "Capacità speciali", "Capacità", Object.entries(FEATURES))}
        {children}
      </div>
    </FilterPanel>
  );
}
