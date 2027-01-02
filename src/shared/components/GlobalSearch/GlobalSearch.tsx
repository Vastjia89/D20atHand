import { useCallback, useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useApp } from "../../../app/providers/useApp";
import { filterByName, loadSrd } from "../../srd/srd";
import { entryOfSheet } from "../../../features/campaign/npc";
import { ofActive } from "../../../features/campaign/party";
import { searchEntries } from "../../../features/campaign/search";
import { BookOpen, Search, Sparkles, Skull, Package, Users } from "lucide-react";
import type { DrawerType } from "../../../features/ui/types";
import type { ItemsTab } from "../../../features/items/itemTabs";

type SearchResult = {
  index: string;
  name: string;
  type: DrawerType | "diary";
  tab?: ItemsTab;
};

const TYPE_LABELS: Record<DrawerType | "diary", string> = {
  diary: "Diario",
  spell: "Incantesimo",
  monster: "Mostro",
  item: "Oggetto",
  roster: "Personaggio",
  homebrew: "Mostro tuo",
};

export default function GlobalSearch() {
  const { state, dispatch } = useApp();
  const navigate = useNavigate();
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

        const entries = ofActive(state.campaign.entries, state.campaign);
        const all: SearchResult[] = [
          ...spells.map(({ id, name }) => ({ index: id, name, type: "spell" as const })),
          ...monsters.map(({ id, name }) => ({ index: id, name, type: "monster" as const })),
          ...equipment.map(({ id, name }) => ({ index: id, name, type: "item" as const, tab: "equipment" as const })),
          ...magicItems.map(({ id, name }) => ({ index: id, name, type: "item" as const, tab: "magic-items" as const })),
          // I PNG si trovano già nel diario
          ...state.roster.entities.filter((e) => e.type === "pc" || !entryOfSheet(entries, e.id)).map((e) => ({ index: e.id, name: e.name, type: "roster" as const })),
        ];

        // Nel diario si cerca anche negli appunti: "mercante" trova la persona, non solo il nome
        const diary = searchEntries(entries, query).slice(0, 4)
          .map((e) => ({ index: e.id, name: e.name || "Senza nome", type: "diary" as const }));
        const filtered = filterByName(all, query)
          .sort((a, b) => a.name.length - b.name.length)
          .slice(0, 12 - diary.length);

        setResults([...diary, ...filtered]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    const timer = setTimeout(performSearch, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, state.roster.entities, state.campaign]);

  const selectItem = (item: SearchResult) => {
    if (item.type === "diary") {
      navigate(`/diary?voce=${item.index}`);
      close();
      return;
    }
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
              {r.type === 'diary' && <BookOpen size={16} className="typeIcon roster" />}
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
