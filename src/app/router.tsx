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
      { path: "session", element: <SessionPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
],
{
    // In locale: "/" | Su GitHub Pages: "/D20atHand"
    basename: import.meta.env.PROD ? "/D20atHand" : "/",
  }
);