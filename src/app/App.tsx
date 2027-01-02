import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Suspense, useState } from "react";
import DiceTray from "../shared/components/DiceTray/DiceTray";
import { isCompendiumPage } from "../shared/components/compendiumPages";
import SideDrawer from "../shared/components/SideDrawer/SideDrawer";
import GlobalSearch from "../shared/components/GlobalSearch/GlobalSearch";
import { CampaignPicker } from "../features/campaign/CampaignPicker";
import { isCampaignPage } from "../features/campaign/campaignPages";
import { SessionBar } from "../features/session/SessionBar";
import { tableLink } from "../features/table/tableLink";
import { WaitingBar } from "../features/table/WaitingBar";
import { ScreenBar } from "../features/players/ScreenBar";
import { BookOpen, House, LibraryBig, ListChecks, Search, Sword, Users, type LucideIcon } from "lucide-react";
import { useApp } from "./providers/useApp";

import "../styles/theme.css";
import "../styles/layout.css";

const NAV_LINKS: { to: string; label: string; Icon: LucideIcon; isActive?: (path: string) => boolean }[] = [
  { to: "/", label: "Home", Icon: House },
  { to: "/campaign", label: "Campagna", Icon: BookOpen, isActive: isCampaignPage },
  { to: "/session", label: "Sessione", Icon: ListChecks },
  { to: "/roster", label: "Personaggi", Icon: Users, isActive: (path) => path === "/tavolo" },
  { to: "/encounter", label: "Incontri", Icon: Sword },
  { to: "/spells", label: "Compendio", Icon: LibraryBig, isActive: isCompendiumPage },
];

export default function App() {
  const { dispatch } = useApp();
  const { pathname } = useLocation();

  // Cambiando campagna la pagina riparte da capo, senza moduli aperti di quella di prima
  const [switches, setSwitches] = useState(0);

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
            {NAV_LINKS.map(({ to, label, Icon, isActive: isSection }) => (
              <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => (isActive || isSection?.(pathname) ? "active" : "")}>
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          <CampaignPicker onSwitch={() => setSwitches(switches + 1)} />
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
        <ScreenBar />
        <WaitingBar />
        </div>

        <main className="main">
          <Suspense fallback={<div className="loadingState">Caricamento pagina...</div>}>
            <Outlet key={switches} />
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
          <nav className="footerLinks" aria-label="Informazioni">
            <Link to="/come-si-gioca">Come si gioca</Link>
            <a href={tableLink()}>Sei un giocatore?</a>
            <Link to="/crediti">Crediti e licenze</Link>
          </nav>
        </footer>

        <DiceTray />
        <SideDrawer />
        <GlobalSearch />
      </div>
    </div>
  );
}

