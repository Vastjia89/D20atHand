import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { BellRing, NotebookPen, Pause, Play, SkipForward, X } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { playAlarm } from "./alarm";
import { EventForm } from "./EventForm";
import { MINUTE, nextScene, sceneSpent, timerLeft, timeToEnd } from "./session.reducer";
import { formatClock, formatHour, formatLeft } from "./time";
import { useNow } from "./useNow";

/** Scena in corso e timer, visibili in ogni pagina. Senza sessione né timer non occupa spazio. */
export function SessionBar() {
  const { state } = useApp();
  const { live, timers } = state.session;
  return live || timers.length > 0 ? <ActiveBar /> : null;
}

function ActiveBar() {
  const { state, dispatch } = useApp();
  const { plans, live, timers } = state.session;
  const now = useNow(500);
  const [isWriting, setIsWriting] = useState(false);

  // Suona una volta sola per ogni scadenza, e non per quelle passate mentre l'app era chiusa
  const rung = useRef(new Set<string>());
  useEffect(() => {
    for (const t of timers) {
      const key = `${t.id}@${t.endsAt}`;
      if (t.endsAt === null || t.endsAt > now || rung.current.has(key)) continue;
      rung.current.add(key);
      if (now - t.endsAt < 5000) playAlarm();
    }
  }, [timers, now]);

  const plan = plans.find((p) => p.id === live?.planId);
  const scene = plan?.scenes.find((s) => s.id === live?.sceneId);
  const spent = scene ? sceneSpent(scene, live, now) : 0;
  const planned = scene ? scene.minutes * MINUTE : 0;
  const late = planned > 0 && spent > planned;
  const paused = live?.runningSince === null;
  const next = plan && live ? nextScene(plan, live.sceneId) : null;

  return (
    <aside className="sessionBar" aria-label="Sessione in corso">
      {plan && scene && (
        <div className={`sessionBar__scene ${late ? "late" : ""}`}>
          <Link to="/session" className="sessionBar__title">
            <strong>{scene.title || "Scena senza titolo"}</strong>
            <span>{next ? `Poi: ${next.title || "scena senza titolo"} · ` : "Ultima scena · "}fine verso le {formatHour(now + timeToEnd(plan, live, now))}</span>
          </Link>
          <span className="sessionBar__clock" title={late ? "Oltre il tempo previsto" : undefined}>
            {formatClock(spent)}{planned > 0 && <small> / {formatClock(planned)}</small>}
          </span>
          <button
            type="button"
            className="sessionBar__button"
            aria-label="Annota un avvenimento"
            title="Annota un avvenimento"
            aria-expanded={isWriting}
            onClick={() => setIsWriting(!isWriting)}
          >
            <NotebookPen size={18} />
          </button>
          <button
            type="button"
            className="sessionBar__button"
            aria-label={paused ? "Riprendi la sessione" : "Metti in pausa la sessione"}
            onClick={() => dispatch({ type: "SESSION_PAUSE", payload: { now: Date.now() } })}
          >
            {paused ? <Play size={18} /> : <Pause size={18} />}
          </button>
          <button
            type="button"
            className="sessionBar__button"
            aria-label={next ? "Scena successiva" : "Concludi la sessione"}
            title={next ? "Scena successiva" : "Concludi la sessione"}
            onClick={() => dispatch({ type: "SESSION_NEXT", payload: { now: Date.now() } })}
          >
            <SkipForward size={18} />
          </button>
          {planned > 0 && <div className="sessionBar__progress" style={{ width: `${Math.min(100, (spent / planned) * 100)}%` }} />}
        </div>
      )}
      {plan && scene && isWriting && (
        <div className="sessionBar__write">
          <EventForm key={scene.id} planId={plan.id} sceneId={scene.id} sceneName={scene.title || "scena in corso"} />
          {!!scene.events?.length && <p role="status">Ultimo: {scene.events[scene.events.length - 1].text}</p>}
        </div>
      )}
      {timers.length > 0 && (
        <ul className="sessionBar__timers">
          {timers.map((t) => {
            const left = timerLeft(t, now);
            const expired = left <= 0;
            const running = t.endsAt !== null && !expired;
            return (
              <li key={t.id} className={expired ? "expired" : ""}>
                <button
                  type="button"
                  aria-label={`${t.name}: ${expired ? "scaduto, fai ripartire" : running ? "ferma" : "avvia"}`}
                  onClick={() => dispatch({ type: "SESSION_TIMER_TOGGLE", payload: { id: t.id, now: Date.now() } })}
                >
                  {expired ? <BellRing size={14} /> : running ? <Pause size={14} /> : <Play size={14} />}
                  <span>{t.name}</span>
                  <b>{expired ? "Scaduto" : formatLeft(left)}</b>
                </button>
                <button
                  type="button"
                  aria-label={`Togli il timer ${t.name}`}
                  onClick={() => dispatch({ type: "SESSION_TIMER_REMOVE", payload: { id: t.id } })}
                >
                  <X size={14} />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
