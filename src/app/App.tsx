import { Link, NavLink, Outlet } from "react-router-dom";
import { Suspense } from "react";
import DiceTray from "../shared/components/DiceTray/DiceTray";
import { SrdCredits } from "../shared/components/SrdCredits";
import SideDrawer from "../shared/components/SideDrawer/SideDrawer";
import GlobalSearch from "../shared/components/GlobalSearch/GlobalSearch";
import { SessionBar } from "../features/session/SessionBar";
import { House, ListChecks, Package, Search, Skull, Sparkles, Sword, Users } from "lucide-react";
import { useApp } from "./providers/useApp";

import "../styles/theme.css";
import "../styles/layout.css";

const NAV_LINKS = [
  { to: "/", label: "Home", Icon: House },
  { to: "/session", label: "Sessione", Icon: ListChecks },
  { to: "/encounter", label: "Incontri", Icon: Sword },
  { to: "/roster", label: "Personaggi", Icon: Users },
  { to: "/spells", label: "Incantesimi", Icon: Sparkles },
  { to: "/monsters", label: "Mostri", Icon: Skull },
  { to: "/items", label: "Oggetti", Icon: Package },
];

export default function App() {
  const { dispatch } = useApp();

  const openSearch = () => dispatch({ type: "UI_TOGGLE_SEARCH", payload: true });

  return (
    <div className="appShell">
      <div className="appLayout">
        <div className="topArea">
        <header className="topbar">
          <Link to="/" className="brand" aria-label="D20 at Hand, vai alla home">
            <img
              src={`${import.meta.env.BASE_URL}logo/d20-at-hand.png`}
              alt=""
              className="brandLogo"
            />
          </Link>

          <nav className="nav" aria-label="Menu principale">
            {NAV_LINKS.map(({ to, label, Icon }) => (
              <NavLink key={to} to={to} end={to === "/"}>
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <button
            className="quickSearchTrigger"
            onClick={openSearch}
            title="Ricerca Rapida (Ctrl+K)"
            aria-label="Cerca"
          >
            <Search size={18} aria-hidden="true" />
            <span>Cerca...</span>
          </button>
        </header>
        <SessionBar />
        </div>

        <main className="main">
          <Suspense fallback={<div className="loadingState">Caricamento pagina...</div>}>
            <Outlet />
          </Suspense>
        </main>
        
        <footer className="footer">
          <div className="footerInner">
            <span>
              © {new Date().getFullYear()} <strong>D20 at Hand</strong>
            </span>
            <span className="footerSep">•</span>
            <span>Console per il Dungeon Master</span>
            <span className="footerSep">•</span>
            <span className="footerMuted">Sviluppato da Sebastiano Ticli</span>
          </div>
          <SrdCredits />
        </footer>

        <DiceTray />
        <SideDrawer />
        <GlobalSearch />
      </div>
    </div>
  );
}

