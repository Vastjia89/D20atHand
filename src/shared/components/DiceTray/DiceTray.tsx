import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import { Volume2, VolumeX } from "lucide-react";
import DiceStage from "./DiceStage";
import { diceReducer, initialDiceState } from "./dice.reducer";
import { getOutcome, parseModifier, rollDice } from "./dice.utils";
import type { RollMode, RollOutcome, RollPurpose, RollResult } from "./dice.types";

const STORAGE_KEY = "d20-at-hand:dice";
const MUTED_KEY = "d20-at-hand:dice-muted";

const DICE = [
  { sides: 20, label: "d20", icon: `${import.meta.env.BASE_URL}dice/d20.svg`, bg: "#6a1b9a" },
  { sides: 12, label: "d12", icon: `${import.meta.env.BASE_URL}dice/d12.svg`, bg: "#283593" },
  { sides: 10, label: "d10", icon: `${import.meta.env.BASE_URL}dice/d10.svg`, bg: "#0277bd" },
  { sides: 8, label: "d8", icon: `${import.meta.env.BASE_URL}dice/d8.svg`, bg: "#2e7d32" },
  { sides: 6, label: "d6", icon: `${import.meta.env.BASE_URL}dice/d6.svg`, bg: "#ef6c00" },
  { sides: 4, label: "d4", icon: `${import.meta.env.BASE_URL}dice/d4.svg`, bg: "#c62828" },
];

const MODE_LABELS: Record<RollMode, string> = {
  normal: "normale",
  advantage: "vantaggio",
  disadvantage: "svantaggio",
};

