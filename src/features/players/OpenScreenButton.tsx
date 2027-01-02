import { MonitorPlay } from "lucide-react";
import type { ScreenMode } from "./screen.reducer";
import { usePlayerScreen } from "./usePlayerScreen";

/** Apre lo schermo dei giocatori. Sparisce quando è già acceso: da lì si usa la barra in alto. */
export function OpenScreenButton({ mode, className = "btn iconify" }: { mode: ScreenMode; className?: string }) {
  const { screen, open } = usePlayerScreen();
  if (screen.isOn) return null;
  return (
    <button type="button" className={className} onClick={() => open({ mode })}>
      <MonitorPlay size={16} /> Schermo giocatori
    </button>
  );
}
