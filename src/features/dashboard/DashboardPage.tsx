import { Link } from "react-router-dom";
import { 
  Plus, Search, Users, Sparkles, Skull, 
  History, StickyNote, Database, Cloud, 
  CloudOff, Dice6, Globe, Sword, Star, ListChecks
} from "lucide-react";
import { isBackendActive } from "../../shared/lib/supabase";
import { BackupControls } from "./BackupControls";
import { useDashboard } from "./hooks/useDashboard";
import { useUI } from "../ui/hooks/useUI";
import type { DrawerType } from "../ui/types";
import { isSrdFile } from "../../shared/srd/srd";
import type { SrdEntry } from "../../shared/srd/types";
import { useSrd } from "../../shared/srd/useSrd";
import { useFavorites } from "../favorites/hooks/useFavorites";

// I preferiti sono salvati come "spells/<index>", "items/<tab>/<index>"...
const TYPE_LABELS: Record<DrawerType, string> = {
  spell: "Incantesimo",
  monster: "Mostro",
  item: "Oggetto",
  roster: "Personaggio",
  homebrew: "Mostro tuo",
};

const FAVORITE_DRAWERS: Record<string, DrawerType> = {
  spells: "spell",
  monsters: "monster",
  items: "item",
};

/** `favorite` è "spells/scudo", "monsters/goblin" oppure "items/equipment/scudo". */
function FavoriteButton({ favorite }: { favorite: string }) {
  const { openDrawer } = useUI();
  const [group, ...rest] = favorite.split("/");
  const id = rest[rest.length - 1] ?? "";
  const file = group === "items" ? rest[0] : group;
  const { data } = useSrd(isSrdFile(file) ? file : "spells");
  const drawerType = FAVORITE_DRAWERS[group];
  if (!drawerType) return null;

  const name = (data as SrdEntry[] | null)?.find((e) => e.id === id)?.name ?? id.replace(/-/g, " ");
  return (
    <button className="recentItem" onClick={() => openDrawer(drawerType, rest.join("/"))}>
      <span className={`typeTag ${drawerType}`}>{TYPE_LABELS[drawerType]}</span>
      <span className="itemName">{name}</span>
    </button>
  );
}

export default function DashboardPage() {
  const { sessionNotes, recentItems, updateNotes } = useDashboard();
  const { openDrawer } = useUI();
  const { indices: favoriteIndices } = useFavorites();

  return (
    <div className="dashboardLayout">
      <header className="dashboardHeader">
        <h1>Console D20 at Hand</h1>
        <p>Benvenuto, Dungeon Master. Gestisci la tua sessione con precisione.</p>
      </header>

      <div className="dashboardGrid">
        {/* Quick Actions */}
        <section className="dashboardWidget actionsWidget">
          <header className="widgetHeader">
            <Plus size={20} />
            <h3>Azioni Rapide</h3>
          </header>
          <div className="widgetBody">
            <Link to="/encounter" className="quickAction primary">
              Inizia Incontro <Sword size={18} />
            </Link>
            <div className="quickActionsGrid">
              <Link to="/session" className="quickAction">
                <ListChecks size={16} /> Prepara la Sessione
              </Link>
              <Link to="/spells" className="quickAction">
                <Search size={16} /> Cerca Incantesimo
              </Link>
              <Link to="/monsters" className="quickAction">
                <Skull size={16} /> Cerca Mostro
              </Link>
              <Link to="/roster" className="quickAction">
                <Users size={16} /> Personaggi
              </Link>
            </div>
          </div>
        </section>

        {/* Session Notes */}
        <section className="dashboardWidget notesWidget">
          <header className="widgetHeader">
            <StickyNote size={20} />
            <h3>Note di Sessione</h3>
          </header>
          <div className="widgetBody">
            <textarea
              className="sessionNotesArea"
              placeholder="Scrivi qui gli appunti della sessione, plot twist, o nomi di PNG improvvisati..."
              value={sessionNotes}
              onChange={(e) => updateNotes(e.target.value)}
            />
          </div>
        </section>

        {/* Status Backend */}
        <section className="dashboardWidget backendWidget">
          <header className="widgetHeader">
            <Database size={20} />
            <h3>Salvataggio</h3>
          </header>
          <div className="widgetBody">
            <div className={`statusIndicator ${isBackendActive() ? 'active' : 'inactive'}`}>
              {isBackendActive() ? <Cloud size={32} /> : <CloudOff size={32} />}
              <div className="statusInfo">
                <strong>{isBackendActive() ? "Sincronizzazione Cloud Attiva" : "Modalità Locale"}</strong>
                <p>{isBackendActive() ? "I tuoi dati sono al sicuro su Supabase." : "Dati salvati solo nel browser."}</p>
              </div>
            </div>
            <BackupControls />
          </div>
        </section>

        {/* Recents */}
        <section className="dashboardWidget recentsWidget">
          <header className="widgetHeader">
            <History size={20} />
            <h3>Ricerche Recenti</h3>
          </header>
          <div className="widgetBody">
            <div className="recentsList">
              {recentItems.length === 0 ? (
                <p className="emptyMuted">Nessuna ricerca recente.</p>
              ) : (
                recentItems.slice(0, 5).map((item, idx) => (
                  <button 
                    key={idx} 
                    className="recentItem"
                    onClick={() => {
                        const index = item.type === 'item' ? `${item.category}/${item.index}` : item.index;
                        openDrawer(item.type, index);
                    }}
                  >
                    <span className={`typeTag ${item.type}`}>{TYPE_LABELS[item.type]}</span>
                    <span className="itemName">{item.name}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </section>

        {/* Favorites */}
        <section className="dashboardWidget favoritesWidget">
          <header className="widgetHeader">
            <Star size={20} className="gold" />
            <h3>Preferiti</h3>
          </header>
          <div className="widgetBody">
            <div className="favoritesList">
              {favoriteIndices.length === 0 ? (
                <p className="emptyMuted">Nessun preferito salvato.</p>
              ) : (
                favoriteIndices.slice(0, 6).map((favorite) => <FavoriteButton key={favorite} favorite={favorite} />)
              )}
            </div>
          </div>
        </section>

        {/* Utilities */}
        <section className="dashboardWidget utilsWidget">
          <header className="widgetHeader">
            <Sparkles size={20} />
            <h3>Strumenti</h3>
          </header>
          <div className="widgetBody">
            <div className="utilsGrid">
               <div className="utilItem">
                  <span className="utilLabel">Dadi</span>
                  <div className="utilBadge"><Dice6 size={14} /> In basso a destra</div>
               </div>
               <div className="utilItem">
                  <span className="utilLabel">Lingua</span>
                  <div className="utilBadge"><Globe size={14} /> Italiano</div>
               </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}


