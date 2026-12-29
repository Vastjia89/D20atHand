import { useApp } from "../../../app/providers/useApp";
import { X } from "lucide-react";
import { SpellDetailContent } from "../../../features/spells/components/SpellDetailContent";
import { MonsterDetailContent } from "../../../features/monsters/components/MonsterDetailContent";
import { ItemDetailContent } from "../../../features/items/components/ItemDetailContent";
import type { ItemsTab } from "../../../features/items/itemTabs";
import { RosterDetailContent } from "../../../features/roster/components/RosterDetailContent";
import { HomebrewDetailContent } from "../../../features/encounter/components/HomebrewDetailContent";
import { useCallback, useEffect } from "react";

export default function SideDrawer() {
  const { state, dispatch } = useApp();
  const { activeDrawer } = state.ui;

  const close = useCallback(() => dispatch({ type: "UI_CLOSE_DRAWER" }), [dispatch]);

  // Chiudi con ESC
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [close]);

  if (!activeDrawer) return null;

  return (
    <>
      <div className="drawerOverlay" onClick={close} />
      <aside className={`sideDrawer ${activeDrawer ? 'open' : ''}`}>
        <header className="drawerHeader">
          <button className="closeBtn" onClick={close} aria-label="Chiudi">
            <X size={24} />
          </button>
          <span>Dettagli Rapidi</span>
        </header>

        <div className="drawerContent">
          {activeDrawer.type === "spell" && <SpellDetailContent index={activeDrawer.index} />}
          {activeDrawer.type === "monster" && <MonsterDetailContent index={activeDrawer.index} />}
          {activeDrawer.type === "roster" && <RosterDetailContent id={activeDrawer.index} />}
          {activeDrawer.type === "homebrew" && <HomebrewDetailContent id={activeDrawer.index} />}
          {activeDrawer.type === "item" && (
            <ItemDetailContent 
              tab={activeDrawer.index.split('/')[0] as ItemsTab} 
              index={activeDrawer.index.split('/')[1]} 
            />
          )}
        </div>
      </aside>
    </>
  );
}
