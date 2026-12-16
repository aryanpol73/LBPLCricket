/**
 * Season 4 sponsors. Empty until they are announced: the Sponsors page and the home page
 * then show "Season 4 sponsors will be announced soon" instead of last season's list.
 * Add entries here in the same shape as before, e.g.
 * { name: "Name", firmName: "Firm", city: "Malkapur", tier: "Gold", amount: "₹41,000" }
 */
export interface SeasonSponsor {
  name: string;
  firmName?: string;
  city: string;
  tier: "Titanium" | "Platinum" | "Gold" | "Silver Plus" | "Silver" | "Advertiser";
  amount: string;
}

export const SEASON4_SPONSORS: SeasonSponsor[] = [];
