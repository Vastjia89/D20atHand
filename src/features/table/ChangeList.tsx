import { ArrowRight } from "lucide-react";
import type { Change } from "./proposal";

/** Com'era e come diventa. */
export function ChangeList({ changes, isNew }: { changes: Change[]; isNew?: boolean }) {
  return (
    <dl className="changeList">
      {changes.map((c, i) => (
        <div key={`${c.label}-${i}`}>
          <dt>{c.label}</dt>
          <dd>{!isNew && <><s>{c.before}</s> <ArrowRight size={14} aria-label="diventa" /> </>}<strong>{c.after}</strong></dd>
        </div>
      ))}
    </dl>
  );
}
