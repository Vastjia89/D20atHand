import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { LogOut, Pencil, UserPlus } from "lucide-react";
import { CharacterWizard } from "../roster/creation/CreateCharacterPage";
import { PlayerAppProvider } from "./PlayerAppProvider";
import { PlayerCharacter } from "./PlayerCharacter";
import { PlayerNews } from "./PlayerNews";
import { ProposalEditor } from "./ProposalEditor";
import { PlayerDrawer } from "./SrdInfo";
import { explain, playerService } from "./service";
import { TABLE_PARAM } from "./tableLink";
import "../../styles/theme.css";
import "../../styles/layout.css";
import "../../styles/player.css";

/** L'app del giocatore, sul suo telefono. Vive fuori da quella del DM: non legge il suo archivio. */
export default function PlayerTable() {
  const service = playerService();
  const [view, setView] = useState({ state: service.state, isLive: service.isLive, isOut: service.isOut, seen: service.seen });
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    document.title = "D20 at Hand · Giocatore";
    return service.watch(() => setView({ state: service.state, isLive: service.isLive, isOut: service.isOut, seen: service.seen }));
  }, [service]);

  const { state } = view;
  if (!state) {
    return (
      <Shell>
        {view.isOut && <p role="status">Non sei più a quel tavolo. Chiedi al DM se è un errore.</p>}
        {error && <p className="builderError" role="alert">{error}</p>}
        <JoinForm onJoin={async (code, name) => {
          setError("");
          try {
            await service.join(code, name);
          } catch (e) {
            console.warn(e);
            setError(explain(e));
          }
        }} />
      </Shell>
    );
  }

  const leave = () => {
    if (window.confirm("Uscire dal tavolo? Per tornare servono il codice e il consenso del DM.")) service.leave();
  };

  const bar = (
    <header className="playerBar">
      <span><strong>{state.tableName}</strong><small>{state.seat.player_name}</small></span>
      {state.sheet && !state.isPending && <button type="button" className="btn" aria-label="Proponi una modifica" disabled={!view.isLive} onClick={() => setIsEditing(true)}><Pencil size={16} /> Modifica</button>}
      <button type="button" className="btn" onClick={leave}><LogOut size={16} /> Esci</button>
    </header>
  );
  const lost = !view.isLive && <p className="sheetNotice" role="status">Non sei collegato al DM: vedi l'ultima versione. Riprovo da solo.</p>;

  const pending = state.isPending && (
    <p className="sheetNotice" role="status">
      <span>Proposta inviata: aspetta la risposta del DM.</span>
      <button type="button" className="btn" disabled={!view.isLive} onClick={() => service.withdraw()}>Ritirala</button>
    </p>
  );
  const character = state.sheet?.character;

  if (isEditing && !state.isPending) {
    return (
      <PlayerAppProvider>
        <main className="playerApp">
          {lost}
          {character
            ? <ProposalEditor character={character} isLive={view.isLive} onSend={(base, next, note) => service.propose(base, next, note)} onClose={() => setIsEditing(false)} />
            : <CharacterWizard isPlayer onExit={() => setIsEditing(false)} onDone={(hero) => { service.propose(null, hero, ""); setIsEditing(false); }} />}
        </main>
        <PlayerDrawer />
      </PlayerAppProvider>
    );
  }

  return (
    <main className="playerApp">
      {bar}
      {lost}
      {pending}
      <PlayerNews answer={state.answer} seen={view.seen} character={character} onRead={() => service.markSeen()} />
      {state.sheet ? <PlayerCharacter key={state.sheet.character.id} sheet={state.sheet} /> : !state.isPending && (
        <div className="emptyState" role="status"><h1>Sei al tavolo, {state.seat.player_name}</h1><p>Aspetta che il DM ti assegni il personaggio: la scheda compare qui da sola. Se non ne hai ancora uno puoi crearlo e mandarglielo.</p></div>
      )}
      {!character && !state.isPending && (
        <button type="button" className="primaryButton" disabled={!view.isLive} onClick={() => setIsEditing(true)}><UserPlus size={18} /> Crea il tuo personaggio</button>
      )}
    </main>
  );
}

const Shell = ({ children }: { children: ReactNode }) => (
  <main className="playerApp playerDoor">
    <img src={`${import.meta.env.BASE_URL}logo/d20-at-hand.png`} alt="D20 at Hand" width={120} height={120} />
    {children}
  </main>
);

function JoinForm({ onJoin }: { onJoin: (code: string, name: string) => Promise<void> }) {
  const [code, setCode] = useState(() => new URLSearchParams(window.location.search).get(TABLE_PARAM) ?? "");
  const [name, setName] = useState("");
  const [isBusy, setIsBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setIsBusy(true);
    await onJoin(code, name.trim());
    setIsBusy(false);
  };

  return (
    <form className="sheetBox" onSubmit={submit}>
      <h1>Entra al tavolo</h1>
      <label>Codice del tavolo
        <input value={code} onChange={(e) => setCode(e.target.value)} required maxLength={12} autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="Te lo dà il DM" />
      </label>
      <label>Il tuo nome
        <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={40} autoComplete="off" placeholder="Basta un nome o un soprannome" />
      </label>
      <button type="submit" className="primaryButton" disabled={isBusy || !code.trim() || !name.trim()}>{isBusy ? "Entro..." : "Entra"}</button>
      <p className="muted">Non servono email né password. Il nome lo vede solo il DM.</p>
    </form>
  );
}
