import { useMemo, useState, type ReactNode } from "react";
import { filterByName } from "../srd/srd";
import type { SrdEntry } from "../srd/types";

interface ResourceListProps<T extends SrdEntry> {
  /** null = ancora in caricamento. */
  items: T[] | null;
  error: string;
  renderIcon: (item: T) => ReactNode;
  /** Dato breve a destra del nome, per esempio il grado di sfida. */
  renderMeta?: (item: T) => string;
  /** Plurale mostrato nel conteggio: "incantesimi", "mostri"... */
  label: string;
  placeholder: string;
  onOpen: (id: string) => void;
  /** Filtri mostrati sotto la ricerca. Le voci in `items` sono già filtrate. */
  filters?: ReactNode;
  /** Quante voci ci sono senza filtri. */
  total?: number;
  /** Divide l'elenco in gruppi con un titolo, nell'ordine di `groups`. */
  groupOf?: (item: T) => string;
  groups?: string[];
}

/** Elenco del compendio con ricerca. Ogni voce è un pulsante, quindi si usa anche da tastiera. */
export function ResourceList<T extends SrdEntry>({
  items, error, renderIcon, renderMeta, label, placeholder, onOpen, filters, total, groupOf, groups = [""],
}: ResourceListProps<T>) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => filterByName(items ?? [], query), [items, query]);

  return (
    <>
      <div className="searchFilter">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="searchInput"
        />
      </div>
      {filters}

      {error && <div className="errorState">{error}</div>}
      {!items && !error && <div className="loadingState">Apro il compendio...</div>}
      {items && <p className="resultsCount" role="status">Trovati {filtered.length} / {total ?? items.length} {label}</p>}

      {groups.map((group) => {
        const entries = groupOf ? filtered.filter((item) => groupOf(item) === group) : filtered;
        if (!entries.length) return null;
        return (
          <section key={group}>
            {group && <h3 className="resourceGroup">{group} <span>{entries.length}</span></h3>}
            <ul className="resourceGrid">
              {entries.map((item) => (
                <li key={item.id}>
                  <button className="resourceItem" onClick={() => onOpen(item.id)}>
                    {renderIcon(item)}
                    <span>{item.name}</span>
                    {renderMeta && <small>{renderMeta(item)}</small>}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
