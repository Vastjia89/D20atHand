import type { ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";

interface FilterPanelProps {
  /** Nomi dei filtri scelti: restano visibili anche a pannello chiuso. */
  active: string[];
  onReset: () => void;
  children: ReactNode;
}

/** Filtri chiusi finché l'utente non li apre. */
export function FilterPanel({ active, onReset, children }: FilterPanelProps) {
  return (
    <div className="filterPanel">
      <details>
        <summary>
          <SlidersHorizontal size={16} aria-hidden="true" />
          <span>Filtri{active.length > 0 && <b>: {active.join(", ")}</b>}</span>
        </summary>
        {children}
      </details>
      {active.length > 0 && (
        <button type="button" className="tabButton" onClick={onReset}>Azzera filtri</button>
      )}
    </div>
  );
}
