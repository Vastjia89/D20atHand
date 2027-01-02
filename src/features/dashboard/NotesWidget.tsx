import { StickyNote } from "lucide-react";
import { useBook } from "../campaign/useBook";
import { useCampaigns } from "../campaign/useCampaigns";
import { useDashboard } from "./hooks/useDashboard";

/** Ogni campagna ha le sue note. Con "Tutte" si vedono quelle generali, le uniche che esistevano prima. */
export function NotesWidget() {
  const { sessionNotes, updateNotes } = useDashboard();
  const { active } = useCampaigns();
  const { book, save } = useBook();
  const text = active ? book.notes ?? "" : sessionNotes;

  const adopt = () => {
    save({ notes: [text, sessionNotes].filter((t) => t.trim()).join("\n\n") });
    updateNotes("");
  };

  return (
    <section className="dashboardWidget">
      <header className="widgetHeader">
        <StickyNote size={20} />
        <h3>Note veloci{active && ` di ${active.name}`}</h3>
      </header>
      <div className="widgetBody">
        <textarea
          className="sessionNotesArea"
          aria-label="Note veloci"
          placeholder="Un nome improvvisato, un'idea, qualcosa da non dimenticare..."
          value={text}
          onChange={(e) => (active ? save({ notes: e.target.value }) : updateNotes(e.target.value))}
        />
        {active && sessionNotes.trim() && (
          <div className="campaignNotice">
            <p>Ci sono note scritte senza campagna.</p>
            <button type="button" className="btn" onClick={adopt}>Spostale qui</button>
          </div>
        )}
      </div>
    </section>
  );
}
