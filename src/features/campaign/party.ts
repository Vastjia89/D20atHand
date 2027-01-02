import type { RosterEntity } from "../roster/types";
import type { CampaignState } from "./campaign.reducer";

export const activeCampaign = ({ campaigns, activeId }: CampaignState) => campaigns?.find((c) => c.id === activeId);

/** Voci del diario o scalette della campagna in uso, o tutte se non ne è stata scelta una. */
export function ofActive<T extends { campaignId?: string }>(list: T[], campaign: CampaignState): T[] {
  const active = activeCampaign(campaign);
  return active ? list.filter((x) => x.campaignId === active.id) : list;
}

/** Chi non ha una campagna può stare con tutti. */
export const canMeet = (a: { campaignId?: string }, b: { campaignId?: string }) =>
  !a.campaignId || !b.campaignId || a.campaignId === b.campaignId;

/** I personaggi giocanti della campagna indicata, altrimenti di quella in uso, o tutti se non ne è stata scelta una. */
export function partyOf(entities: RosterEntity[], campaign: CampaignState, campaignId?: string): RosterEntity[] {
  const active = campaign.campaigns?.find((c) => c.id === campaignId) ?? activeCampaign(campaign);
  return entities.filter((e) => e.type === "pc" && (!active || e.campaignId === active.id));
}
