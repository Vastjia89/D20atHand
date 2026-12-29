import { useEffect, useState } from "react";
import { Check, Sword } from "lucide-react";

interface AddToEncounterButtonProps {
  onAdd: () => void;
  className?: string;
  /** Un personaggio giocante può stare nell'incontro una volta sola. */
  alreadyIn?: boolean;
}

/** Conferma per due secondi l'aggiunta, che altrimenti non si vedrebbe. */
export function AddToEncounterButton({ onAdd, className = "primaryButton", alreadyIn = false }: AddToEncounterButtonProps) {
  const [added, setAdded] = useState(0);

  useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(0), 2000);
    return () => clearTimeout(timer);
  }, [added]);

  return (
    <button
      className={className}
      aria-live="polite"
      disabled={alreadyIn}
      onClick={() => {
        onAdd();
        setAdded((n) => n + 1);
      }}
    >
      {alreadyIn ? <><Check size={16} /> Nell'Incontro</> : added ? <><Check size={16} /> Aggiunto{added > 1 && ` ×${added}`}</> : <><Sword size={16} /> Aggiungi all'Incontro</>}
    </button>
  );
}
