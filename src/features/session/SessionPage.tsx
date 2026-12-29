import { useState } from "react";
import { ArrowDown, ArrowUp, Check, Flag, ListChecks, LockKeyhole, Pause, Play, Plus, RotateCcw, Save, SkipForward, Trash2 } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { persistenceService } from "../../shared/persistence/persistence.service";
import { MINUTE, nextScene, SCENE_KINDS, sceneSpent, timeToEnd, type Scene, type SessionPlan } from "./session.reducer";
import { SceneCast } from "./SceneCast";
import { SceneDiary } from "./SceneDiary";
import { SessionRecap } from "./SessionRecap";
import { formatClock, formatHour, formatMinutes } from "./time";
import { TimerForm } from "./TimerForm";
import { useNow } from "./useNow";

const LAST_PLAN_KEY = "d20-at-hand:last-plan";

const newScene = (): Scene => ({
  id: crypto.randomUUID(), title: "", kind: SCENE_KINDS[0], minutes: 30, notes: "", done: false, spent: 0,
});

export default function SessionPage() {
  const { state, dispatch } = useApp();
  const { plans, live } = state.session;
  const [openId, setOpenId] = useState<string | null>(() => live?.planId ?? localStorage.getItem(LAST_PLAN_KEY));
  const [saveMessage, setSaveMessage] = useState("");
  const plan = plans.find((p) => p.id === openId) ?? plans[0];

  /** Ricorda la scaletta aperta, per ritrovarla tornando nella pagina. */
  const openPlan = (id: string) => {
    localStorage.setItem(LAST_PLAN_KEY, id);
    setOpenId(id);
  };

  /** Le modifiche si salvano già da sole: il pulsante salva subito e dà la conferma. */
  const saveNow = async () => {
    try {
      await persistenceService.saveSession(state.session);
      setSaveMessage(`Salvato alle ${new Date().toLocaleTimeString("it-IT")}.`);
    } catch (error) {
      console.error(error);
      setSaveMessage("Salvataggio non riuscito: controlla lo spazio o le impostazioni del browser.");
    }
  };

  const createPlan = () => {
    const created: SessionPlan = {
      id: crypto.randomUUID(), name: `Sessione ${plans.length + 1}`, date: "", scenes: [newScene()],
    };
    dispatch({ type: "SESSION_PLAN_SAVE", payload: created });
    openPlan(created.id);
  };

  return (
    <section className="sessionPage">
      <header className="pageHeader">
        <h2 className="pageTitle">Sessione</h2>
        <p className="muted">Prepara la scaletta, poi segui i tempi mentre giochi.</p>
      </header>

      <div className="sessionPlans">
        {plans.length > 0 && (
          <select aria-label="Scaletta aperta" value={plan?.id ?? ""} onChange={(e) => openPlan(e.target.value)}>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>{p.name || "Senza nome"}{p.date && ` (${p.date.split("-").reverse().join("/")})`}</option>
            ))}
          </select>
        )}
        <button className="btn" onClick={createPlan}><Plus size={16} /> Nuova scaletta</button>
        {plan && <button className="btn primary" onClick={saveNow}><Save size={16} /> Salva</button>}
      </div>
      {plan && <p className="muted saveStatus" role="status">{saveMessage} Ogni modifica si salva da sola su questo dispositivo.</p>}

      {plan
        ? <PlanEditor key={plan.id} plan={plan} />
        : <div className="emptyState">Non hai ancora una scaletta. Creane una per preparare la prossima serata.</div>}

      <TimerForm />
    </section>
  );
}

