import { useState } from "react";
import { Flag, ListChecks, LockKeyhole, Pause, Play, Plus, RotateCcw, Save, SkipForward, Trash2 } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { persistenceService } from "../../shared/persistence/persistence.service";
import { CampaignSelect } from "../campaign/CampaignSelect";
import { OrphanNotice } from "../campaign/OrphanNotice";
import { activeCampaign, ofActive } from "../campaign/party";
import { nextScene, SCENE_KINDS, sceneSpent, timeToEnd, type Scene, type SessionPlan } from "./session.reducer";
import { OpenScreenButton } from "../players/OpenScreenButton";
import { lastPlan, rememberPlan } from "./nextPlan";
import { SceneItem } from "./SceneItem";
import { SessionRecap } from "./SessionRecap";
import { formatClock, formatHour, formatMinutes } from "./time";
import { TimerForm } from "./TimerForm";
import { useNow } from "./useNow";

const newScene = (): Scene => ({
  id: crypto.randomUUID(), title: "", kind: SCENE_KINDS[0], minutes: 30, notes: "", done: false, spent: 0,
});

export default function SessionPage() {
  const { state, dispatch } = useApp();
  const { plans: allPlans, live } = state.session;
  const { campaigns } = state.campaign;
  const active = activeCampaign(state.campaign);
  const plans = ofActive(allPlans, state.campaign);
  const orphans = allPlans.filter((p) => !p.campaignId);
  const nameOf = (id?: string) => campaigns?.find((c) => c.id === id)?.name;
  /** La sessione in corso, quando è di un'altra campagna e quindi non è nell'elenco. */
  const liveElsewhere = live && !plans.some((p) => p.id === live.planId) ? allPlans.find((p) => p.id === live.planId) : undefined;
  const [openId, setOpenId] = useState<string | null>(() => live?.planId ?? lastPlan());
  const [saveMessage, setSaveMessage] = useState("");
  const plan = plans.find((p) => p.id === openId) ?? plans[0];

  /** Ricorda la scaletta aperta, per ritrovarla tornando nella pagina. */
  const openPlan = (id: string) => {
    rememberPlan(id);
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
      id: crypto.randomUUID(), name: `Sessione ${plans.length + 1}`, date: "", scenes: [newScene()], campaignId: active?.id,
    };
    dispatch({ type: "SESSION_PLAN_SAVE", payload: created });
    openPlan(created.id);
  };

  return (
    <section className="sessionPage">
      <header className="pageHeader">
        <h2 className="pageTitle">Sessione</h2>
        <p className="muted">Il tuo canovaccio: preparalo prima, consultalo e cambialo mentre giochi.</p>
      </header>
      {liveElsewhere && (
        <div className="campaignNotice">
          <p>È in corso "{liveElsewhere.name || "Senza nome"}", {nameOf(liveElsewhere.campaignId) ? `della campagna ${nameOf(liveElsewhere.campaignId)}` : "senza campagna"}.</p>
          <button type="button" className="btn" onClick={() => {
            dispatch({ type: "CAMPAIGNS_USE", payload: { id: liveElsewhere.campaignId } });
            openPlan(liveElsewhere.id);
          }}><Play size={16} /> Vai alla sessione in corso</button>
        </div>
      )}
      <OrphanNotice count={orphans.length} one="scaletta" many="scalette" onAdopt={(campaignId) => orphans.forEach((p) =>
        dispatch({ type: "SESSION_PLAN_SAVE", payload: { ...p, campaignId } }))} />

      <div className="sessionPlans">
        {plans.length > 0 && (
          <select aria-label="Scaletta aperta" value={plan?.id ?? ""} onChange={(e) => openPlan(e.target.value)}>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>{p.name || "Senza nome"}{p.date && ` (${p.date.split("-").reverse().join("/")})`}{!active && nameOf(p.campaignId) && ` · ${nameOf(p.campaignId)}`}</option>
            ))}
          </select>
        )}
        <button className="btn" onClick={createPlan}><Plus size={16} /> Nuova scaletta</button>
        {plan && <button className="btn primary" onClick={saveNow}><Save size={16} /> Salva</button>}
        <OpenScreenButton mode="logo" />
      </div>
      {(plan || saveMessage) && <p className="muted saveStatus" role="status">{saveMessage} Ogni modifica si salva da sola su questo dispositivo.</p>}

      {plan
        ? <PlanEditor key={plan.id} plan={plan} onMove={(campaignId) => {
            dispatch({ type: "SESSION_PLAN_SAVE", payload: { ...plan, campaignId } });
            // Con una campagna in uso la scaletta esce dall'elenco: va detto dov'è finita
            if (active) setSaveMessage(`"${plan.name || "Senza nome"}" ora è ${nameOf(campaignId) ? `nella campagna ${nameOf(campaignId)}` : "senza campagna"}.`);
          }} />
        : <div className="emptyState">{active ? `${active.name} non ha ancora una scaletta.` : "Non hai ancora una scaletta."} Creane una per preparare la prossima serata.</div>}
      {!plan && <TimerForm />}

    </section>
  );
}

