---
name: refactor-clean
description: Riduce la complessità del codice, estrae hook/utilità riutilizzabili e rimuove codice morto mantenendo invariato il comportamento.
---

Analizza i file indicati (o quelli modificati di recente) e applica questi miglioramenti mirati:

1. **Separazione responsabilità**: estrai logica di stato complessa (es. sync `idb`/Supabase o handler `@dnd-kit`) dai componenti UI in custom hook dedicati.
2. **Pulizia TS strict**: elimina `any`, type assertion (`as ...`) evitabili, import o variabili inutilizzate (`noUnusedLocals` / `noUnusedParameters`).
3. **CSS vanilla**: consolida regole duplicate e usa custom properties CSS per colori, spaziature e z-index (specialmente per overlay drag-and-drop).
4. **Verifica finale**: esegui `npx tsc -b && npm run lint && npm run build` e riassumi cosa è stato semplificato.
