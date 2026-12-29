# D20atHand — Regole progetto

## Stack e vincoli TS
- TypeScript ~5.9 `strict` con `verbatimModuleSyntax` e `erasableSyntaxOnly`:
  - Usa sempre `import type` per i tipi.
  - Non usare `enum`, `namespace` o parameter properties nei costruttori (usa union literal `as const`).
- Styling: CSS vanilla (niente Tailwind o CSS-in-JS).
- Routing e deploy: React Router 7 su GitHub Pages con `base: "/D20atHand/"`. Attenzione a path assoluti per asset/immagini (usa `import.meta.env.BASE_URL`, che termina già con `/`) e `basename` del router.

## Persistenza e dati
- Dati locali su IndexedDB (`idb`) + sync cloud su Supabase (`supabase_schema.sql`).
- Ogni modifica allo schema o alle query deve rispettare RLS, tipi allineati a `supabase_schema.sql` e gestione offline/conflitti.

## Controlli obbligatori
Prima di considerare concluso qualsiasi task devono passare senza errori:
1. `npx tsc -b`
2. `npm run lint`
3. `npm run build`

Lo Stop hook in `.claude/settings.json` li esegue e blocca la fine del turno se falliscono. Correggi la causa: non aggirarli con `any`, `@ts-ignore` o `eslint-disable`.
