import { useCallback, useState, useEffect, useRef } from "react";
import { useApp } from "../../../app/providers/useApp";
import { filterByName, loadSrd } from "../../srd/srd";
import { Search, Sparkles, Skull, Package, Users } from "lucide-react";
import type { DrawerType } from "../../../features/ui/types";
import type { ItemsTab } from "../../../features/items/itemTabs";

type SearchResult = {
  index: string;
  name: string;
  type: DrawerType;
  tab?: ItemsTab;
};

const TYPE_LABELS: Record<DrawerType, string> = {
  spell: "Incantesimo",
  monster: "Mostro",
  item: "Oggetto",
  roster: "Personaggio",
  homebrew: "Mostro tuo",
};

export default function GlobalSearch() {
  const { state, dispatch } = useApp();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const { isSearchOpen } = state.ui;

  const close = useCallback(() => dispatch({ type: "UI_TOGGLE_SEARCH", payload: false }), [dispatch]);

  // Keyboard events
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        dispatch({ type: "UI_TOGGLE_SEARCH", payload: true });
      }
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [close, dispatch]);

  // Focus input on open
  useEffect(() => {
    if (isSearchOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery("");
    }
  }, [isSearchOpen]);

  // Unified Search Logic
  useEffect(() => {
    if (!query.trim() || query.length < 2) {
      setResults([]);
      return;
    }

    let cancelled = false;
    async function performSearch() {
      setLoading(true);
      try {
        const [spells, monsters, equipment, magicItems] = await Promise.all([
          loadSrd("spells"), loadSrd("monsters"), loadSrd("equipment"), loadSrd("magic-items"),
        ]);
        if (cancelled) return;

        const all: SearchResult[] = [
          ...spells.map(({ id, name }) => ({ index: id, name, type: "spell" as const })),
          ...monsters.map(({ id, name }) => ({ index: id, name, type: "monster" as const })),
          ...equipment.map(({ id, name }) => ({ index: id, name, type: "item" as const, tab: "equipment" as const })),
          ...magicItems.map(({ id, name }) => ({ index: id, name, type: "item" as const, tab: "magic-items" as const })),
          ...state.roster.entities.map((e) => ({ index: e.id, name: e.name, type: "roster" as const })),
        ];

        const filtered = filterByName(all, query)
          .sort((a, b) => a.name.length - b.name.length)
          .slice(0, 12);

        setResults(filtered);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    const timer = setTimeout(performSearch, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, state.roster.entities]);

  const selectItem = (item: SearchResult) => {
    let index = item.index;
    if (item.type === 'item') index = `${item.tab}/${item.index}`;
    
    dispatch({ 
      type: "UI_OPEN_DRAWER", 
      payload: { type: item.type, index } 
    });
    close();
  };

  if (!isSearchOpen) return null;

  return (
    <div className="searchModalOverlay" onClick={(e) => e.target === e.currentTarget && close()}>
      <div className="searchCard">
        <header className="searchHeader">
          <Search size={20} className="searchIcon" />
          <input
            ref={inputRef}
            placeholder="Cerca incantesimi, mostri, oggetti..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="searchKbd">
            <kbd>ESC</kbd>
          </div>
        </header>

        <div className="searchResults">
          {loading && query.length >= 2 && <div className="searchLoading">Cercando nel multiverso...</div>}
          
          {!loading && query.length >= 2 && results.length === 0 && (
            <div className="searchEmpty">Nessun risultato trovato per "{query}"</div>
          )}

          {results.map((r) => (
            <button
              key={`${r.type}-${r.tab ?? ""}-${r.index}`} 
              className="searchResultItem"
              onClick={() => selectItem(r)}
            >
              {r.type === 'spell' && <Sparkles size={16} className="typeIcon spell" />}
              {r.type === 'monster' && <Skull size={16} className="typeIcon monster" />}
              {r.type === 'item' && <Package size={16} className="typeIcon item" />}
              {r.type === 'roster' && <Users size={16} className="typeIcon roster" />}
              
              <span className="name">{r.name}</span>
              <span className="typeLabel">{TYPE_LABELS[r.type]}</span>
            </button>
          ))}

          {query.length < 2 && (
            <div className="searchHint">
              <Search size={14} /> Digita almeno 2 caratteri per iniziare la ricerca globale
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
