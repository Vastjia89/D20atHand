import { useEffect, useState } from "react";
import { Maximize } from "lucide-react";
import { openChannel, type ScreenMessage } from "./channel";
import type { PlayerRow, PlayerView } from "./playerView";
import "../../styles/theme.css";
import "../../styles/player.css";

/**
 * Finestra per TV o secondo monitor. Vive fuori dall'app del Master:
 * non legge l'archivio e non può modificarlo, mostra solo ciò che riceve.
 */
export default function PlayerScreen() {
  const [view, setView] = useState<PlayerView>({ mode: "logo" });
  const [isFull, setIsFull] = useState(false);

  useEffect(() => {
    document.title = "D20 at Hand · Giocatori";
    const channel = openChannel();
    channel.onmessage = (e: MessageEvent<ScreenMessage>) => {
      if (e.data.type === "view") setView(e.data.view);
      if (e.data.type === "close") window.close();
    };
    channel.postMessage({ type: "hello" } satisfies ScreenMessage);
    const onFullscreen = () => setIsFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => {
      channel.close();
      document.removeEventListener("fullscreenchange", onFullscreen);
    };
  }, []);

  return (
    <main className="playerScreen">
      {view.mode === "logo" && <img className="playerLogo" src={`${import.meta.env.BASE_URL}logo/d20-at-hand.png`} alt="D20 at Hand" />}
      {view.mode === "image" && <img className="playerImage" src={view.image} alt="Immagine scelta dal Dungeon Master" />}
      {view.mode === "text" && <p className="playerText">{view.text}</p>}
      {view.mode === "fight" && <Fight round={view.round} rows={view.rows} />}
      {!isFull && document.fullscreenEnabled && (
        <button type="button" className="playerFull" onClick={() => document.documentElement.requestFullscreen().catch(() => undefined)}>
          <Maximize size={18} /> Schermo intero
        </button>
      )}
    </main>
  );
}

function Fight({ round, rows }: { round: number; rows: PlayerRow[] }) {
  const active = rows.find((r) => r.isActive);
  return (
    <section className="playerFight">
      <header>
        <span>Round {round}</span>
        <h1>{active ? `Tocca a ${active.name}` : "Tocca al Dungeon Master"}</h1>
      </header>
      <ol>
        {rows.map((row) => (
          <li key={row.id} className={`${row.isActive ? "active" : ""} ${row.isOut ? "out" : ""}`} aria-current={row.isActive || undefined}>
            {row.image ? <img src={row.image} alt="" /> : <span className="playerInitial" aria-hidden="true">{row.name.charAt(0)}</span>}
            <div>
              <strong>{row.name}</strong>
              {(row.status || row.conditions.length > 0) && <small>{[row.status, ...row.conditions].filter(Boolean).join(" · ")}</small>}
              {row.hp && (
                <span className="playerHp">
                  <span className="playerHp__bar"><span style={{ width: `${(row.hp.current / Math.max(1, row.hp.max)) * 100}%` }} /></span>
                  {row.hp.current}/{row.hp.max} PF
                </span>
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
