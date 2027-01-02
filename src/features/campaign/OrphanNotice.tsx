import { useCampaigns } from "./useCampaigns";

/** Avvisa che esistono cose senza campagna, altrimenti nascoste mentre se ne usa una. */
export function OrphanNotice({ count, one, many, onAdopt }: { count: number; one: string; many: string; onAdopt: (campaignId: string) => void }) {
  const { active } = useCampaigns();
  if (!active || count === 0) return null;
  return (
    <div className="campaignNotice">
      <p>{count === 1 ? `C'è 1 ${one}` : `Ci sono ${count} ${many}`} senza campagna. {count === 1 ? "Per vederla" : "Per vederle"} scegli "Tutte".</p>
      <button type="button" className="btn" onClick={() => onAdopt(active.id)}>{count === 1 ? "Mettila" : "Mettile tutte"} in {active.name}</button>
    </div>
  );
}
