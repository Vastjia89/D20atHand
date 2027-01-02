import { useApp } from "../../app/providers/useApp";
import { bookOf, type CampaignBook } from "./campaign.reducer";
import { activeCampaign } from "./party";

/** Bottino, calendario e note della campagna in uso. Senza campagna c'è un registro a parte. */
export function useBook() {
  const { state, dispatch } = useApp();
  const id = activeCampaign(state.campaign)?.id;
  return {
    book: bookOf(state.campaign, id),
    save: (patch: Partial<CampaignBook>) => dispatch({ type: "CAMPAIGN_BOOK", payload: { id, patch } }),
  };
}
