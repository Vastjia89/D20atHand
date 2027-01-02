import { useApp } from "../../app/providers/useApp";
import type { Campaign } from "./campaign.reducer";
import { activeCampaign } from "./party";

export function useCampaigns() {
  const { state, dispatch } = useApp();
  const active = activeCampaign(state.campaign);
  return {
    campaigns: state.campaign.campaigns ?? [],
    active,
    describe: (changes: Pick<Campaign, "story" | "pacts">) => active && dispatch({ type: "CAMPAIGNS_SAVE", payload: { id: active.id, ...changes } }),
    use: (id?: string) => dispatch({ type: "CAMPAIGNS_USE", payload: { id } }),
    remove: (id: string) => dispatch({ type: "CAMPAIGNS_REMOVE", payload: { id } }),
    rename: (id: string, name: string) => dispatch({ type: "CAMPAIGNS_SAVE", payload: { id, name } }),
    create: (name: string) => {
      const id = crypto.randomUUID();
      dispatch({ type: "CAMPAIGNS_SAVE", payload: { id, name } });
      return id;
    },
  };
}
