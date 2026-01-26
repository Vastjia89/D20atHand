import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import JsonViewer from "../../shared/components/JsonViewer/JsonViewer";
import { getEquipment, getEquipmentCategory, getMagicItem, getWeaponProperty,
  type Equipment,
  type EquipmentCategory,
  type MagicItem,
  type WeaponProperty,
} from "../../shared/api/dndApi";

type ItemsTab = "equipment" | "equipment-categories" | "magic-items" | "weapon-properties";
type Detail = Equipment | EquipmentCategory | MagicItem | WeaponProperty;

function titleCase(s: string) {
  return s.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function isEquipment(d: Detail): d is Equipment {
  return "equipment_category" in d || "gear_category" in d || "weapon_category" in d || "cost" in d;
}
function isEquipmentCategory(d: Detail): d is EquipmentCategory {
  return "equipment" in d && Array.isArray((d as EquipmentCategory).equipment);
}
function isMagicItem(d: Detail): d is MagicItem {
  return "rarity" in d || "variant" in d || ("equipment_category" in d && "desc" in d);
}
function isWeaponProperty(d: Detail): d is WeaponProperty {
  return !isEquipment(d) && !isEquipmentCategory(d) && !isMagicItem(d) && "desc" in d;
}

function formatCost(cost?: { quantity: number; unit: string }) {
  if (!cost) return "—";
  return `${cost.quantity} ${cost.unit}`;
}

function joinNames(list?: Array<{ name: string }>) {
  if (!list?.length) return "—";
  return list.map((x) => x.name).join(", ");
}

export default function ItemDetailPage() {
  const { tab, index } = useParams<{ tab: ItemsTab; index: string }>();

  const [data, setData] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!tab || !index) return;

    let cancelled = false;

    async function run(t: ItemsTab, id: string) {
      setLoading(true);
      setError("");
      try {
        const res =
          t === "equipment"
            ? await getEquipment(id)
            : t === "equipment-categories"
            ? await getEquipmentCategory(id)
            : t === "magic-items"
            ? await getMagicItem(id)
            : await getWeaponProperty(id);

        if (!cancelled) setData(res);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Unknown error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run(tab, index);
    return () => {
      cancelled = true;
    };
  }, [tab, index]);

  const title = useMemo(() => data?.name ?? index ?? "Detail", [data, index]);

  if (!tab) return <p>Missing tab.</p>;
  if (loading) return <p>Loading...</p>;
  if (error) return <p style={{ color: "crimson" }}>Error: {error}</p>;
  if (!data) return <p>No data.</p>;

  return (
    <section style={{ display: "grid", gap: 12 }}>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <Link to={`/items?tab=${tab}`}>← Items ({titleCase(tab)})</Link>
      </div>

      <header>
        <h2 style={{ marginBottom: 6 }}>{title}</h2>
        <p style={{ margin: 0, opacity: 0.8 }}>
          Category: <strong>{titleCase(tab)}</strong>
        </p>
      </header>

      {/* Pretty card */}
      <article
        style={{
          padding: 12,
          borderRadius: 12,
          border: "1px solid rgba(0,0,0,0.12)",
          background: "rgba(0,0,0,0.03)",
          display: "grid",
          gap: 10,
        }}
      >
        {isEquipment(data) && <EquipmentCard eq={data} />}
        {isEquipmentCategory(data) && <EquipmentCategoryCard cat={data} />}
        {isMagicItem(data) && <MagicItemCard item={data} />}
        {isWeaponProperty(data) && <WeaponPropertyCard prop={data} />}
      </article>

      {/* Raw data */}
      <details>
        <summary>Raw data</summary>
        <JsonViewer data={data} />
      </details>
    </section>
  );
}

/* ===== Pretty Cards ===== */

