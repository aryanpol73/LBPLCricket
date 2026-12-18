import { supabase as database } from "@/integrations/supabase/client";
import { createScoreFeed, type FeedClient } from "@/season4/data/scoreFeed";

/** The app's one shared feed of Season 4 match changes (see scoreFeed.ts). */
export const scoreFeed = createScoreFeed(database as unknown as FeedClient);
