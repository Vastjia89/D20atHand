interface PipsProps {
  label: string;
  max: number;
  spent: number;
  onChange: (spent: number) => void;
}

/** Usi rimasti: pallini fino a 6, altrimenti un contatore. Un tocco spende o restituisce. */
export function Pips({ label, max, spent, onChange }: PipsProps) {
  const left = Math.max(0, max - spent);
  if (max > 6) {
    return (
      <div className="pips" role="group" aria-label={label}>
        <button type="button" className="btn" disabled={left === 0} onClick={() => onChange(spent + 1)} aria-label={`${label}: spendi 1`}>−</button>
        <strong>{left}/{max}</strong>
        <button type="button" className="btn" disabled={spent <= 0} onClick={() => onChange(spent - 1)} aria-label={`${label}: restituisci 1`}>+</button>
      </div>
    );
  }
  return (
    <div className="pips" role="group" aria-label={`${label}: ${left} su ${max}`}>
      {Array.from({ length: max }, (_, i) => {
        const isLeft = i < left;
        return (
          <button
            key={i} type="button" className={`pip ${isLeft ? "full" : ""}`}
            aria-label={isLeft ? `${label}: spendi 1` : `${label}: restituisci 1`}
            onClick={() => onChange(spent + (isLeft ? 1 : -1))}
          />
        );
      })}
    </div>
  );
}
