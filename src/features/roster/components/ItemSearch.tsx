import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { filterByName } from "../../../shared/srd/srd";
import { useSrd } from "../../../shared/srd/useSrd";
import type { SheetItem } from "../types";

/** Cerca nel compendio, o aggiunge un oggetto scritto a mano. */
export function ItemSearch({ onAdd }: { onAdd: (name: string, srd?: SheetItem["srd"]) => void }) {
  const { data: equipment } = useSrd("equipment");
  const { data: magic } = useSrd("magic-items");
  const [query, setQuery] = useState("");
  const text = query.trim();
  const results = text ? [
    ...filterByName(equipment ?? [], text).map((e) => ({ id: e.id, name: e.name, note: e.category, file: "equipment" as const })),
    ...filterByName(magic ?? [], text).map((e) => ({ id: e.id, name: e.name, note: e.type, file: "magic-items" as const })),
  ].slice(0, 20) : [];
  const add = (name: string, srd?: SheetItem["srd"]) => { onAdd(name, srd); setQuery(""); };

  return (
    <>
      <div className="sheetSearch">
        <Search size={18} />
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Spada lunga, corda, anello..." aria-label="Cerca un oggetto da aggiungere" maxLength={80} />
      </div>
      <ul className="addList">
        {results.map((r) => (
          <li key={`${r.file}/${r.id}`}>
            <button type="button" onClick={() => add(r.name, { file: r.file, id: r.id })}><Plus size={16} /> <span>{r.name} <small>{r.note}</small></span></button>
          </li>
        ))}
        {text && <li><button type="button" onClick={() => add(text)}><Plus size={16} /> <span>Aggiungi “{text}” <small>oggetto scritto da te</small></span></button></li>}
      </ul>
    </>
  );
}
