import { useState } from "react";
import { Coins as CoinsIcon, Trash2, Undo2 } from "lucide-react";
import { useApp } from "../../app/providers/useApp";
import { CampaignTabs } from "../campaign/CampaignTabs";
import { partyOf } from "../campaign/party";
import { useBook } from "../campaign/useBook";
import { ItemSearch } from "../roster/components/ItemSearch";
import { useRoster } from "../roster/hooks/useRoster";
import { COINS, type RosterEntity } from "../roster/types";
import { useUI } from "../ui/hooks/useUI";
import { emptyLoot, formatCoins, giveCoins, giveItem, hasCoins, splitCoins, stackItem, type Loot } from "./loot";

/** Bottino del gruppo: quello che resta qui non è ancora di nessuno. */
export default function LootPage() {
  const { state } = useApp();
  const { book, save } = useBook();
  const { updateEntity } = useRoster();
  const { openDrawer } = useUI();
  const [excluded, setExcluded] = useState<string[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [done, setDone] = useState<{ text: string; loot: Loot; people: RosterEntity[] } | null>(null);

  const loot = book.loot ?? emptyLoot;
  const heroes = partyOf(state.roster.entities, state.campaign);
  const sharing = heroes.filter((e) => !excluded.includes(e.id));
  const { each, left } = splitCoins(loot.coins, sharing.length);
  const edit = (next: Loot) => { save({ loot: next }); setDone(null); };

  const give = (next: Loot, people: RosterEntity[], text: string) => {
    setDone({ text, loot, people: heroes.filter((h) => people.some((p) => p.id === h.id)) });
    save({ loot: next });
    people.forEach(updateEntity);
  };

  const undo = () => {
    if (!done) return;
    save({ loot: done.loot });
    // Si annulla solo il bottino: ferite o altro cambiati nel frattempo restano
    for (const before of done.people) {
      const now = heroes.find((h) => h.id === before.id);
      if (now) updateEntity({ ...now, sheet: { ...now.sheet, coins: before.sheet?.coins, items: before.sheet?.items } });
    }
    setDone(null);
  };

  return (
    <section className="rosterPage lootPage">
      <CampaignTabs />
      <header className="pageHeader">
        <h2 className="pageTitle">Bottino</h2>
        <p className="muted">Segna qui quello che il gruppo trova, poi dallo a chi lo prende.</p>
      </header>

      {done && (
        <p className="sheetNotice" role="status"><span>{done.text}</span>
          <button type="button" className="btn" onClick={undo}><Undo2 size={16} /> Annulla</button>
        </p>
      )}

      <div className="sheetColumns">
        <section className="sheetBox">
          <h3>Monete</h3>
          <div className="coinRow">
            {COINS.map(([key, label]) => (
              <label key={key}>{label} ({key})
                <input type="number" min={0} inputMode="numeric" value={loot.coins[key] ?? 0}
                  onChange={(e) => edit({ ...loot, coins: { ...loot.coins, [key]: Math.max(0, Math.trunc(Number(e.target.value)) || 0) } })} />
              </label>
            ))}
          </div>
          {heroes.length > 0 ? (
            <>
              <div className="checkRow">
                <strong>Dividi tra</strong>
                {heroes.map((h) => (
                  <label key={h.id} className="checkLabel">
                    <input type="checkbox" checked={!excluded.includes(h.id)} onChange={(e) => setExcluded(e.target.checked ? excluded.filter((id) => id !== h.id) : [...excluded, h.id])} /> {h.name}
                  </label>
                ))}
              </div>
              <button type="button" className="primaryButton" disabled={!hasCoins(each)}
                onClick={() => give({ ...loot, coins: left }, sharing.map((h) => giveCoins(h, each)), `${formatCoins(each)} a testa`)}>
                <CoinsIcon size={18} /> {hasCoins(each) ? `Dai ${formatCoins(each)} a testa` : "Dividi le monete"}
              </button>
              {hasCoins(each) && hasCoins(left) && <p className="muted">Restano nel bottino: {formatCoins(left)}.</p>}
            </>
          ) : <p className="muted">Per dividere il bottino serve almeno un personaggio giocante in questa campagna.</p>}
        </section>

        <section className="sheetBox">
          <h3>Aggiungi un oggetto</h3>
          <ItemSearch onAdd={(name, srd) => edit({ ...loot, items: stackItem(loot.items, { name, quantity: 1, srd }, crypto.randomUUID()) })} />
        </section>

        <section className="sheetBox wide">
          <h3>Oggetti da assegnare</h3>
          {loot.items.length === 0 && <p className="muted">Nessun oggetto in attesa.</p>}
          <ul className="gearList">
            {loot.items.map((item) => {
              const count = Math.min(item.quantity, counts[item.id] ?? item.quantity);
              return (
                <li key={item.id}>
                  {item.srd
                    ? <button type="button" className="linkName" onClick={() => openDrawer("item", `${item.srd!.file}/${item.srd!.id}`)}>{item.name}</button>
                    : <span className="linkName">{item.name}</span>}
                  <label className="quantity"><span className="srOnly">Quantità di {item.name}</span>
                    <input type="number" min={1} max={9999} value={item.quantity} onChange={(e) => edit({ ...loot, items: loot.items.map((i) => (i.id === item.id ? { ...i, quantity: Math.max(1, Math.min(9999, Math.trunc(Number(e.target.value)) || 1)) } : i)) })} />
                  </label>
                  {heroes.length > 0 && (
                    <span className="giveRow">
                      {item.quantity > 1 && (
                        <label>Danne <input type="number" min={1} max={item.quantity} value={count} onChange={(e) => setCounts({ ...counts, [item.id]: Math.max(1, Math.trunc(Number(e.target.value)) || 1) })} /></label>
                      )}
                      <select value="" aria-label={`Dai ${item.name} a`} onChange={(e) => {
                        const hero = heroes.find((h) => h.id === e.target.value);
                        if (!hero) return;
                        const result = giveItem(loot, hero, item.id, count, crypto.randomUUID());
                        give(result.loot, [result.person], `${item.name}${count > 1 ? ` ×${count}` : ""} a ${hero.name}`);
                      }}>
                        <option value="" disabled>Dai a...</option>
                        {heroes.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
                      </select>
                    </span>
                  )}
                  <button type="button" className="btn small" aria-label={`Togli ${item.name}`} onClick={() => edit({ ...loot, items: loot.items.filter((i) => i.id !== item.id) })}><Trash2 size={14} /></button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </section>
  );
}
