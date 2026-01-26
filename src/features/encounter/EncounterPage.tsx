import { useMemo, useState } from "react";
import { useApp } from "../../app/providers/useApp";
import type { EncounterEntity } from "../../app/state/app.types";

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function isEntityType(v: string): v is EncounterEntity["type"] {
  return v === "monster" || v === "pc";
}

export default function EncounterPage() {
  const { state, dispatch } = useApp();

  const [name, setName] = useState("");
  const [type, setType] = useState<EncounterEntity["type"]>("monster");
  const [initiative, setInitiative] = useState<number>(10);
  const [hpMax, setHpMax] = useState<number>(10);

  const entities = state.encounter.entities;
  const activeIndex = state.encounter.activeIndex;
  const active = entities[activeIndex] ?? null;

  const addManual = () => {
    const trimmed = name.trim();
    if (!trimmed) return;

    const hp = clamp(Number(hpMax) || 1, 1, 9999);
    const init = clamp(Number(initiative) || 0, -50, 50);

    dispatch({
      type: "ENCOUNTER_ADD",
      payload: {
        id: crypto.randomUUID(),
        name: trimmed,
        type,
        initiative: init,
        hpMax: hp,
        hpCurrent: hp,
        conditions: [],
      },
    });

    setName("");
  };

  const sortedPreview = useMemo(() => {
    return [...entities].sort((a, b) => b.initiative - a.initiative);
  }, [entities]);

  return (
    <section style={{ display: "grid", gap: 12 }}>
      <header>
        <h2 style={{ marginBottom: 6 }}>Encounter Tracker</h2>
        <p style={{ margin: 0, opacity: 0.8 }}>
          Add combatants, sort by initiative, manage turns and HP.
        </p>
      </header>

      {/* Add form */}
      <div
        style={{
          display: "grid",
          gap: 8,
          padding: 12,
          borderRadius: 12,
          background: "rgba(0,0,0,0.05)",
        }}
      >
        <strong>Add combatant (manual)</strong>

        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name (e.g. Goblin, Aelar)"
          style={{ padding: 8 }}
        />

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <label style={{ display: "grid", gap: 4 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>Type</span>
            <select
              value={type}
              onChange={(e) => {
                const v = e.target.value;
                if (isEntityType(v)) setType(v);
              }}
            >
              <option value="monster">monster</option>
              <option value="pc">pc</option>
            </select>
          </label>

          <label style={{ display: "grid", gap: 4 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>Initiative</span>
            <input
              type="number"
              value={initiative}
              onChange={(e) => setInitiative(Number(e.target.value))}
            />
          </label>

          <label style={{ display: "grid", gap: 4 }}>
            <span style={{ fontSize: 12, opacity: 0.8 }}>HP Max</span>
            <input
              type="number"
              value={hpMax}
              onChange={(e) => setHpMax(Number(e.target.value))}
            />
          </label>

          <button onClick={addManual} style={{ alignSelf: "end" }}>
            Add
          </button>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button onClick={() => dispatch({ type: "ENCOUNTER_SORT_BY_INITIATIVE" })}>
            Sort by initiative
          </button>

          <button
            onClick={() => dispatch({ type: "ENCOUNTER_NEXT_TURN" })}
            disabled={entities.length === 0}
          >
            Next turn
          </button>

          <span style={{ opacity: 0.8 }}>
            Active: <strong>{active ? active.name : "—"}</strong>
          </span>
        </div>
      </div>

      {/* List */}
      <div style={{ display: "grid", gap: 8 }}>
        {entities.length === 0 ? (
          <p>No combatants yet.</p>
        ) : (
          entities.map((e, idx) => (
            <div
              key={e.id}
              style={{
                padding: 12,
                borderRadius: 12,
                border: "1px solid rgba(0,0,0,0.12)",
                background: idx === activeIndex ? "rgba(255,215,0,0.12)" : "transparent",
                display: "grid",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", alignItems: "baseline", gap: 10 }}>
                <strong style={{ fontSize: 16 }}>{e.name}</strong>
                <span style={{ opacity: 0.7 }}>({e.type})</span>
                <span style={{ marginLeft: "auto" }}>
                  Init: <strong>{e.initiative}</strong>
                </span>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <span>HP</span>
                  <input
                    type="number"
                    value={e.hpCurrent}
                    onChange={(ev) =>
                      dispatch({
                        type: "ENCOUNTER_UPDATE_HP",
                        payload: { id: e.id, hpCurrent: Number(ev.target.value) },
                      })
                    }
                    style={{ width: 80 }}
                  />
                  <span style={{ opacity: 0.75 }}>/ {e.hpMax}</span>
                </label>

                <button
                  onClick={() =>
                    dispatch({ type: "ENCOUNTER_SET_ACTIVE", payload: { index: idx } })
                  }
                >
                  Set active
                </button>

                <button onClick={() => dispatch({ type: "ENCOUNTER_REMOVE", payload: { id: e.id } })}>
                  Remove
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Preview (optional) */}
      {entities.length > 1 && (
        <details style={{ opacity: 0.9 }}>
          <summary>Preview sorted order</summary>
          <ol>
            {sortedPreview.map((x) => (
              <li key={x.id}>
                {x.name} — init {x.initiative}
              </li>
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}
