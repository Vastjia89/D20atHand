import { Link, useLocation } from "react-router-dom";
import { UserPlus } from "lucide-react";
import { useTable } from "./TableContext";

/** Avvisa il DM, in qualsiasi pagina, che un giocatore aspetta il suo consenso. */
export function WaitingBar() {
  const { seats } = useTable();
  const proposing = seats.filter((s) => s.proposal).map((s) => s.player_name);
  const names = proposing.length ? proposing : seats.filter((s) => !s.character_id).map((s) => s.player_name);
  const { pathname } = useLocation();
  if (names.length === 0 || pathname === "/tavolo") return null;
  return (
    <Link className="waitingBar" to="/tavolo" role="status">
      <UserPlus size={18} aria-hidden="true" /> {names.join(", ")} {names.length === 1 ? "aspetta" : "aspettano"} {proposing.length ? "la tua risposta" : "un personaggio"}
    </Link>
  );
}
