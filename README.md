<p align="center">
  <img src="public/logo/d20-at-hand.png" alt="Logo di D20 at Hand" width="180">
</p>

<h1 align="center">D20 at Hand</h1>

<p align="center">
  Tutto quello che serve al Dungeon Master di D&amp;D 5e durante la partita, in un'unica app in italiano.
</p>

<p align="center">
  <a href="https://vastjia89.github.io/D20atHand/"><strong>Prova la demo</strong></a> ·
  <a href="https://github.com/Vastjia89/D20atHand/archive/refs/heads/main.zip">Scarica il progetto</a> ·
  <a href="LICENSE">Licenza MIT</a>
</p>

![La scaletta della sessione, con la scena in corso, i PNG, i mostri e gli avvenimenti annotati](screenshots/v2-sessione.webp)

D20 at Hand ti aiuta a preparare la serata, a condurla rispettando i tempi e a gestire i combattimenti. Funziona nel browser, su computer e telefono. Non serve registrarsi: i dati restano sul tuo dispositivo.

## Cosa puoi fare

### Preparare e condurre la sessione

- Scrivi la **scaletta** in scene, con appunti, durata prevista e un segreto solo per il Master.
- Scegli per ogni scena **PNG, mostri e incontri salvati**: li ritrovi pronti quando inizia il combattimento.
- Segui **tempi e timer** in una barra visibile in ogni pagina.
- Annota gli **avvenimenti** mentre giochi e ottieni il **resoconto** della partita.

### Gestire il combattimento

![Il combattimento, con iniziativa, punti ferita e condizioni](screenshots/v2-combattimento.webp)

- Iniziativa, turni, round, danni, cure e punti ferita temporanei.
- Condizioni, concentrazione, indebolimento e tiri salvezza contro morte secondo le regole.
- **Azioni dei mostri** da usare con un tocco: tiro per colpire, danni, ricarica, usi al giorno e azioni leggendarie, letti dalla scheda ufficiale.
- **Annulla** e registro di tutto quello che succede.
- Difficoltà dell'incontro calcolata sui livelli del gruppo.
- Mostri e PNG creati da te, anche partendo da una scheda ufficiale.

- Alla fine dello scontro **ferite ed esperienza** tornano sulle schede, se lo confermi tu.

### Seguire i personaggi del gruppo

- **Creazione guidata** di un personaggio giocante: razza, classe, punteggi (4d6, serie standard, 27 punti o dadi tirati al tavolo), background, incantesimi ed equipaggiamento.
- **Più campagne**: ognuna ha i suoi personaggi giocanti, il suo diario e le sue scalette.
- **Il gruppo a colpo d'occhio**: punti ferita, Classe Armatura, Percezione passiva, CD degli incantesimi ed esperienza.
- **Scheda completa**: l'app calcola modificatori, tiri salvezza e abilità; un tocco tira il dado.
- **Slot, Dadi Vita, privilegi e riposi**, con i recuperi previsti dalle regole.
- **Incantesimi ed equipaggiamento** scelti dal compendio, con incantesimi preparati, oggetti in sintonia, monete e peso.
- **Punti esperienza e passaggio di livello**, sempre con la tua conferma.
- Privilegi delle **12 classi** e tratti delle **9 razze** dell'SRD in italiano.

### Mostrare ai giocatori solo quello che vuoi

- **Schermo dei giocatori** in una seconda finestra, per TV o monitor: turni, immagini o un testo scelto da te.
- Punti ferita e note dei mostri non compaiono mai; nomi e creature nascoste li decidi tu.

### Ricordare la campagna

- Una pagina **Campagna** che riunisce gruppo, sessioni, missioni, note e tutto quello che segue.
- **Diario** di PNG, luoghi, fazioni, missioni e oggetti, collegati tra loro e alle sessioni.
- **PNG in una pagina sola**: ritratto, storia, segreto, legami e, se può combattere, i valori di gioco.
- **Patti del tavolo**: i temi da evitare e gli accordi presi con il gruppo.
- **Legami**: una mappa a nodi di personaggi, PNG, fazioni e luoghi, con rapporti che cambiano nel tempo e segreti solo per il Master.
- **Cronologia**: eventi, sessioni e fatti passati su un'unica linea del tempo, filtrabile per persona.
- **Calendario** della campagna: giorni trascorsi, viaggi con il passo ufficiale, scadenze delle missioni.
- **Bottino** da dividere tra i personaggi, monete e oggetti.
- **Mappe** con zone nascoste: ai giocatori arriva solo la parte scoperta.
- **Multiclasse** e bonus fissi degli oggetti magici calcolati dalla scheda.
- **Scheda da stampare** o salvare in PDF.
- Ricerca anche per descrizione: "mercante zoppo" trova la persona giusta.
- Un segreto per ogni voce, solo per il Master.

