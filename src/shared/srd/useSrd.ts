import { useEffect, useState } from "react";
import { loadSrd, type SrdFile } from "./srd";

type SrdData<F extends SrdFile> = Awaited<ReturnType<typeof loadSrd<F>>>;

/** Carica un file del compendio. `data` è null finché non è pronto. */
export function useSrd<F extends SrdFile>(file: F): { data: SrdData<F> | null; error: string } {
  const [result, setResult] = useState<{ file: F; data: SrdData<F> | null; error: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadSrd(file)
      .then((data) => { if (!cancelled) setResult({ file, data, error: "" }); })
      .catch(() => {
        if (!cancelled) setResult({ file, data: null, error: "Compendio non caricato. Ricarica la pagina." });
      });
    return () => { cancelled = true; };
  }, [file]);

  // Dopo un cambio di file il risultato precedente non vale più.
  return result?.file === file ? result : { data: null, error: "" };
}
