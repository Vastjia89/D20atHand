---
name: plan-feature
description: Progetta una nuova funzionalità per D20atHand prima di scrivere codice, verificando impatto su tipi, IndexedDB, Supabase, DnD e routing GitHub Pages.
---

Prima di modificare file, produci un piano conciso in 5 punti:

1. **Modello dati e tipi**: quali tipi cambiano; verifica compatibilità con `erasableSyntaxOnly` (no `enum`) e `verbatimModuleSyntax` (`import type`).
2. **Persistenza (Local-first + Sync)**:
   - Serve aggiornare lo store/versione di IndexedDB (`idb`)?
   - Serve modificare `supabase_schema.sql` o policy RLS?
   - Cosa succede se l'utente modifica il dato offline e poi sincronizza?
3. **UI, CSS vanilla e Accessibilità**:
   - Classi CSS e variabili coinvolte (nessuna collisione globale).
   - Se usa `@dnd-kit/*`: gestione sensori touch/tastiera, collision detection e rollback su errore.
4. **Routing e Asset (`base: "/D20atHand/"`)**:
   - Nessun path hardcoded che inizia con `/` senza tener conto di `import.meta.env.BASE_URL`.
5. **Piano file-by-file**: elenco esatto dei file da creare o toccare.

Chiedi conferma solo se ci sono scelte architetturali ambigue; altrimenti procedi con l'implementazione.
