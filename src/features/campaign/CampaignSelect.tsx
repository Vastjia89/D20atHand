import { useCampaigns } from "./useCampaigns";

/** La campagna di una voce o di una scaletta. Senza campagne non occupa spazio. */
export function CampaignSelect({ value, onChange }: { value?: string; onChange: (id?: string) => void }) {
  const { campaigns } = useCampaigns();
  if (campaigns.length === 0) return null;
  return (
    <label>Campagna
      <select value={campaigns.some((c) => c.id === value) ? value : ""} onChange={(e) => onChange(e.target.value || undefined)}>
        <option value="">Nessuna</option>
        {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
    </label>
  );
}