function PlanEditor({ plan, onMove }: { plan: SessionPlan; onMove: (campaignId?: string) => void }) {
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
  const go = (sceneId: string, at: number) => {
    if (anyLive && !live && !window.confirm("C'è già un'altra sessione in corso. Vuoi passare a questa?")) return;
    dispatch({ type: "SESSION_GO", payload: { planId: plan.id, sceneId, now: at } });
  };

  const addScene = () => {
    const scene = newScene();
    save({ scenes: [...plan.scenes, scene] });
    setPicked(scene.id);
  };

  const planned = plan.scenes.reduce((sum, s) => sum + s.minutes, 0);
  const spent = plan.scenes.reduce((sum, s) => sum + sceneSpent(s, live, now), 0);
  const firstToDo = plan.scenes.find((s) => !s.done);
  // Si apre da sola la scena in corso; il Master può aprirne un'altra, "" se le chiude tutte
  const [picked, setPicked] = useState<string | null>(null);
  const [followed, setFollowed] = useState(live?.sceneId);
  if (followed !== live?.sceneId) {
    setFollowed(live?.sceneId);
    if (live) setPicked(null);
  }
  const openId = picked ?? live?.sceneId ?? (firstToDo ?? plan.scenes[0])?.id;
  const next = live ? nextScene(plan, live.sceneId) : null;
  const hasStarted = !!live || plan.scenes.some((s) => s.done || s.spent > 0 || s.events?.length);

  return (
    <>
      <div className="sessionPanel sessionHead">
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
                <button className="btn primary" onClick={() => go(firstToDo.id, Date.now())}>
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
      <details className="sessionDetails" open={!hasStarted}>
        <summary>Nome, data e campagna</summary>
        <div className="sessionHead">
        <label>Nome
          <input value={plan.name} onChange={(e) => save({ name: e.target.value })} maxLength={80} />
        </label>
        <label>Data
          <input type="date" value={plan.date} onChange={(e) => save({ date: e.target.value })} />
        </label>
        <CampaignSelect value={plan.campaignId} onChange={onMove} />
        </div>
      </details>
      </div>

      <h3 className="resourceGroup"><ListChecks size={18} aria-hidden="true" /> Scaletta <span>{plan.scenes.filter((s) => s.done).length} / {plan.scenes.length} fatte</span></h3>
      <ol className="sceneList" style={{ gridTemplateRows: `repeat(${plan.scenes.length}, auto) 1fr` }}>
        {plan.scenes.map((scene, i) => (
          <SceneItem key={scene.id} planId={plan.id} campaignId={plan.campaignId} scene={scene} index={i} count={plan.scenes.length} time={sceneSpent(scene, live, now)}
            isOpen={scene.id === openId} isCurrent={live?.sceneId === scene.id} isPaused={live?.runningSince === null} hasStarted={hasStarted}
            // Sullo schermo largo una scena resta sempre aperta a destra dell'elenco
            onToggle={() => setPicked(scene.id === openId && !matchMedia("(min-width: 1000px)").matches ? "" : scene.id)}
            onChange={(changes) => saveScene(scene.id, changes)}
            onGo={(at) => go(scene.id, at)}
            onMove={(step) => move(i, step)}
            onRemove={() => {
              const isEmpty = !scene.title && !scene.notes && !scene.spent && !scene.events?.length && !scene.cast?.length;
              if (isEmpty || window.confirm(`Eliminare "${scene.title || `scena ${i + 1}`}"?`)) {
                save({ scenes: plan.scenes.filter((x) => x.id !== scene.id) });
                setPicked(null);
              }
            }} />
        ))}
      </ol>
      <button className="btn addScene" onClick={addScene}><Plus size={16} /> Aggiungi scena</button>

      <TimerForm />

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
