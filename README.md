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
- Difficoltà dell'incontro calcolata sui livelli del gruppo.
- Mostri e PNG creati da te, anche partendo da una scheda ufficiale.

### Consultare le regole in italiano

![L'elenco dei mostri filtrato per grado di sfida](screenshots/v2-mostri.webp)

- **317 mostri, 319 incantesimi, 219 oggetti e 236 oggetti magici** con i testi ufficiali dell'SRD 5.1 in italiano.
- Filtri per classe, livello, tipo, taglia, grado di sfida, rarità e altro.
- Ricerca rapida con `Ctrl+K`.
- Illustrazioni per 86 mostri; puoi aggiungere le tue immagini a ogni scheda.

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
- Mappe.
- Illustrazioni per gli altri mostri e per gli oggetti magici.

Il file `supabase_schema.sql` e il codice collegato a Supabase servono per il tavolo condiviso: la sincronizzazione online non è ancora attiva.

## Licenza e crediti

Il codice è distribuito con [licenza MIT](LICENSE): puoi usarlo, modificarlo e condividerlo.

Questo lavoro include materiale del System Reference Document 5.1 ("SRD 5.1") di Wizards of the Coast LLC disponibile al sito https://dnd.wizards.com/it/resources/systems-reference-document. L'SRD 5.1 è concesso in licenza sotto l'Attribuzione 4.0 Internazionale di Creative Commons disponibile al sito https://creativecommons.org/licenses/by/4.0/legalcode.it.

Icone da [game-icons.net](https://game-icons.net) (CC BY 3.0). Logo, sfondo e illustrazioni sono generati con l'intelligenza artificiale. I dettagli sono in [CREDITS.md](CREDITS.md).

D20 at Hand è un progetto amatoriale non ufficiale, non affiliato, approvato o sponsorizzato da Wizards of the Coast.

---

Creato da Sebastiano Ticli. Com'era all'inizio: [README della prima versione](docs/README-prima-versione.md).
