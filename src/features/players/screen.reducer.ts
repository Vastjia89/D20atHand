/** Cosa vedono i giocatori sul secondo schermo. Lo sceglie sempre il Master. */
export type ScreenMode = "logo" | "fight" | "image" | "text";

export type ScreenState = {
  isOn: boolean;
  mode: ScreenMode;
  /** Data URL o indirizzo di un'illustrazione. */
  image: string | null;
  /** Mappa da cui viene l'immagine, per aggiornarla quando si scopre una zona. */
  mapId?: string;
  text: string;
  showMonsterNames: boolean;
};

export type ScreenAction = { type: "SCREEN_SET"; payload: Partial<ScreenState> };

/** All'inizio nulla di segreto è visibile: solo il logo, e i nomi dei mostri restano coperti. */
export const initialScreenState: ScreenState = {
  isOn: false, mode: "logo", image: null, text: "", showMonsterNames: false,
};

export function screenReducer(state: ScreenState = initialScreenState, action: ScreenAction): ScreenState {
  if (action.type !== "SCREEN_SET") return state;
  // Un'altra immagine prende il posto della mappa
  return { ...state, ...("image" in action.payload && { mapId: undefined }), ...action.payload };
}

const STORAGE_KEY = "d20-at-hand:player-screen";

/** Ricaricando la pagina del Master lo schermo resta acceso. L'immagine è troppo pesante: si torna al logo. */
export function restoreScreen(): ScreenState {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? "null") as Partial<ScreenState> | null;
    return { ...initialScreenState, ...saved };
  } catch {
    return initialScreenState;
  }
}

export function rememberScreen({ isOn, mode, text, showMonsterNames }: ScreenState) {
  try {
    if (isOn) sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ isOn, mode, text, showMonsterNames }));
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // senza memoria del browser la scelta vale fino al prossimo caricamento
  }
}
