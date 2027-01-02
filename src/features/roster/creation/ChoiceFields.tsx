import type { Resolved, Step } from "./creation";

interface ChoiceFieldsProps {
  step: Step;
  resolved: Resolved;
  onChoose: (id: string, value: string) => void;
}

/** Le scelte del passo. Ciò che ha già da un'altra fonte non si può riscegliere. */
export function ChoiceFields({ step, resolved, onChoose }: ChoiceFieldsProps) {
  const list = resolved.choices.filter((c) => c.step === step);
  if (list.length === 0) return null;
  return (
    <div className="formRow">
      {list.map((c) => {
        const value = resolved.values[c.id] ?? "";
        return (
          <label key={c.id}>{c.label}
            {c.options.length === 0 ? (
              <input value={value} onChange={(e) => onChoose(c.id, e.target.value)} maxLength={60} />
            ) : (
              <select value={value} onChange={(e) => onChoose(c.id, e.target.value)}>
                <option value="">Scegli</option>
                {c.options.map((o) => (
                  <option key={o} disabled={!!c.group && o !== value && resolved.taken[c.group]?.includes(o)}>{o}</option>
                ))}
              </select>
            )}
          </label>
        );
      })}
    </div>
  );
}
