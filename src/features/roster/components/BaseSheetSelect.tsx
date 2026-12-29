import { formatCr } from "../../../shared/lib/encounterUtils";
import type { Monster } from "../../../shared/srd/types";
import { useSrd } from "../../../shared/srd/useSrd";
import { isNpcSheet } from "../baseSheet";

interface BaseSheetSelectProps {
  id: string;
  value: string;
  onChange: (monster: Monster | null) => void;
}

/** Scheda ufficiale da cui partire per un PNG o una creatura. */
export function BaseSheetSelect({ id, value, onChange }: BaseSheetSelectProps) {
  const { data } = useSrd("monsters");
  const option = (m: Monster) => <option key={m.id} value={m.id}>{m.name} (GS {formatCr(m.cr)}, CA {m.ac}, {m.hp} PF)</option>;
  return (
    <select id={id} value={data ? value : ""} onChange={(e) => onChange(data?.find((m) => m.id === e.target.value) ?? null)}>
      <option value="">Nessuna: scrivo io i valori</option>
      <optgroup label="PNG">{data?.filter(isNpcSheet).map(option)}</optgroup>
      <optgroup label="Altre creature">{data?.filter((m) => !isNpcSheet(m)).map(option)}</optgroup>
    </select>
  );
}