function EquipmentCard({ eq }: { eq: Equipment }) {
  const damage =
    eq.damage?.damage_dice && eq.damage?.damage_type?.name
      ? `${eq.damage.damage_dice} (${eq.damage.damage_type.name})`
      : "—";

  const range =
    eq.range?.normal !== undefined
      ? eq.range.long !== undefined
        ? `${eq.range.normal}/${eq.range.long}`
        : `${eq.range.normal}`
      : "—";

  return (
    <>
      <div style={{ display: "grid", gap: 6 }}>
        <div>
          <strong>Category:</strong> {eq.equipment_category?.name ?? "—"}
        </div>

        {eq.gear_category?.name ? (
          <div>
            <strong>Gear:</strong> {eq.gear_category.name}
          </div>
        ) : null}

        {eq.weapon_category ? (
          <div>
            <strong>Weapon category:</strong> {eq.weapon_category}
          </div>
        ) : null}

        {eq.weapon_range ? (
          <div>
            <strong>Weapon range:</strong> {eq.weapon_range}
          </div>
        ) : null}

        {eq.category_range ? (
          <div>
            <strong>Category range:</strong> {eq.category_range}
          </div>
        ) : null}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <div>
          <strong>Cost:</strong> {formatCost(eq.cost)}
        </div>
        <div>
          <strong>Weight:</strong> {eq.weight ?? "—"}
        </div>
        <div>
          <strong>Damage:</strong> {damage}
        </div>
        <div>
          <strong>Range:</strong> {range}
        </div>
      </div>

      <div>
        <strong>Properties:</strong> {joinNames(eq.properties)}
      </div>

      {eq.desc?.length ? (
        <div style={{ background: "rgba(255,255,255,0.6)", padding: 10, borderRadius: 10 }}>
          <strong>Description</strong>
          {eq.desc.map((p, i) => (
            <p key={i} style={{ margin: "8px 0 0" }}>
              {p}
            </p>
          ))}
        </div>
      ) : null}
    </>
  );
}

function EquipmentCategoryCard({ cat }: { cat: EquipmentCategory }) {
  return (
    <>
      <div>
        <strong>Items in this category:</strong> {cat.equipment.length}
      </div>

      <ul style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 4 }}>
        {cat.equipment.slice(0, 60).map((x) => (
          <li key={x.index}>{x.name}</li>
        ))}
      </ul>

      {cat.equipment.length > 60 && (
        <p style={{ margin: 0, opacity: 0.75 }}>… and {cat.equipment.length - 60} more</p>
      )}
    </>
  );
}

function MagicItemCard({ item }: { item: MagicItem }) {
  const rarity = item.rarity?.name ?? "—";
  const category = item.equipment_category?.name ?? "—";

  return (
    <>
      <div style={{ display: "grid", gap: 6 }}>
        <div>
          <strong>Rarity:</strong> {rarity}
        </div>
        <div>
          <strong>Category:</strong> {category}
        </div>
        <div>
          <strong>Variant:</strong> {item.variant ? "Yes" : "No"}
        </div>
      </div>

      {item.desc?.length ? (
        <div style={{ background: "rgba(255,255,255,0.6)", padding: 10, borderRadius: 10 }}>
          <strong>Description</strong>
          {item.desc.map((p, i) => (
            <p key={i} style={{ margin: "8px 0 0" }}>
              {p}
            </p>
          ))}
        </div>
      ) : (
        <p style={{ margin: 0, opacity: 0.8 }}>No description available.</p>
      )}
    </>
  );
}

function WeaponPropertyCard({ prop }: { prop: WeaponProperty }) {
  return (
    <>
      {prop.desc?.length ? (
        <div style={{ background: "rgba(255,255,255,0.6)", padding: 10, borderRadius: 10 }}>
          <strong>Description</strong>
          {prop.desc.map((p, i) => (
            <p key={i} style={{ margin: "8px 0 0" }}>
              {p}
            </p>
          ))}
        </div>
      ) : (
        <p style={{ margin: 0, opacity: 0.8 }}>No description available.</p>
      )}
    </>
  );
}
