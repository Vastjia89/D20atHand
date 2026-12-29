import { useSearchParams } from "react-router-dom";

/** Filtri tenuti nell'indirizzo: si possono salvare, condividere e ritrovare tornando indietro. */
export function useFilterParams() {
  const [params, setParams] = useSearchParams();
  const update = (changes: Record<string, string>) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      for (const [key, value] of Object.entries(changes)) {
        if (value) next.set(key, value);
        else next.delete(key);
      }
      return next;
    }, { replace: true });
  return { params, update };
}
