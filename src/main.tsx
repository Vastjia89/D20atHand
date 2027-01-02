import { lazy, StrictMode, Suspense } from "react";
import ReactDOM from "react-dom/client";
import { PLAYER_PARAM } from "./features/players/channel";
import { TABLE_PARAM } from "./features/table/tableLink";

const MasterApp = lazy(() => import("./app/MasterApp"));
const PlayerScreen = lazy(() => import("./features/players/PlayerScreen"));
const PlayerTable = lazy(() => import("./features/table/PlayerTable"));

// Lo schermo e il telefono dei giocatori partono senza l'app del Master, quindi senza accesso ai suoi dati
const params = new URLSearchParams(window.location.search);
const Screen = params.has(PLAYER_PARAM) ? PlayerScreen : params.has(TABLE_PARAM) ? PlayerTable : MasterApp;

ReactDOM.createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Suspense fallback={null}><Screen /></Suspense>
  </StrictMode>
);
