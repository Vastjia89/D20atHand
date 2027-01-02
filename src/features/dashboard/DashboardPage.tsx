import { Database, History, Star } from "lucide-react";
import { isSrdFile } from "../../shared/srd/srd";
import type { SrdEntry } from "../../shared/srd/types";
import { useSrd } from "../../shared/srd/useSrd";
import { useCampaigns } from "../campaign/useCampaigns";
import { useFavorites } from "../favorites/hooks/useFavorites";
import { useUI } from "../ui/hooks/useUI";
import type { DrawerType } from "../ui/types";
import { BackupControls } from "./BackupControls";
import { useDashboard } from "./hooks/useDashboard";
import { PartyWidget } from "./PartyWidget";
import { ResumePanel } from "./ResumePanel";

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
  const { recentItems } = useDashboard();
  const { openDrawer } = useUI();
  const { indices: favoriteIndices } = useFavorites();
  const { active } = useCampaigns();

  return (
    <div className="dashboardLayout">
      <header className="dashboardHeader">
        <h1>{active?.name ?? "Console D20 at Hand"}</h1>
      </header>

      <ResumePanel />

      <div className="dashboardGrid homeGrid">
        <PartyWidget />
        <section className="dashboardWidget">
          <header className="widgetHeader">
            <Star size={20} />
            <h3>Da ritrovare in fretta</h3>
          </header>
          <div className="widgetBody homeFind">
            <h4><Star size={16} aria-hidden="true" /> Preferiti</h4>
            {favoriteIndices.length === 0
              ? <p className="muted">Tocca la stella su un incantesimo, un mostro o un oggetto per averlo qui.</p>
              : <div className="homeChips">{favoriteIndices.map((favorite) => <FavoriteButton key={favorite} favorite={favorite} />)}</div>}
            <h4><History size={16} aria-hidden="true" /> Aperti di recente</h4>
            {recentItems.length === 0
              ? <p className="muted">Quello che consulti compare qui.</p>
              : (
                <div className="homeChips">
                  {recentItems.slice(0, 6).map((item) => (
                    <button
                      key={`${item.type}/${item.category ?? ""}/${item.index}`}
                      className="recentItem"
                      onClick={() => openDrawer(item.type, item.type === "item" ? `${item.category}/${item.index}` : item.index)}
                    >
                      <span className={`typeTag ${item.type}`}>{TYPE_LABELS[item.type]}</span>
                      <span className="itemName">{item.name}</span>
                    </button>
                  ))}
                </div>
              )}
          </div>
        </section>
      </div>

      <section className="homeSave" aria-label="Copia di sicurezza">
        <Database size={20} aria-hidden="true" />
        <p>I dati sono salvati solo in questo browser: scarica ogni tanto una copia.</p>
        <BackupControls />
      </section>
    </div>
  );
}
