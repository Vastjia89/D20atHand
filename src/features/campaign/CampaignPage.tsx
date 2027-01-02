import { Link } from "react-router-dom";
import { BookOpen, CalendarDays, Coins, History, ListChecks, Map as MapIcon, Waypoints } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { linesOf, peopleOf } from "../bonds/bonds";
import { dueText } from "../calendar/calendar";
import { NotesWidget } from "../dashboard/NotesWidget";
import { PartyWidget } from "../dashboard/PartyWidget";
import { QuestsWidget } from "../dashboard/QuestsWidget";
import { formatCoins, hasCoins } from "../loot/loot";
import { CampaignBar } from "../roster/components/CampaignBar";
import { rememberPlan } from "../session/nextPlan";
import { bookOf } from "./campaign.reducer";
import { CampaignTabs } from "./CampaignTabs";
import { ofActive } from "./party";
import { useCampaigns } from "./useCampaigns";

const count = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);

/** Tutto quello che appartiene a una campagna, in un posto solo. */
export default function CampaignPage() {
  const { active } = useCampaigns();
  return (
    <section className="rosterPage campaignPage">
      <CampaignTabs />
      <header className="pageHeader"><h2 className="pageTitle">{active?.name ?? "Campagne"}</h2></header>
      <CampaignBar />
      {active ? <Overview key={active.id} /> : (
        <>
          <CampaignList />
          <div className="dashboardGrid homeGrid"><QuestsWidget /><NotesWidget /></div>
        </>
      )}
    </section>
  );
}

function CampaignList() {
  const { campaign, roster } = useApp().state;
  const { campaigns, use } = useCampaigns();
  if (campaigns.length === 0) {
    return <div className="emptyState">Una campagna tiene insieme personaggi, sessioni, diario, calendario, bottino e mappe. Crea la prima con il pulsante qui sopra.</div>;
  }
  return (
    <>
      <p className="muted">Scegli la campagna da aprire.</p>
      <div className="campaignTiles">
        {campaigns.map((c) => (
          <button key={c.id} type="button" onClick={() => use(c.id)}>
            <strong>{c.name}</strong>
            <span>Giorno {bookOf(campaign, c.id).calendar?.day ?? 1} · {count(roster.entities.filter((e) => e.type === "pc" && e.campaignId === c.id).length, "personaggio", "personaggi")}</span>
            {c.story && <small>{c.story}</small>}
          </button>
        ))}
      </div>
    </>
  );
}

function Overview() {
  const { state } = useApp();
  const { campaign, session } = state;
  const bonds = linesOf(campaign, peopleOf(state), true).length;
  const { active, describe } = useCampaigns();
  const { calendar, loot } = bookOf(campaign, active?.id);
  const today = calendar?.day ?? 1;
  const entries = ofActive(campaign.entries, campaign);
  const maps = ofActive(campaign.maps ?? [], campaign);
  const plans = ofActive(session.plans, campaign);
  const nextDue = entries.filter((e) => e.kind === "Missione" && e.dueDay && (e.quest ?? "In corso") === "In corso").sort((a, b) => a.dueDay! - b.dueDay!)[0];
  const items = loot?.items.reduce((sum, i) => sum + i.quantity, 0) ?? 0;

  const tiles = [
    { to: "/calendar", Icon: CalendarDays, title: `Giorno ${today}`, text: nextDue ? `${nextDue.name || "Missione"}: ${dueText(nextDue.dueDay!, today)}` : "Nessuna scadenza" },
    { to: "/diary", Icon: BookOpen, title: "Diario", text: count(entries.length, "voce", "voci") },
    { to: "/bonds", Icon: Waypoints, title: "Legami", text: bonds ? count(bonds, "legame", "legami") : "Nessun legame" },
    { to: "/timeline", Icon: History, title: "Cronologia", text: "Chi c'era e quando" },
    { to: "/loot", Icon: Coins, title: "Bottino", text: [items > 0 && count(items, "oggetto", "oggetti"), loot && hasCoins(loot.coins) && formatCoins(loot.coins)].filter(Boolean).join(", ") || "Niente da dividere" },
    { to: "/maps", Icon: MapIcon, title: "Mappe", text: maps.length ? count(maps.length, "mappa", "mappe") : "Nessuna mappa" },
  ];

  return (
    <>
      <label className="campaignStory">Di cosa parla
        <textarea rows={3} value={active?.story ?? ""} maxLength={2000} onChange={(e) => describe({ story: e.target.value })} placeholder="La premessa della storia, il tono, dove si svolge..." />
      </label>
      <label className="campaignStory">Patti del tavolo
        <textarea rows={2} value={active?.pacts ?? ""} maxLength={2000} onChange={(e) => describe({ pacts: e.target.value })} placeholder="Temi da evitare, accordi presi con il gruppo..." />
      </label>
      <div className="campaignTiles">
        {tiles.map(({ to, Icon, title, text }) => (
          <Link key={to} to={to}><strong><Icon size={18} aria-hidden="true" /> {title}</strong><span>{text}</span></Link>
        ))}
      </div>
      <div className="dashboardGrid homeGrid">
        <PartyWidget />
        <QuestsWidget />
        <section className="dashboardWidget">
          <header className="widgetHeader"><ListChecks size={20} /><h3>Sessioni</h3><Link to="/session">Tutte</Link></header>
          <div className="widgetBody">
            {plans.length === 0 ? <p className="muted">Nessuna sessione in questa campagna. Prepara la prima dalla pagina Sessione.</p> : (
              <ul className="homeList">
                {plans.map((p) => {
                  const done = p.scenes.filter((s) => s.done).length;
                  return (
                    <li key={p.id}><Link to="/session" onClick={() => rememberPlan(p.id)}><span className="homeList__main">
                      <strong>{p.name || "Senza nome"}</strong>
                      <small>{[p.date && new Date(`${p.date}T12:00`).toLocaleDateString("it-IT"), p.scenes.length > 0 && (done === p.scenes.length ? "giocata" : `${done} scene giocate su ${p.scenes.length}`)].filter(Boolean).join(" · ") || "ancora vuota"}</small>
                    </span></Link></li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
        <NotesWidget />
      </div>
    </>
  );
}
