import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getMonster, type Monster } from "../../shared/api/dndApi";
import { useApp } from "../../app/providers/useApp";


export default function MonsterDetailPage() {
  const { index } = useParams();
  const [monster, setMonster] = useState<Monster | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const { dispatch } = useApp();


  useEffect(() => {
  if (!index) return;

  let cancelled = false;

  async function run(id: string) {
    setLoading(true);
    setError("");
    try {
      const data = await getMonster(id);
      if (!cancelled) setMonster(data);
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


  const ac = useMemo(() => {
    const first = monster?.armor_class?.[0];
    return first ? `${first.value} (${first.type})` : "—";
  }, [monster]);

  if (loading) return <p>Loading monster...</p>;
  if (error) return <p style={{ color: "crimson" }}>Error: {error}</p>;
  if (!monster) return <p>No data.</p>;
function addToEncounter() {
  if (!monster) return;

  const initiativeRoll = Math.floor(Math.random() * 20) + 1;

  dispatch({
    type: "ENCOUNTER_ADD",
    payload: {
      id: crypto.randomUUID(),
      name: monster.name,
      type: "monster",
      initiative: initiativeRoll,
      hpMax: monster.hit_points,
      hpCurrent: monster.hit_points,
      conditions: [],
      source: { api: "dnd5eapi", index: monster.index },
    },
  });

  dispatch({ type: "ENCOUNTER_SORT_BY_INITIATIVE" });
}

  return (
    <section style={{ display: "grid", gap: 12 }}>
      <div>
        <Link to="/monsters">← Monsters</Link>
      </div>

      <header>
        <h2 style={{ marginBottom: 6 }}>{monster.name}</h2>
        <p style={{ margin: 0, opacity: 0.85 }}>
          {monster.size} {monster.type} — {monster.alignment}
        </p>
      </header>
      <button
  onClick={addToEncounter}
  style={{
    alignSelf: "flex-start",
    padding: "8px 12px",
    borderRadius: 10,
    border: "none",
    background: "#6a1b9a",
    color: "#fff",
    cursor: "pointer",
  }}
>
  Add to encounter
</button>


      <div style={{ display: "grid", gap: 6 }}>
        <div><strong>AC:</strong> {ac}</div>
        <div><strong>HP:</strong> {monster.hit_points} ({monster.hit_dice})</div>
        <div><strong>CR:</strong> {monster.challenge_rating}</div>
      </div>

      {monster.special_abilities?.length ? (
        <article style={{ background: "rgba(0,0,0,0.05)", padding: 12, borderRadius: 12 }}>
          <h3 style={{ marginTop: 0 }}>Special Abilities</h3>
          {monster.special_abilities.map((a) => (
            <div key={a.name} style={{ marginBottom: 10 }}>
              <strong>{a.name}</strong>
              <div style={{ opacity: 0.9 }}>{a.desc}</div>
            </div>
          ))}
        </article>
      ) : null}

      {monster.actions?.length ? (
        <article style={{ background: "rgba(0,0,0,0.05)", padding: 12, borderRadius: 12 }}>
          <h3 style={{ marginTop: 0 }}>Actions</h3>
          {monster.actions.map((a) => (
            <div key={a.name} style={{ marginBottom: 10 }}>
              <strong>{a.name}</strong>
              <div style={{ opacity: 0.9 }}>{a.desc}</div>
            </div>
          ))}
        </article>
      ) : null}
    </section>
  );
}