function PlanEditor({ plan }: { plan: SessionPlan }) {
  const { state, dispatch } = useApp();
  const { live: anyLive } = state.session;
  const live = anyLive?.planId === plan.id ? anyLive : null;
  const now = useNow(live ? 1000 : 20_000);

  const save = (changes: Partial<SessionPlan>) => dispatch({ type: "SESSION_PLAN_SAVE", payload: { ...plan, ...changes } });
  const saveScene = (id: string, changes: Partial<Scene>) =>
    save({ scenes: plan.scenes.map((s) => (s.id === id ? { ...s, ...changes } : s)) });
  const move = (index: number, step: number) => {
    const scenes = [...plan.scenes];
    [scenes[index], scenes[index + step]] = [scenes[index + step], scenes[index]];
    save({ scenes });
  };
  const go = (sceneId: string) => {
    if (anyLive && !live && !window.confirm("C'è già un'altra sessione in corso. Vuoi passare a questa?")) return;
    dispatch({ type: "SESSION_GO", payload: { planId: plan.id, sceneId, now: Date.now() } });
  };

  const planned = plan.scenes.reduce((sum, s) => sum + s.minutes, 0);
  const spent = plan.scenes.reduce((sum, s) => sum + sceneSpent(s, live, now), 0);
  const firstToDo = plan.scenes.find((s) => !s.done);
  const next = live ? nextScene(plan, live.sceneId) : null;
  const hasStarted = !!live || plan.scenes.some((s) => s.done || s.spent > 0 || s.events?.length);

  return (
    <>
      <div className="sessionPanel sessionHead">
        <label>Nome
          <input value={plan.name} onChange={(e) => save({ name: e.target.value })} maxLength={80} />
        </label>
        <label>Data
          <input type="date" value={plan.date} onChange={(e) => save({ date: e.target.value })} />
        </label>
        <dl className="sessionTimes">
          <div><dt>Durata prevista</dt><dd>{formatMinutes(planned)}</dd></div>
          <div><dt>Giocato</dt><dd>{formatClock(spent)}</dd></div>
          {firstToDo && <div><dt>{live ? "Fine verso le" : "Se inizi ora, fine alle"}</dt><dd>{formatHour(now + timeToEnd(plan, live, now))}</dd></div>}
        </dl>
        <div className="sessionActions">
          {live ? (
            <>
              <button className="btn primary" onClick={() => dispatch({ type: "SESSION_NEXT", payload: { now: Date.now() } })}>
                {next ? <><SkipForward size={16} /> Scena successiva</> : <><Flag size={16} /> Concludi</>}
              </button>
              <button className="btn" onClick={() => dispatch({ type: "SESSION_PAUSE", payload: { now: Date.now() } })}>
                {live.runningSince === null ? <><Play size={16} /> Riprendi</> : <><Pause size={16} /> Pausa</>}
              </button>
              <button className="btn" onClick={() => dispatch({ type: "SESSION_STOP", payload: { now: Date.now() } })}>
                Termina sessione
              </button>
            </>
          ) : (
            <>
              {firstToDo && (
                <button className="btn primary" onClick={() => go(firstToDo.id)}>
                  <Play size={16} /> {spent > 0 ? "Riprendi la sessione" : "Inizia la sessione"}
                </button>
              )}
              {(spent > 0 || plan.scenes.some((s) => s.done)) && (
                <button
                  className="btn"
                  onClick={() => {
                    if (window.confirm("Azzerare i tempi e le scene completate di questa scaletta? Gli avvenimenti annotati restano.")) {
                      save({ scenes: plan.scenes.map((s) => ({ ...s, done: false, spent: 0 })) });
                    }
                  }}
                >
                  <RotateCcw size={16} /> Azzera tempi
                </button>
              )}
            </>
          )}
          <button
            className="btn"
            onClick={() => {
              if (window.confirm(`Eliminare la scaletta "${plan.name}"?`)) dispatch({ type: "SESSION_PLAN_REMOVE", payload: { id: plan.id } });
            }}
          >
            <Trash2 size={16} /> Elimina
          </button>
        </div>
      </div>

      <h3 className="resourceGroup"><ListChecks size={18} aria-hidden="true" /> Scaletta <span>{plan.scenes.filter((s) => s.done).length} / {plan.scenes.length} fatte</span></h3>
      <ol className="sceneList">
        {plan.scenes.map((scene, i) => {
          const time = sceneSpent(scene, live, now);
          const isCurrent = live?.sceneId === scene.id;
          const isLate = scene.minutes > 0 && time > scene.minutes * MINUTE;
          const label = scene.title || `scena ${i + 1}`;
          return (
            <li key={scene.id} className={`sceneCard ${isCurrent ? "current" : ""} ${scene.done ? "done" : ""}`}>
              <div className="sceneCard__main">
                <input
                  type="checkbox"
                  aria-label={`Fatta: ${label}`}
                  checked={scene.done}
                  disabled={isCurrent}
                  onChange={(e) => saveScene(scene.id, { done: e.target.checked })}
                />
                <input
                  className="sceneCard__title"
                  value={scene.title}
                  placeholder={`Titolo della scena ${i + 1}`}
                  aria-label={`Titolo della scena ${i + 1}`}
                  maxLength={120}
                  onChange={(e) => saveScene(scene.id, { title: e.target.value })}
                />
              </div>
              <div className="sceneCard__row">
                <select aria-label={`Tipo: ${label}`} value={scene.kind} onChange={(e) => saveScene(scene.id, { kind: e.target.value })}>
                  {SCENE_KINDS.map((k) => <option key={k}>{k}</option>)}
                </select>
                <label className="sceneCard__minutes">
                  <input
                    type="number"
                    min={0}
                    max={600}
                    value={scene.minutes || ""}
                    placeholder="0"
                    aria-label={`Minuti previsti: ${label}`}
                    onChange={(e) => saveScene(scene.id, { minutes: Math.min(600, Math.max(0, Math.round(Number(e.target.value) || 0))) })}
                  /> min
                </label>
                {time > 0 && <span className={`sceneCard__spent ${isLate ? "late" : ""}`}>{formatClock(time)}</span>}
              </div>
              <textarea
                value={scene.notes}
                rows={2}
                placeholder="Cosa succede, PNG, indizi, tesori..."
                aria-label={`Appunti: ${label}`}
                onChange={(e) => saveScene(scene.id, { notes: e.target.value })}
              />
              <SceneCast cast={scene.cast ?? []} sceneName={label} isCurrent={isCurrent} onChange={(cast) => saveScene(scene.id, { cast })} />
              {hasStarted && (
                <SceneDiary planId={plan.id} scene={scene} sceneName={label} onChange={(events) => saveScene(scene.id, { events })} />
              )}
              <div className="sceneCard__row">
                {isCurrent
                  ? <span className="sceneCard__now">{live?.runningSince === null ? "In pausa" : "In corso"}</span>
                  : <button className="btn" onClick={() => go(scene.id)}>{scene.done ? <Check size={16} /> : <Play size={16} />} {scene.done ? "Riapri" : "Vai qui"}</button>}
                <span className="sceneCard__tools">
                  <button className="btn" aria-label={`Sposta su: ${label}`} disabled={i === 0} onClick={() => move(i, -1)}><ArrowUp size={16} /></button>
                  <button className="btn" aria-label={`Sposta giù: ${label}`} disabled={i === plan.scenes.length - 1} onClick={() => move(i, 1)}><ArrowDown size={16} /></button>
                  <button
                    className="btn"
                    aria-label={`Elimina: ${label}`}
                    disabled={isCurrent}
                    onClick={() => {
                      const isEmpty = !scene.title && !scene.notes && !scene.spent && !scene.events?.length && !scene.cast?.length;
                      if (isEmpty || window.confirm(`Eliminare "${label}"?`)) save({ scenes: plan.scenes.filter((s) => s.id !== scene.id) });
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                </span>
              </div>
            </li>
          );
        })}
      </ol>
      <button className="btn addScene" onClick={() => save({ scenes: [...plan.scenes, newScene()] })}><Plus size={16} /> Aggiungi scena</button>

      {hasStarted && <SessionRecap plan={plan} />}

      {/* Chiusa a ogni apertura della pagina: al tavolo i giocatori possono vedere lo schermo */}
      <details className="sessionPanel sessionSecret">
        <summary>
          <LockKeyhole size={18} aria-hidden="true" />
          <span>
            <strong>Il segreto dietro la storia</strong>
            <small>Solo per il Dungeon Master{plan.secret?.trim() ? " · scritto, tocca per leggerlo" : " · facoltativo"}</small>
          </span>
        </summary>
        <textarea
          value={plan.secret ?? ""}
          rows={8}
          aria-label="Il segreto dietro la storia"
          placeholder="Che cosa sta succedendo davvero? Chi c'è dietro, che cosa vuole, che cosa i giocatori non sanno ancora..."
          onChange={(e) => save({ secret: e.target.value })}
        />
      </details>
    </>
  );
}
