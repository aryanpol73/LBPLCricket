import { supabase as database } from "@/integrations/supabase/client";
import { SEASON4_PREVIEW } from "@/season4/config/season";
import { withSeason4Preview } from "./previewClient";

/**
 * The client every Season 4 page uses: the normal database client, with the season tables
 * answered from local Season 4 data and changes to those tables refused (see previewClient.ts).
 * Season 3 pages don't use this. They import src/integrations/supabase/client.ts as always.
 */
export const supabase = SEASON4_PREVIEW ? withSeason4Preview(database) : database;
