import { useApp } from "../../app/providers/useApp";
import { openPlayerWindow } from "./channel";
import type { ScreenState } from "./screen.reducer";

export function usePlayerScreen() {
  const { state, dispatch } = useApp();
  const set = (payload: Partial<ScreenState>) => dispatch({ type: "SCREEN_SET", payload });
  const open = (changes: Partial<ScreenState> = {}) => {
    if (openPlayerWindow()) set({ ...changes, isOn: true });
    else window.alert("Il browser ha bloccato la finestra. Consenti le finestre a comparsa per questo sito e riprova.");
  };
  return { screen: state.screen, set, open };
}
