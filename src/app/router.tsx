import { lazy } from "react";
import { createBrowserRouter } from "react-router-dom";
import App from "./App";
import { ErrorPage, NotFoundPage } from "../features/errors/ErrorPage";
const DashboardPage = lazy(() => import("../features/dashboard/DashboardPage"));
const EncounterPage = lazy(() => import("../features/encounter/EncounterPage"));


// Lazy loading = performance: il codice delle pagine viene caricato solo quando serve
const SpellsPage = lazy(() => import("../features/spells/SpellsPage"));
const SpellDetailPage = lazy(() => import("../features/spells/SpellDetailPage"));
const MonstersPage = lazy(() => import("../features/monsters/MonstersPage"));
const MonsterDetailPage = lazy(() => import("../features/monsters/MonsterDetailPage"));
const ItemsPage = lazy(() => import("../features/items/ItemsPage"));
const ItemDetailPage = lazy(() => import("../features/items/ItemDetailPage"));
const SessionPage = lazy(() => import("../features/session/SessionPage"));
const DiaryPage = lazy(() => import("../features/campaign/DiaryPage"));
const CharacterPage = lazy(() => import("../features/roster/CharacterPage"));
const CreateCharacterPage = lazy(() => import("../features/roster/creation/CreateCharacterPage"));
const BondsPage = lazy(() => import("../features/bonds/BondsPage"));
const TimelinePage = lazy(() => import("../features/timeline/TimelinePage"));
const TablePage = lazy(() => import("../features/table/TablePage"));
const CreditsPage = lazy(() => import("./CreditsPage"));
const HowToPlayPage = lazy(() => import("./HowToPlayPage"));
const CampaignPage = lazy(() => import("../features/campaign/CampaignPage"));
const LootPage = lazy(() => import("../features/loot/LootPage"));
const CalendarPage = lazy(() => import("../features/calendar/CalendarPage"));
const MapsPage = lazy(() => import("../features/maps/MapsPage"));
const PrintPage = lazy(() => import("../features/roster/PrintPage"));
const RosterPage = lazy(() => import("../features/roster/RosterPage"));

export const router = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    errorElement: <ErrorPage />,
    children: [
      { path: "", element: <DashboardPage /> }, // Cockpit = home

      { path: "spells", element: <SpellsPage /> },
      { path: "spells/:index", element: <SpellDetailPage /> },
      { path: "monsters", element: <MonstersPage /> },
      { path: "monsters/:index", element: <MonsterDetailPage /> },
      { path: "encounter", element: <EncounterPage /> },
      { path: "items", element: <ItemsPage /> },
      { path: "items/:tab/:index", element: <ItemDetailPage /> },
      { path: "roster", element: <RosterPage /> },
      { path: "roster/crea", element: <CreateCharacterPage /> },
      { path: "roster/:id", element: <CharacterPage /> },
      { path: "session", element: <SessionPage /> },
      { path: "tavolo", element: <TablePage /> },
      { path: "crediti", element: <CreditsPage /> },
      { path: "come-si-gioca", element: <HowToPlayPage /> },
      { path: "bonds", element: <BondsPage /> },
      { path: "timeline", element: <TimelinePage /> },
      { path: "campaign", element: <CampaignPage /> },
      { path: "diary", element: <DiaryPage /> },
      { path: "roster/:id/stampa", element: <PrintPage /> },
      { path: "maps", element: <MapsPage /> },
      { path: "loot", element: <LootPage /> },
      { path: "calendar", element: <CalendarPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
],
{
    // In locale: "/" | Su GitHub Pages: "/D20atHand"
    basename: import.meta.env.PROD ? "/D20atHand" : "/",
  }
);