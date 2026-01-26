import { Link, Outlet } from "react-router-dom";
import { Suspense } from "react";
import DiceTray from "../shared/components/DiceTray/DiceTray";

import "../styles/theme.css";
import "../styles/layout.css";

export default function App() {
  return (
    <div className="appShell">
      <div className="appLayout">
        <div className="topbarCenter">
            {/* LOGO centrato (2ª immagine) */}
            <img
              src="/public/logo/d20-at-hand.png"
              alt="D20 at Hand"
              className="brandLogo"
            />
          </div>
        <header className="topbar">
          
          <div className="topbarLeft">
            <nav className="nav">
              <Link to="/encounter">Encounter</Link>
              <Link to="/items">Items</Link>
              <Link to="/spells">Spells</Link>
              <Link to="/monsters">Monsters</Link>
              <Link to="/roster">Create Character</Link>
              
            </nav>
          </div>
        </header>

        <main className="main">
          <Suspense fallback={<div>Loading page...</div>}>
            <Outlet />
          </Suspense>
        </main>

        <DiceTray />
      </div>
    </div>
  );
}
