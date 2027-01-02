import { useState } from "react";
import { Star } from "lucide-react";
import { bookOf } from "../campaign/campaign.reducer";
import { useApp } from "../../app/providers/useApp";

interface EventFormProps {
  planId: string;
  sceneId: string;
  sceneName: string;
}

/** Annota un avvenimento nella scena, con l'ora in cui succede. */
export function EventForm({ planId, sceneId, sceneName }: EventFormProps) {
  const { state, dispatch } = useApp();
  // Il giorno della storia, se il Master usa il calendario
  const day = bookOf(state.campaign, state.session.plans.find((p) => p.id === planId)?.campaignId).calendar?.day;
  const [text, setText] = useState("");
  const [important, setImportant] = useState(false);

  return (
    <form
      className="eventForm"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        dispatch({
          type: "SESSION_EVENT_ADD",
          payload: { planId, sceneId, event: { id: crypto.randomUUID(), at: Date.now(), text: text.trim(), important, day } },
        });
        setText("");
        setImportant(false);
      }}
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Che cosa è successo?"
        aria-label={`Annota un avvenimento: ${sceneName}`}
      />
      <button
        type="button"
        className={`btn eventStar ${important ? "on" : ""}`}
        aria-pressed={important}
        aria-label="Avvenimento importante"
        title="Avvenimento importante"
        onClick={() => setImportant(!important)}
      >
        <Star size={16} />
      </button>
      <button className="btn" disabled={!text.trim()}>Annota</button>
    </form>
  );
}