const OUTCOME_COLORS: Record<RollOutcome["tone"], string> = {
  critical: "#ffd700",
  failure: "#ff7b6b",
  plain: "#fff",
};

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
  const [purpose, setPurpose] = useState<RollPurpose>("free");
  const [multiplier, setMultiplier] = useState<number>(1);

  // Modifier manuale (abilità/talenti/proficiency)
  const [modifierInput, setModifierInput] = useState<string>("0");
  const modifier = parseModifier(modifierInput);

  // Tiro mostrato sul tavolo: il risultato resta nascosto finché i dadi non si fermano
  const [current, setCurrent] = useState<{ result: RollResult; sides: number; color: string } | null>(null);
  const [settledId, setSettledId] = useState<string | null>(null);
  const rolling = current !== null && settledId !== current.result.id;
  const outcome = current && !rolling ? getOutcome(current.result) : null;
  const special = current ? getOutcome(current.result)?.tone : null;

  // Danni critici: li accende un colpo critico (o il Master a mano) e valgono fino al prossimo d20
  const [criticalDamage, setCriticalDamage] = useState(false);
  const doubled = criticalDamage && !(rolling && current.sides === 20);
  // Attacchi e tiri contro morte usano un solo d20; i danni critici raddoppiano i dadi, non il modificatore
  const diceCount = (sides: number) => {
    if (sides === 20) return purpose === "free" ? multiplier : 1;
    return doubled ? multiplier * 2 : multiplier;
  };

  const [muted, setMuted] = useState(() => {
    try {
      return localStorage.getItem(MUTED_KEY) === "1";
    } catch {
      return false;
    }
  });

  const close = useCallback(() => {
    setOpen(false);
    setCurrent(null);
  }, []);

  const toggleMuted = () => {
    setMuted(!muted);
    try {
      localStorage.setItem(MUTED_KEY, muted ? "0" : "1");
    } catch {
      // senza memoria del browser la scelta vale solo per questa visita
    }
  };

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
      if (e.key === "Escape") close();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, close]);

  // focus quando apre
  useLayoutEffect(() => {
    if (!open) return;
    dialogRef.current?.focus();
  }, [open]);

  const roll = (sides: number, color: string) => {
    const count = diceCount(sides);
    const rolled = rollDice(count === 1 ? `d${sides}` : `${count}d${sides}`, sides === 20 ? mode : "normal", modifier);
    if (!rolled) return;
    const result: RollResult =
      sides === 20 ? { ...rolled, purpose } : { ...rolled, criticalDamage: doubled };
    dispatch({ type: "ROLL", payload: result });
    if (sides === 20) setCriticalDamage(purpose === "attack" && getOutcome(result)?.tone === "critical");
    setCurrent({ result, sides, color });
    if (dialogRef.current) dialogRef.current.scrollTop = 0;
  };

  const modifierLabel =
    modifier === 0 ? "" : modifier > 0 ? ` +${modifier}` : ` ${modifier}`;

  return (
    <>
      {/* Launcher icon (sempre visibile) */}
      <div className="diceLauncher">
        <button
          className="iconBtn"
          type="button"
          aria-label={open ? "Chiudi i dadi" : "Tira i dadi"}
          onClick={() => (open ? close() : setOpen(true))}
        >
          <img src={`${import.meta.env.BASE_URL}icons/d20-button.webp`} alt="" />
        </button>
      </div>

      {/* Popup */}
      {open && (
        <div
          className="modalOverlay"
          role="presentation"
          onMouseDown={(e) => {
            // click fuori = chiudi
            if (e.target === e.currentTarget) close();
          }}
        >
          <div
            className="modal dicePanel"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Tira i dadi"
            tabIndex={-1}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="modalHeader">
              <h3>Tira i dadi</h3>
              <div className="dicePanel__tools">
                <button
                  className="modalClose"
                  type="button"
                  aria-label="Suono dei dadi"
                  aria-pressed={!muted}
                  title={muted ? "Attiva il suono" : "Togli il suono"}
                  onClick={toggleMuted}
                >
                  {muted ? <VolumeX size={18} aria-hidden="true" /> : <Volume2 size={18} aria-hidden="true" />}
                </button>
                <button className="modalClose" aria-label="Chiudi" type="button" onClick={close}>
                  ✕
                </button>
              </div>
            </div>

            <div className="modalBody">
              <div className="diceStage">
                {current ? (
                  <DiceStage
                    roll={current.result}
                    sides={current.sides}
                    color={current.color}
                    special={special === "critical" || special === "failure" ? special : null}
                    muted={muted}
                    onSettled={setSettledId}
                  />
                ) : (
                  <div className="diceStage__idle">
                    <img src={`${import.meta.env.BASE_URL}logo/d20-at-hand.png`} alt="" />
                    <p>Scegli un dado da lanciare</p>
                  </div>
                )}
              </div>
              <div className="diceResult" role="status">
                {current && !rolling && (
                  <>
                    <strong>{current.result.total}</strong> {current.result.notation}
                    {current.result.modifier !== 0 &&
                      ` ${current.result.modifier > 0 ? "+" : "−"} ${Math.abs(current.result.modifier)}`}
                    {current.result.mode !== "normal" && ` (${MODE_LABELS[current.result.mode]})`}
                    {current.result.criticalDamage && " (danni critici)"}
                  </>
                )}
                {outcome && (
                  <p>
                    <b style={{ color: OUTCOME_COLORS[outcome.tone] }}>{outcome.title}</b> {outcome.detail}
                  </p>
                )}
              </div>

              {/* Dice buttons */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
                  gap: 6,
                  marginBottom: 12,
                }}
              >
                {DICE.map((d) => (
                  <button
                    key={d.sides}
                    onClick={() => roll(d.sides, d.bg)}
                    style={{
                      background: d.bg,
                      border: "none",
                      borderRadius: 12,
                      padding: "8px 2px",
                      cursor: "pointer",
                      color: "#fff",
                    }}
                    title={`${diceCount(d.sides)}×${d.label}${modifierLabel}`}
                  >
                    <img
                      src={d.icon}
                      alt={d.label}
                      style={{
                        width: 32,
                        height: 32,
                        filter: "invert(1)",
                      }}
                    />
                    <div style={{ fontSize: 12, marginTop: 4 }}>
                      {diceCount(d.sides) > 1 && diceCount(d.sides)}
                      {d.label}
                    </div>
                  </button>
                ))}
              </div>

              <button
                className="diceCritical"
                type="button"
                aria-pressed={doubled}
                onClick={() => setCriticalDamage(!doubled)}
              >
                {doubled ? "Danni critici: dadi raddoppiati" : "Danni normali"}
              </button>

              {/* A cosa serve il d20 */}
              <select
                aria-label="A cosa serve il d20"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value as RollPurpose)}
                style={{ width: "100%", marginBottom: 12, padding: 8 }}
              >
                <option value="free">d20: prova, tiro salvezza o altro</option>
                <option value="attack">d20: tiro per colpire</option>
                <option value="death">d20: tiro salvezza contro morte</option>
              </select>

              {/* Mode */}
              <select
                aria-label="Tipo di tiro"
                value={mode}
                onChange={(e) => setMode(e.target.value as RollMode)}
                style={{ width: "100%", marginBottom: 12, padding: 8 }}
              >
                <option value="normal">Normale</option>
                <option value="advantage">Vantaggio</option>
                <option value="disadvantage">Svantaggio</option>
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
                <button onClick={() => setMultiplier((m) => Math.max(1, m - 1))} aria-label="Un dado in meno">−</button>
                <strong>×{multiplier}</strong>
                <button onClick={() => setMultiplier((m) => Math.min(20, m + 1))} aria-label="Un dado in più">+</button>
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
                <span style={{ opacity: 0.85 }}>Modificatore</span>

                <input
                  value={modifierInput}
                  onChange={(e) => setModifierInput(e.target.value)}
                  aria-label="Modificatore"
                  placeholder="+0"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    padding: 6,
                    borderRadius: 8,
                    border: "1px solid rgba(255,255,255,0.15)",
                    background: "#1e1e1e",
                    color: "#fff",
                  }}
                />

                <button onClick={() => setModifierInput("0")} >
                  Azzera
                </button>
              </div>

              <button
                onClick={() => dispatch({ type: "CLEAR_HISTORY" })}
                style={{ width: "100%", marginBottom: 8 }}
              >
                Cancella cronologia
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
                {state.history.filter((r) => !rolling || r.id !== current.result.id).map((r) => (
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
                        color: OUTCOME_COLORS[getOutcome(r)?.tone ?? "plain"],
                      }}
                    >
                      {r.total}
                    </strong>{" "}
                    — {r.notation}
                    {r.mode !== "normal" && ` (${MODE_LABELS[r.mode]})`}
                    {r.criticalDamage && " (danni critici)"}
                    {r.purpose && r.purpose !== "free" && ` · ${getOutcome(r)?.title}`}
                    <div style={{ fontSize: 12, opacity: 0.8 }}>
                      Tiri: {r.rolls.join(", ")}
                      {typeof r.chosen === "number" && ` → scelto ${r.chosen}`}
                      {r.modifier !== 0 &&
                        ` | modificatore: ${r.modifier > 0 ? "+" : ""}${r.modifier}`}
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
