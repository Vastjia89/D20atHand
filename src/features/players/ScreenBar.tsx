import { useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, ImagePlus, MonitorPlay, X } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { illustrationUrl } from "../../shared/illustrations/illustrations";
import { resizeImage } from "../images/resizeImage";
import { openChannel, type ScreenMessage } from "./channel";
import { buildPlayerView, type PlayerView } from "./playerView";
import { rememberScreen, type ScreenMode } from "./screen.reducer";
import { usePlayerScreen } from "./usePlayerScreen";

/** Mappe e documenti si guardano su uno schermo grande: servono più nitidi delle schede. */
const SCREEN_IMAGE_SIDE = 1920;

const MODES: Array<[ScreenMode, string]> = [
  ["logo", "Solo logo"], ["fight", "Turni"], ["image", "Immagine"], ["text", "Testo"],
];

/** Comandi dello schermo dei giocatori, visibili in ogni pagina finché è acceso. */
export function ScreenBar() {
  const { screen } = useApp().state;
  useEffect(() => rememberScreen(screen), [screen]);
  return screen.isOn ? <ActiveScreenBar /> : null;
}

/** Manda la vista all'altra finestra a ogni cambiamento, e quando questa si ricarica. */
function usePublish(view: PlayerView) {
  const channel = useRef<BroadcastChannel | null>(null);
  const latest = useRef(view);

  useEffect(() => {
    const opened = openChannel();
    channel.current = opened;
    opened.onmessage = (e: MessageEvent<ScreenMessage>) => {
      if (e.data.type === "hello") opened.postMessage({ type: "view", view: latest.current } satisfies ScreenMessage);
    };
    return () => {
      // Spento lo schermo, ai giocatori non deve restare davanti l'ultima immagine.
      opened.postMessage({ type: "view", view: { mode: "logo" } } satisfies ScreenMessage);
      opened.close();
      channel.current = null;
    };
  }, []);

  useEffect(() => {
    latest.current = view;
    channel.current?.postMessage({ type: "view", view } satisfies ScreenMessage);
  }, [view]);
}

function ActiveScreenBar() {
  const { images, encounter } = useApp().state;
  const { screen, set, open } = usePlayerScreen();
  const [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  const view = useMemo(
    () => buildPlayerView(screen, encounter, (key) => images[key] ?? illustrationUrl(key)),
    [screen, encounter, images]
  );
  usePublish(view);

  const chooseImage = async (file: File) => {
    setError("");
    try {
      set({ mode: "image", image: await resizeImage(file, SCREEN_IMAGE_SIDE) });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Immagine non leggibile.");
    }
  };

  const close = () => {
    const channel = openChannel();
    channel.postMessage({ type: "close" } satisfies ScreenMessage);
    channel.close();
    set({ isOn: false, mode: "logo", image: null, text: "" });
  };

  return (
    <aside className="screenBar" aria-label="Schermo dei giocatori">
      <div className="screenBar__row">
        <span className="screenBar__title"><MonitorPlay size={18} aria-hidden="true" /> Schermo giocatori</span>
        <div className="screenBar__modes" role="group" aria-label="Cosa vedono i giocatori">
          {MODES.map(([mode, label]) => (
            <button key={mode} type="button" aria-pressed={screen.mode === mode} onClick={() => set({ mode })}>{label}</button>
          ))}
        </div>
        <button type="button" className="sessionBar__button" title="Riapri la finestra" aria-label="Riapri la finestra dei giocatori" onClick={() => open()}><ExternalLink size={18} /></button>
        <button type="button" className="sessionBar__button" title="Spegni lo schermo" aria-label="Spegni lo schermo dei giocatori" onClick={close}><X size={18} /></button>
      </div>

      {screen.mode === "fight" && (
        <div className="screenBar__row">
          <label className="recapToggle">
            <input type="checkbox" checked={screen.showMonsterNames} onChange={(e) => set({ showMonsterNames: e.target.checked })} />
            Mostra i nomi dei mostri
          </label>
          {encounter.entities.length === 0 && <small>Nessun combattimento in corso: i giocatori vedono il logo.</small>}
        </div>
      )}
      {screen.mode === "image" && (
        <div className="screenBar__row">
          {screen.image && <img src={screen.image} alt="Immagine mostrata ai giocatori" height={44} />}
          <button type="button" className="btn iconify" onClick={() => input.current?.click()}><ImagePlus size={16} /> {screen.image ? "Cambia" : "Scegli un'immagine"}</button>
          <small>Oppure apri una scheda e tocca "Mostra ai giocatori".</small>
        </div>
      )}
      {screen.mode === "text" && (
        <div className="screenBar__row">
          <textarea rows={2} value={screen.text} aria-label="Testo per i giocatori" placeholder="Una lettera, un indovinello, un'iscrizione... compare mentre scrivi." onChange={(e) => set({ text: e.target.value })} />
        </div>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // permette di riscegliere lo stesso file
          if (file) chooseImage(file);
        }}
      />
      {error && <p className="builderError" role="alert">{error}</p>}
    </aside>
  );
}
