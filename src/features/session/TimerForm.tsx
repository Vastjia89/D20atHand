import { useState } from "react";
import { Timer } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { MINUTE } from "./session.reducer";

const PRESETS = [1, 5, 10, 15];

/** Crea un conto alla rovescia, che compare subito nella barra in alto. */
export function TimerForm() {
  const { dispatch } = useApp();
  const [name, setName] = useState("");
  const [minutes, setMinutes] = useState("");
  const custom = Number(minutes.replace(",", "."));
  const isValid = custom > 0 && custom <= 600;

  const start = (value: number) => {
    const duration = Math.round(value * MINUTE);
    dispatch({
      type: "SESSION_TIMER_ADD",
      payload: { id: crypto.randomUUID(), name: name.trim() || "Timer", duration, left: duration, endsAt: Date.now() + duration },
    });
    setName("");
    setMinutes("");
  };

  return (
    <section className="sessionPanel">
      <h3><Timer size={18} aria-hidden="true" /> Timer</h3>
      <p className="muted">Conto alla rovescia visibile in ogni pagina. Alla fine suona.</p>
      <form className="timerForm" onSubmit={(e) => { e.preventDefault(); if (isValid) start(custom); }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome, per esempio Enigma" aria-label="Nome del timer" maxLength={40} />
        <input value={minutes} onChange={(e) => setMinutes(e.target.value)} placeholder="Minuti" aria-label="Minuti del timer" inputMode="decimal" />
        <button className="btn" disabled={!isValid}>Avvia</button>
      </form>
      <div className="timerPresets">
        {PRESETS.map((m) => (
          <button key={m} type="button" className="tabButton" onClick={() => start(m)}>{m} min</button>
        ))}
      </div>
    </section>
  );
}
