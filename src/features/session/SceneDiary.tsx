import { Star, Trash2 } from "lucide-react";
import { EventForm } from "./EventForm";
import type { Scene, SceneEvent } from "./session.reducer";
import { formatHour } from "./time";

interface SceneDiaryProps {
  planId: string;
  scene: Scene;
  sceneName: string;
  onChange: (events: SceneEvent[]) => void;
}

/** Quello che è successo davvero nella scena, distinto dagli appunti di preparazione. */
export function SceneDiary({ planId, scene, sceneName, onChange }: SceneDiaryProps) {
  const events = scene.events ?? [];
  const edit = (id: string, changes: Partial<SceneEvent>) =>
    onChange(events.map((e) => (e.id === id ? { ...e, ...changes } : e)));

  return (
    <div className="sceneDiary">
      <h4>Avvenimenti</h4>
      {events.length > 0 && (
        <ul>
          {events.map((event) => (
            <li key={event.id} className={event.important ? "important" : ""}>
              <time>{formatHour(event.at)}</time>
              <textarea
                rows={1}
                value={event.text}
                aria-label={`Avvenimento delle ${formatHour(event.at)}`}
                onChange={(e) => edit(event.id, { text: e.target.value })}
              />
              <button
                type="button"
                className={`btn eventStar ${event.important ? "on" : ""}`}
                aria-pressed={event.important}
                aria-label="Avvenimento importante"
                title="Avvenimento importante"
                onClick={() => edit(event.id, { important: !event.important })}
              >
                <Star size={16} />
              </button>
              <button
                type="button"
                className="btn"
                aria-label="Elimina l'avvenimento"
                onClick={() => {
                  if (!event.text.trim() || window.confirm("Eliminare questo avvenimento?")) onChange(events.filter((e) => e.id !== event.id));
                }}
              >
                <Trash2 size={16} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <EventForm planId={planId} sceneId={scene.id} sceneName={sceneName} />
    </div>
  );
}
