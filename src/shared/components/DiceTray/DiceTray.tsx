import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import { diceReducer, initialDiceState } from "./dice.reducer";
import { parseModifier, rollDice } from "./dice.utils";
import type { RollMode } from "./dice.types";

const STORAGE_KEY = "d20-at-hand:dice";

const DICE = [
  { sides: 20, label: "d20", icon: "/dice/d20.svg", bg: "#6a1b9a" },
  { sides: 12, label: "d12", icon: "/dice/d12.svg", bg: "#283593" },
  { sides: 10, label: "d10", icon: "/dice/d10.svg", bg: "#0277bd" },
  { sides: 8, label: "d8", icon: "/dice/d8.svg", bg: "#2e7d32" },
  { sides: 6, label: "d6", icon: "/dice/d6.svg", bg: "#ef6c00" },
  { sides: 4, label: "d4", icon: "/dice/d4.svg", bg: "#c62828" },
];

export default function DiceTray() {
  // Popup open/close
  const [open, setOpen] = useState(false);

  const [state, dispatch] = useReducer(diceReducer, initialDiceState, (base) => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? (JSON.parse(raw) as typeof initialDiceState) : base;
    } catch {
      return base;
    }
  });

  const [mode, setMode] = useState<RollMode>("normal");
  const [multiplier, setMultiplier] = useState<number>(1);

  // Modifier manuale (abilità/talenti/proficiency)
  const [modifierInput, setModifierInput] = useState<string>("0");
  const modifier = parseModifier(modifierInput);

  const listRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  useLayoutEffect(() => {
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [state.history.length]);

  // ESC per chiudere
  useEffect(() => {
    if (!open) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // focus quando apre
  useLayoutEffect(() => {
    if (!open) return;
    dialogRef.current?.focus();
  }, [open]);

  const roll = useCallback(
    (sides: number) => {
      const notation = multiplier === 1 ? `d${sides}` : `${multiplier}d${sides}`;
      const result = rollDice(notation, mode, modifier);
      if (!result) return;
      dispatch({ type: "ROLL", payload: result });
    },
    [mode, multiplier, modifier]
  );

  const modifierLabel =
    modifier === 0 ? "" : modifier > 0 ? ` +${modifier}` : ` ${modifier}`;

  return (
    <>
      {/* Launcher icon (sempre visibile) */}
      <div className="diceLauncher">
        <button
          className="iconBtn"
          type="button"
          aria-label={open ? "Close dice roller" : "Open dice roller"}
          onClick={() => setOpen((v) => !v)}
        >
          <img src="/icons/d20Button.png" alt="" />
        </button>
      </div>

      {/* Popup */}
      {open && (
        <div
          className="modalOverlay"
          role="presentation"
          onMouseDown={(e) => {
            // click fuori = chiudi
            if (e.target === e.currentTarget) setOpen(false);
          }}
        >
          <div
            className="modal dicePanel"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Dice roller"
            tabIndex={-1}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modalHeader">
              <h3>🎲 Dice Roller</h3>
              <button className="modalClose" type="button" onClick={() => setOpen(false)}>
                ✕
              </button>
            </div>

            <div className="modalBody">
              {/* Mode */}
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as RollMode)}
                style={{ width: "100%", marginBottom: 12 }}
              >
                <option value="normal">Normal</option>
                <option value="advantage">Advantage</option>
                <option value="disadvantage">Disadvantage</option>
              </select>

              {/* Multiplier */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 12,
                  justifyContent: "center",
                }}
              >
                <button onClick={() => setMultiplier((m) => Math.max(1, m - 1))}>−</button>
                <strong>×{multiplier}</strong>
                <button onClick={() => setMultiplier((m) => Math.min(20, m + 1))}>+</button>
              </div>

              {/* Modifier */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  marginBottom: 12,
                }}
              >
                <span style={{ opacity: 0.85 }}>Modifier</span>

                <input
                  value={modifierInput}
                  onChange={(e) => setModifierInput(e.target.value)}
                  placeholder="+0"
                  style={{
                    flex: 1,
                    padding: 6,
                    borderRadius: 8,
                    border: "1px solid rgba(255,255,255,0.15)",
                    background: "#1e1e1e",
                    color: "#fff",
                  }}
                />

                <button onClick={() => setModifierInput("0")} title="Reset modifier">
                  Reset
                </button>
              </div>

              {/* Dice buttons */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: 10,
                  marginBottom: 12,
                }}
              >
                {DICE.map((d) => (
                  <button
                    key={d.sides}
                    onClick={() => roll(d.sides)}
                    style={{
                      background: d.bg,
                      border: "none",
                      borderRadius: 12,
                      padding: 10,
                      cursor: "pointer",
                      color: "#fff",
                    }}
                    title={`${multiplier}×${d.label}${modifierLabel}`}
                  >
                    <img
                      src={d.icon}
                      alt={d.label}
                      style={{
                        width: 40,
                        height: 40,
                        filter: "invert(1)",
                      }}
                    />
                    <div style={{ fontSize: 12, marginTop: 4 }}>
                      {multiplier}×{d.label}
                      {modifierLabel}
                    </div>
                  </button>
                ))}
              </div>

              <button
                onClick={() => dispatch({ type: "CLEAR_HISTORY" })}
                style={{ width: "100%", marginBottom: 8 }}
              >
                Clear history
              </button>

              {/* History */}
              <div
                ref={listRef}
                style={{
                  maxHeight: 220,
                  overflowY: "auto",
                  display: "grid",
                  gap: 6,
                }}
              >
                {state.history.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      background: "#1e1e1e",
                      padding: 8,
                      borderRadius: 8,
                    }}
                  >
                    <strong
                      style={{
                        color:
                          r.total >= 15 ? "#4caf50" : r.total <= 5 ? "#f44336" : "#fff",
                      }}
                    >
                      {r.total}
                    </strong>{" "}
                    — {r.notation}
                    {r.mode !== "normal" && ` (${r.mode})`}
                    <div style={{ fontSize: 12, opacity: 0.8 }}>
                      Rolls: {r.rolls.join(", ")}
                      {typeof r.chosen === "number" && ` → chosen ${r.chosen}`}
                      {r.modifier !== 0 &&
                        ` | modifier: ${r.modifier > 0 ? "+" : ""}${r.modifier}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
