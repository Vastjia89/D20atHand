import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { listSpells, type ApiListItem } from "../../shared/api/dndApi";

export default function SpellsPage() {
  const [items, setItems] = useState<ApiListItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [query, setQuery] = useState<string>("");

  // useEffect: fetch al mount
  useEffect(() => {
    let cancelled = false;

    async function run() {
      setLoading(true);
      setError("");

      try {
        const data = await listSpells();
        if (!cancelled) setItems(data.results);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Unknown error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run();
    return () => {
      cancelled = true; // evita setState se la pagina si smonta
    };
  }, []);

  // useCallback: handler stabile (utile quando lo passi a componenti memoizzati)
  const onChangeQuery = useCallback((value: string) => {
    setQuery(value);
  }, []);

  // useMemo: filtro efficiente (evita ricalcoli inutili ad ogni render)
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((s) => s.name.toLowerCase().includes(q));
  }, [items, query]);

  return (
    <section>
      <header style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>Spells</h2>

        <input
          value={query}
          onChange={(e) => onChangeQuery(e.target.value)}
          placeholder="Search spell..."
          style={{ flex: 1, padding: 8 }}
        />
      </header>

      {loading && <p>Loading spells...</p>}
      {error && <p style={{ color: "crimson" }}>Error: {error}</p>}

      {!loading && !error && (
        <p style={{ opacity: 0.8 }}>
          Showing {filtered.length} / {items.length}
        </p>
      )}

      <ul style={{ display: "grid", gap: 8, paddingLeft: 16 }}>
        {filtered.map((s) => (
          <li key={s.index}>
            <Link to={`/spells/${s.index}`}>{s.name}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
