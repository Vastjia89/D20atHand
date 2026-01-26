import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { listMonsters, type ApiListItem } from "../../shared/api/dndApi";

export default function MonstersPage() {
  const [items, setItems] = useState<ApiListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function run() {
      setLoading(true);
      setError("");
      try {
        const data = await listMonsters();
        if (!cancelled) setItems(data.results);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Unknown error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run();
    return () => {
      cancelled = true;
    };
  }, []);

  const onChangeQuery = useCallback((value: string) => setQuery(value), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((m) => m.name.toLowerCase().includes(q));
  }, [items, query]);

  return (
    <section>
      <header style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>Monsters</h2>

        <input
          value={query}
          onChange={(e) => onChangeQuery(e.target.value)}
          placeholder="Search monster..."
          style={{ flex: 1, padding: 8 }}
        />
      </header>

      {loading && <p>Loading monsters...</p>}
      {error && <p style={{ color: "crimson" }}>Error: {error}</p>}

      {!loading && !error && (
        <p style={{ opacity: 0.8 }}>
          Showing {filtered.length} / {items.length}
        </p>
      )}

      <ul style={{ display: "grid", gap: 8, paddingLeft: 16 }}>
        {filtered.map((m) => (
          <li key={m.index}>
            <Link to={`/monsters/${m.index}`}>{m.name}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
