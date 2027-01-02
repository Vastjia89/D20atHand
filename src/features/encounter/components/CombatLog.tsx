import { ScrollText } from "lucide-react";
import type { LogEntry } from "../types";

/** Cosa è successo in combattimento, dal più recente. */
export function CombatLog({ log }: { log: LogEntry[] }) {
  if (log.length === 0) return null;
  const newest = [...log].reverse();
  return (
    <details className="combatLog">
      <summary><ScrollText size={18} aria-hidden="true" /> Registro del combattimento <span>{log.length}</span></summary>
      <ol>
        {newest.map((entry, i) => (
          <li key={entry.n}>
            {newest[i - 1]?.round !== entry.round && <strong>Round {entry.round}</strong>}
            {entry.text}
          </li>
        ))}
      </ol>
    </details>
  );
}
