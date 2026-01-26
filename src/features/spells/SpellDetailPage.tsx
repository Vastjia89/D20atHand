import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getSpell, type Spell } from "../../shared/api/dndApi";

export default function SpellDetailPage() {
  const { index } = useParams();
  const [spell, setSpell] = useState<Spell | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!index) return;

    let cancelled = false;

    async function run(id: string) {
      setLoading(true);
      setError("");
      try {
        const data = await getSpell(id);
        if (!cancelled) setSpell(data);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Unknown error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run(index);

    return () => {
      cancelled = true;
    };
  }, [index]);

  const schoolName = useMemo(() => spell?.school?.name ?? "—", [spell]);

  if (loading) return <p>Loading spell...</p>;
  if (error) return <p style={{ color: "crimson" }}>Error: {error}</p>;
  if (!spell) return <p>No data.</p>;

  return (
    <section style={{ display: "grid", gap: 12 }}>
      <div>
        <Link to="/spells">← Spells</Link>
      </div>

      <header>
        <h2 style={{ marginBottom: 6 }}>{spell.name}</h2>
        <p style={{ margin: 0, opacity: 0.85 }}>
          <strong>Level:</strong> {spell.level} — <strong>School:</strong> {schoolName}
        </p>
      </header>

      <div style={{ display: "grid", gap: 6 }}>
        <div><strong>Casting time:</strong> {spell.casting_time}</div>
        <div><strong>Range:</strong> {spell.range}</div>
        <div><strong>Duration:</strong> {spell.duration}</div>
        <div><strong>Components:</strong> {spell.components.join(", ")}</div>
        <div><strong>Ritual:</strong> {spell.ritual ? "Yes" : "No"}</div>
        <div><strong>Concentration:</strong> {spell.concentration ? "Yes" : "No"}</div>
        {spell.classes?.length ? (
          <div><strong>Classes:</strong> {spell.classes.map((c) => c.name).join(", ")}</div>
        ) : null}
      </div>

      <article style={{ background: "rgba(0,0,0,0.05)", padding: 12, borderRadius: 12 }}>
        <h3 style={{ marginTop: 0 }}>Description</h3>
        {spell.desc.map((p, i) => (
          <p key={i} style={{ marginTop: 8 }}>
            {p}
          </p>
        ))}
      </article>
    </section>
  );
}
