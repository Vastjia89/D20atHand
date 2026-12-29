---
name: verify-app
description: Esegue la verifica completa di D20atHand (typecheck, lint, build) e controlla bug logici su Supabase, IndexedDB, React 19, DnD e GitHub Pages.
disable-model-invocation: true
---

Esegui in ordine:

1. **Controlli automatici obbligatori**:
   Lancia `npx tsc -b && npm run lint && npm run build`. Se uno fallisce, correggi e riesegui tutto finché non esce con codice 0.

2. **Audit mirato sulle modifiche recenti** (`git diff HEAD`, più i file nuovi elencati da `git status --short`, che il diff non mostra):
   - **React 19 & Hooks**: dipendenze `useEffect` corrette (regole `react-hooks`), nessuna mutazione diretta dello stato, pulizia di listener/timer.
   - **IndexedDB & Supabase**: gestione errori di rete (`try/catch` o controllo `{ error }`), nessuna race condition tra scrittura locale e sync remoto, coerenza con `supabase_schema.sql`.
   - **GitHub Pages (`/D20atHand/`)**: verifica che `vite.config.ts`, il `basename` di `createBrowserRouter` e gli URL statici funzionino sotto sub-path.
   - **CSS vanilla**: niente selettori non usati o rotture responsive su mobile (fondamentale per schede/tool al tavolo).

3. **Report finale**:
   Elenca esito dei 3 comandi, eventuali rischi residui e cosa testare manualmente nel browser.
