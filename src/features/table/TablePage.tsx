import { useState } from "react";
import { Check, Copy, Pause, Smartphone, Trash2, Users } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { activeCampaign, partyOf } from "../campaign/party";
import { formatCode } from "./playerSheet";
import { ProposalCard } from "./ProposalCard";
import { QrCode } from "./QrCode";
import { useTable } from "./TableContext";
import { tableLink } from "./tableLink";

/** Il DM apre il tavolo, dà il codice ai giocatori e decide chi vede quale scheda. */
export default function TablePage() {
  return (
    <section className="rosterPage tablePage">
      <header className="pageHeader">
        <h2 className="pageTitle">Tavolo condiviso</h2>
        <p className="muted">Ogni giocatore vede la propria scheda sul telefono, aggiornata mentre giocate. Le modifiche che propone valgono solo se le approvi.</p>
      </header>
      <TableControls />
    </section>
  );
}

function TableControls() {
  const { roster, campaign } = useApp().state;
  const { table, seats, error, open, pause, remove, assign, removeSeat, answer } = useTable();
  const [isCopied, setIsCopied] = useState(false);
  const alert = error && <p className="builderError" role="alert">{error}</p>;

  if (!table) {
    return (
      <>
        {alert}
        <section className="sheetBox">
          <h3>Che cosa vedono i giocatori</h3>
          <ul className="plainList">
            <li><strong>Sì:</strong> la scheda del personaggio che assegni tu, con incantesimi, equipaggiamento e privilegi.</li>
            <li><strong>No:</strong> Sessione, Diario, PNG, mostri, mappe, segreti e le tue note sul personaggio. Restano su questo dispositivo.</li>
            <li><strong>Senza account:</strong> i telefoni si collegano direttamente a questo browser. Un servizio gratuito esterno (PeerJS) li aiuta solo a trovarsi.</li>
          </ul>
          <button type="button" className="primaryButton" onClick={open}><Smartphone size={18} /> Apri il tavolo</button>
          <p className="muted">{activeCampaign(campaign) ? `È il tavolo della campagna ${activeCampaign(campaign)!.name}.` : "Nessuna campagna in uso: potrai assegnare tutti i personaggi."} Ogni campagna ha il suo codice, che resta lo stesso la volta dopo.</p>
        </section>
      </>
    );
  }

  const link = tableLink(table.code);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      window.prompt("Copia questo indirizzo:", link);
    }
  };
  const isOwn = campaign.campaigns?.some((c) => c.id === table.campaign);
  const heroes = isOwn ? partyOf(roster.entities, campaign, table.campaign) : roster.entities.filter((e) => e.type === "pc");

  const code = (
    <section className="sheetBox tableCode">
      <h3>{table.name}</h3>
      <QrCode text={link} label={`QR per entrare al tavolo ${formatCode(table.code)}`} />
      <p>Inquadralo con la fotocamera, oppure usa il codice</p>
      <strong>{formatCode(table.code)}</strong>
      <button type="button" className="primaryButton" onClick={copy}>{isCopied ? <><Check size={18} /> Copiato</> : <><Copy size={18} /> Copia il link per i giocatori</>}</button>
      {/\/\/(localhost|127\.)/.test(link) && <p className="warnText">Hai aperto l'app da questo computer: il QR sui telefoni non funziona. Usa l'app dal sito pubblicato.</p>}
      <p className="muted">Chi entra scrive il suo nome e aspetta che tu gli assegni il personaggio.</p>
    </section>
  );
  const players = (
    <section className="sheetBox">
      <h3><Users size={18} aria-hidden="true" /> Giocatori <small>{seats.length}</small></h3>
      {seats.length === 0 && <p className="muted">Ancora nessuno. Chi entra compare qui da solo.</p>}
      {heroes.length === 0 && seats.length > 0 && <p className="warnText">Non ci sono personaggi giocanti da assegnare. Creane uno in Personaggi.</p>}
      <ul className="seatList">
        {seats.map((seat) => (
          <li key={seat.id} className={seat.character_id && !seat.proposal ? "" : "waiting"}>
            <span><strong>{seat.player_name}</strong><small>{seat.proposal ? "aspetta la tua risposta" : seat.character_id ? "vede la sua scheda" : "aspetta un personaggio"}</small></span>
            <select value={seat.character_id ?? ""} aria-label={`Personaggio di ${seat.player_name}`} onChange={(e) => assign(seat.id, e.target.value || null)}>
              <option value="">Nessun personaggio</option>
              {seat.character_id && !heroes.some((h) => h.id === seat.character_id) && <option value={seat.character_id}>{roster.entities.find((e) => e.id === seat.character_id)?.name ?? "Personaggio eliminato"}</option>}
              {heroes.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
            <button type="button" className="btn" aria-label={`Togli ${seat.player_name} dal tavolo`} onClick={() => window.confirm(`Togliere ${seat.player_name} dal tavolo? Non vedrà più la scheda.`) && removeSeat(seat.id)}><Trash2 size={16} /></button>
            {seat.proposal && <ProposalCard key={seat.proposal.id} player={seat.player_name} proposal={seat.proposal} hero={roster.entities.find((e) => e.id === seat.character_id)} onAnswer={(a) => answer(seat, a)} />}
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <>
      {alert}
      {/* Con qualcuno al tavolo le richieste vengono prima del codice */}
      {seats.length > 0 ? <>{players}{code}</> : <>{code}{players}</>}

      <section className="sheetBox">
        <h3>A fine serata</h3>
        <p className="muted">I telefoni sono collegati a questa pagina: tienila aperta mentre giocate. Se la chiudi, i giocatori vedono l'ultima versione della scheda.</p>
        <div className="formActions">
          <button type="button" className="btn" onClick={pause}><Pause size={16} /> Metti in pausa</button>
          <button type="button" className="btn" onClick={() => window.confirm("Eliminare il tavolo? I giocatori escono e il codice smette di funzionare. I tuoi personaggi restano qui.") && remove()}><Trash2 size={16} /> Elimina il tavolo</button>
        </div>
      </section>
    </>
  );
}
