import type { PlayerView } from "./playerView";

/** Collega le due finestre dello stesso browser: nessun server, niente esce dal dispositivo. */
export type ScreenMessage = { type: "view"; view: PlayerView } | { type: "hello" } | { type: "close" };

export const PLAYER_PARAM = "giocatori";
const WINDOW_NAME = "d20-at-hand-giocatori";

export const openChannel = () => new BroadcastChannel("d20-at-hand:giocatori");

/** Apre la finestra dei giocatori, o riporta avanti quella già aperta. Falso se il browser la blocca. */
export function openPlayerWindow(): boolean {
  const opened = window.open(`${import.meta.env.BASE_URL}?${PLAYER_PARAM}`, WINDOW_NAME, "popup,width=1280,height=720");
  opened?.focus();
  return !!opened;
}