### Consultare le regole in italiano

![L'elenco dei mostri filtrato per grado di sfida](screenshots/v2-mostri.webp)

- **317 mostri, 319 incantesimi, 219 oggetti e 236 oggetti magici** con i testi ufficiali dell'SRD 5.1 in italiano.
- Filtri per classe, livello, tipo, taglia, grado di sfida, rarità e altro.
- Ricerca rapida con `Ctrl+K`.
- Illustrazioni per 166 mostri; puoi aggiungere le tue immagini a ogni scheda.

| Scheda di un mostro | Dadi 3D |
| --- | --- |
| ![La scheda del ghoul con la sua illustrazione](screenshots/v2-scheda-mostro.webp) | ![Il lancio di un d20 in 3D](screenshots/v2-dadi.webp) |

I **dadi 3D** hanno animazione e suoni, e riconoscono colpi critici e fallimenti automatici.

### Anche dal telefono

![La sessione, il combattimento e i mostri su telefono](screenshots/v2-telefono.webp)

## Scaricarlo e avviarlo

Se vuoi solo usarlo, apri la [demo](https://vastjia89.github.io/D20atHand/). Per averlo sul tuo computer:

1. Installa [Node.js](https://nodejs.org/) (versione 20.19 o successiva della 20, oppure 22.12 o più recente).
2. [Scarica lo ZIP](https://github.com/Vastjia89/D20atHand/archive/refs/heads/main.zip) ed estrailo, oppure usa Git:

   ```bash
   git clone https://github.com/Vastjia89/D20atHand.git
   ```

3. Apri un terminale nella cartella del progetto e installa ciò che serve:

   ```bash
   npm install
   ```

4. Avvia l'app:

   ```bash
   npm run dev
   ```

5. Apri http://localhost:5173 nel browser.

## I tuoi dati

Personaggi, sessioni e immagini sono salvati **solo nel browser che usi**. Se cancelli i dati del browser, si perdono: dalla home puoi scaricare una copia di sicurezza e ricaricarla, anche su un altro dispositivo.

## Per chi sviluppa

React 19, TypeScript, Vite, React Router, IndexedDB, dnd-kit, Vitest e CSS senza framework. I dadi 3D sono disegnati su canvas, senza librerie grafiche.

| Comando | Cosa fa |
| --- | --- |
| `npm run dev` | Avvia l'app in locale |
| `npm test` | Esegue i test |
| `npm run lint` | Controlla il codice |
| `npm run build` | Crea la versione da pubblicare in `dist/` |

```txt
src/
├── app/        # avvio, pagine e stato globale
├── features/   # una cartella per funzione: session, encounter, roster, monsters...
├── shared/     # componenti comuni, dati dell'SRD, illustrazioni, salvataggio
└── styles/     # stile
```

Segnalazioni e proposte sono benvenute nelle [issue](https://github.com/Vastjia89/D20atHand/issues).

## Prossimi passi

- Tavolo condiviso tra Master e giocatori, con schede personali.
- Passaggi di livello approvati dal Master.
- Illustrazioni per gli altri mostri e per gli oggetti magici.

Il **tavolo condiviso** collega i telefoni dei giocatori direttamente al browser del DM: niente account, niente database, niente costi. Ogni giocatore inquadra un QR e, quando il DM gli assegna il personaggio, vede la propria scheda. Può anche creare il personaggio o proporre modifiche: il DM vede com'era e come diventa, e solo se approva la scheda cambia. [PeerJS](https://peerjs.com) serve a far trovare i dispositivi e, se la rete blocca il collegamento diretto, a far passare i dati cifrati. Per provarlo in locale con un telefono: `npm run dev -- --host` e `VITE_PUBLIC_URL=http://indirizzo-del-computer:5173` in `.env.local`.

## Licenza e crediti

Il codice è distribuito con [licenza MIT](LICENSE): puoi usarlo, modificarlo e condividerlo.

Questo lavoro include materiale del System Reference Document 5.1 ("SRD 5.1") di Wizards of the Coast LLC disponibile al sito https://dnd.wizards.com/it/resources/systems-reference-document. L'SRD 5.1 è concesso in licenza sotto l'Attribuzione 4.0 Internazionale di Creative Commons disponibile al sito https://creativecommons.org/licenses/by/4.0/legalcode.it.

Icone da [game-icons.net](https://game-icons.net) (CC BY 3.0). Logo, sfondo e illustrazioni sono generati con l'intelligenza artificiale. I dettagli sono in [CREDITS.md](CREDITS.md).

D20 at Hand è un progetto amatoriale non ufficiale, non affiliato, approvato o sponsorizzato da Wizards of the Coast.

---

Creato da Sebastiano Ticli. Com'era all'inizio: [README della prima versione](docs/README-prima-versione.md).
