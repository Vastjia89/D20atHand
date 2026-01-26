import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  listEquipment,
  listEquipmentCategories,
  listMagicItems,
  listWeaponProperties,
  type ApiListItem,
} from "../../shared/api/dndApi";

type ItemsTab = "equipment" | "equipment-categories" | "magic-items" | "weapon-properties";

const TABS: Array<{ id: ItemsTab; label: string }> = [
  { id: "equipment", label: "Equipment" },
  { id: "equipment-categories", label: "Equipment Categories" },
  { id: "magic-items", label: "Magic Items" },
  { id: "weapon-properties", label: "Weapon Properties" },
];

export default function ItemsPage() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") as ItemsTab) || "equipment";

  const [items, setItems] = useState<ApiListItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function run(currentTab: ItemsTab) {
      setLoading(true);
      setError("");
      try {
        const data =
          currentTab === "equipment"
            ? await listEquipment()
            : currentTab === "equipment-categories"
            ? await listEquipmentCategories()
            : currentTab === "magic-items"
            ? await listMagicItems()
            : await listWeaponProperties();

        if (!cancelled) setItems(data.results);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Unknown error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run(tab);
    return () => {
      cancelled = true;
    };
  }, [tab]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((x) => x.name.toLowerCase().includes(q));
  }, [items, query]);

  return (
    <section style={{ display: "grid", gap: 12 }}>
      <header style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
        <h2 style={{ margin: 0 }}>Items</h2>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setParams({ tab: t.id })}
              style={{
                padding: "6px 10px",
                borderRadius: 10,
                border: "1px solid rgba(0,0,0,0.15)",
                background: t.id === tab ? "rgba(255,90,31,.18)" : "rgba(12,12,18,.45)",
                color: "var(--color-text)",
                cursor: "pointer",
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search..."
          style={{ flex: 1, minWidth: 220, padding: 8 }}
        />
      </header>

      {loading && <p>Loading...</p>}
      {error && <p style={{ color: "crimson" }}>Error: {error}</p>}

      {!loading && !error && (
        <p style={{ opacity: 0.8 }}>
          Showing {filtered.length} / {items.length}
        </p>
      )}

      <ul style={{ display: "grid", gap: 8, paddingLeft: 16 }}>
        {filtered.map((x) => (
          <li key={x.index}>
            <Link to={`/items/${tab}/${x.index}`}>{x.name}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
