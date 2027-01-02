import { SectionTabs } from "../../shared/components/SectionTabs";
import { CAMPAIGN_PAGES } from "./campaignPages";

/** Le parti della campagna, sempre a portata di tocco in ognuna delle sue pagine. */
export const CampaignTabs = () => <SectionTabs label="Parti della campagna" pages={CAMPAIGN_PAGES} />;
