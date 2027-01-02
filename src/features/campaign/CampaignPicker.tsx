import { Link, useLocation, useNavigate } from "react-router-dom";
import { Plus } from "lucide-react";
import { useCampaigns } from "./useCampaigns";

/** La campagna in uso, scelta una volta sola e valida in ogni pagina. */
export function CampaignPicker({ onSwitch }: { onSwitch: () => void }) {
  const { campaigns, active, use } = useCampaigns();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  if (campaigns.length === 0) return <Link className="campaignPicker" to="/campaign"><Plus size={16} aria-hidden="true" /> Crea una campagna</Link>;
  return (
    <select className="campaignPicker" aria-label="Campagna in uso" value={active?.id ?? ""} onChange={(e) => {
      use(e.target.value || undefined);
      onSwitch();
      // Una voce o una mappa aperta può essere di un'altra campagna
      if (search && isCampaignView(pathname)) navigate(pathname, { replace: true });
    }}>
      <option value="">Tutte le campagne</option>
      {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
    </select>
  );
}

const isCampaignView = (path: string) => ["/diary", "/bonds", "/timeline", "/maps"].includes(path);
