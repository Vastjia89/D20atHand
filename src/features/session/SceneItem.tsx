import { ArrowDown, ArrowUp, Check, Play, Trash2 } from "lucide-react";
import { SceneCast } from "./SceneCast";
import { SceneDiary } from "./SceneDiary";
import { MINUTE, SCENE_KINDS, type Scene } from "./session.reducer";
import { formatClock } from "./time";

interface SceneItemProps {
  planId: string;
  campaignId?: string;
  scene: Scene;
  index: number;
  count: number;
  /** Tempo già passato nella scena, in millisecondi. */
  time: number;
  isOpen: boolean;
  isCurrent: boolean;
  isPaused: boolean;
  hasStarted: boolean;
  onToggle: () => void;
  onChange: (changes: Partial<Scene>) => void;
  onGo: (at: number) => void;
  onMove: (step: number) => void;
  onRemove: () => void;
}

/** Una scena del canovaccio: una riga sempre visibile e, se aperta, tutto il contenuto da leggere e modificare. */
export function SceneItem({ planId, campaignId, scene, index, count, time, isOpen, isCurrent, isPaused, hasStarted, onToggle, onChange, onGo, onMove, onRemove }: SceneItemProps) {
  const label = scene.title || `scena ${index + 1}`;
  const isLate = scene.minutes > 0 && time > scene.minutes * MINUTE;
  const people = (scene.cast ?? []).reduce((sum, m) => sum + m.count, 0);
  const details = [scene.kind, scene.minutes > 0 && `${scene.minutes} min`, people > 0 && `${people} tra PNG e mostri`, !!scene.events?.length && (scene.events.length === 1 ? "1 avvenimento" : `${scene.events.length} avvenimenti`)];

  return (
    <li className={`sceneItem ${isCurrent ? "current" : ""} ${scene.done ? "done" : ""} ${isOpen ? "open" : ""}`}>
      <div className="sceneRow">
        <input type="checkbox" aria-label={`Fatta: ${label}`} checked={scene.done} disabled={isCurrent} onChange={(e) => onChange({ done: e.target.checked })} />
        <button type="button" aria-expanded={isOpen} onClick={onToggle}>
          <strong>{index + 1}. {scene.title || "Senza titolo"}</strong>
          <small>{details.filter(Boolean).join(" · ")}</small>
          {isCurrent && <span className="sceneCard__now">{isPaused ? "In pausa" : "In corso"}</span>}
        </button>
        {time > 0 && <span className={`sceneCard__spent ${isLate ? "late" : ""}`}>{formatClock(time)}</span>}
      </div>

      {isOpen && (
        <div className={`sceneCard ${isCurrent ? "current" : ""}`}>
          <input className="sceneCard__title" value={scene.title} placeholder={`Titolo della scena ${index + 1}`} aria-label={`Titolo della scena ${index + 1}`} maxLength={120} onChange={(e) => onChange({ title: e.target.value })} />
          <div className="sceneCard__row">
            <select aria-label={`Tipo: ${label}`} value={scene.kind} onChange={(e) => onChange({ kind: e.target.value })}>
              {SCENE_KINDS.map((k) => <option key={k}>{k}</option>)}
            </select>
            <label className="sceneCard__minutes">
              <input type="number" min={0} max={600} value={scene.minutes || ""} placeholder="0" aria-label={`Minuti previsti: ${label}`}
                onChange={(e) => onChange({ minutes: Math.min(600, Math.max(0, Math.round(Number(e.target.value) || 0))) })} /> min
            </label>
          </div>
          <textarea value={scene.notes} rows={4} placeholder="Cosa succede, PNG, indizi, tesori..." aria-label={`Appunti: ${label}`} onChange={(e) => onChange({ notes: e.target.value })} />
          <SceneCast campaignId={campaignId} cast={scene.cast ?? []} sceneName={label} isCurrent={isCurrent} onChange={(cast) => onChange({ cast })} />
          {hasStarted && <SceneDiary planId={planId} scene={scene} sceneName={label} onChange={(events) => onChange({ events })} />}
          <div className="sceneCard__row">
            {!isCurrent && <button className="btn" onClick={() => onGo(Date.now())}>{scene.done ? <Check size={16} /> : <Play size={16} />} {scene.done ? "Riapri" : "Vai qui"}</button>}
            <span className="sceneCard__tools">
              <button className="btn" aria-label={`Sposta su: ${label}`} disabled={index === 0} onClick={() => onMove(-1)}><ArrowUp size={16} /></button>
              <button className="btn" aria-label={`Sposta giù: ${label}`} disabled={index === count - 1} onClick={() => onMove(1)}><ArrowDown size={16} /></button>
              <button className="btn" aria-label={`Elimina: ${label}`} disabled={isCurrent} onClick={onRemove}><Trash2 size={16} /></button>
            </span>
          </div>
        </div>
      )}
    </li>
  );
}
