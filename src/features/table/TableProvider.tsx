import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useApp } from "../../app/providers/useApp";
import { activeCampaign } from "../campaign/party";
import { useRoster } from "../roster/hooks/useRoster";
import { buildPlayerSheet } from "./playerSheet";
import { applyProposal, newCharacter, type Answer } from "./proposal";
import { dmService, type GameTable, type Seat } from "./service";
import { TableContext } from "./TableContext";

const OPEN_KEY = "d20-at-hand:table-open";
type Remembered = { campaign: string; name: string };

function remembered(): Remembered | null {
  try {
    return JSON.parse(localStorage.getItem(OPEN_KEY) ?? "null");
  } catch {
    return null;
  }
}

/** Tavolo condiviso dal lato del DM: resta aperto in ogni pagina e anche cambiando campagna. */
export function TableProvider({ children }: { children: ReactNode }) {
  const { state } = useApp();
  const { addEntity, updateEntity } = useRoster();
  const campaign = activeCampaign(state.campaign);
  const [table, setTable] = useState<GameTable | null>(null);
  const [seats, setSeats] = useState<Seat[]>([]);
  const [error, setError] = useState("");

  const start = ({ campaign: id, name }: Remembered) => {
    setTable(dmService.open(id, name));
    setSeats(dmService.seats());
    setError("");
  };

  // Ritrova il tavolo dopo un ricaricamento
  useEffect(() => {
    const before = remembered();
    if (!before) return;
    const timer = setTimeout(() => start(before), 0);
    return () => clearTimeout(timer);
  }, []);

  const tableId = table?.id;
  useEffect(() => (tableId ? dmService.watch(() => { setSeats(dmService.seats()); setError(dmService.error()); }) : undefined), [tableId]);

  // Le schede da mandare: solo quelle assegnate a qualcuno
  const { entities } = state.roster;
  const fighters = state.encounter.entities;
  const outgoing = useMemo(() => [...new Set(seats.flatMap((s) => s.character_id ?? []))].flatMap((id) => {
    const hero = entities.find((e) => e.id === id && e.type === "pc");
    const fighter = fighters.find((f) => f.source && "rosterId" in f.source && f.source.rosterId === id);
    return hero ? [{ id, data: buildPlayerSheet(hero, fighter) }] : [];
  }), [seats, entities, fighters]);

  const sent = useRef(new Map<string, string>());
  useEffect(() => { sent.current.clear(); }, [tableId]);
  useEffect(() => {
    if (!tableId) return;
    const timer = setTimeout(() => {
      for (const { id, data } of outgoing) {
        const text = JSON.stringify(data);
        if (sent.current.get(id) === text) continue;
        dmService.publish(id, data);
        sent.current.set(id, text);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [tableId, outgoing]);

  const forget = () => {
    localStorage.removeItem(OPEN_KEY);
    setTable(null);
    setSeats([]);
    setError("");
  };

  const value = {
    table, seats, error,
    open: () => {
      const next = { campaign: campaign?.id ?? "", name: campaign?.name ?? "Il nostro tavolo" };
      localStorage.setItem(OPEN_KEY, JSON.stringify(next));
      start(next);
    },
    pause: () => { dmService.pause(); forget(); },
    remove: () => { dmService.remove(); forget(); },
    assign: dmService.assign,
    removeSeat: dmService.removeSeat,
    answer: (seat: Seat, answer: Answer) => {
      const { proposal } = seat;
      if (!proposal) return;
      const hero = entities.find((e) => e.id === seat.character_id);
      let created: string | undefined;
      if (answer.isAccepted && !proposal.base) {
        const isOwn = state.campaign.campaigns?.some((c) => c.id === table?.campaign);
        const made = newCharacter(proposal.next, seat.player_name, isOwn ? table?.campaign : undefined);
        created = made.id;
        addEntity(made);
        dmService.publish(made.id, buildPlayerSheet(made));
      } else if (answer.isAccepted && hero) {
        const next = applyProposal(hero, proposal);
        updateEntity(next);
        // La scheda nuova parte prima della risposta: il telefono le riceve insieme
        dmService.publish(next.id, buildPlayerSheet(next, fighters.find((f) => f.source && "rosterId" in f.source && f.source.rosterId === next.id)));
      }
      dmService.answer(seat.id, answer, created);
    },
  };

  return <TableContext.Provider value={value}>{children}</TableContext.Provider>;
}
