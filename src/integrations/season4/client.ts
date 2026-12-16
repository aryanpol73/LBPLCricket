import { supabase as database } from "@/integrations/supabase/client";
import { SEASON4_PREVIEW } from "@/config/season";
import { withSeason4Preview } from "./previewClient";

/**
 * The client every page uses.
 *
 *   2026 (Season 3): the normal database client, unchanged, so Season 3 and the admin panel
 *                    work exactly as they did before Season 4 was added.
 *   2027 (Season 4): the same client, with the season tables answered from local Season 4 data
 *                    and changes to those tables refused. See previewClient.ts.
 *
 * Kept apart from src/integrations/supabase/client.ts, which is generated automatically.
 */
export const supabase = SEASON4_PREVIEW ? withSeason4Preview(database) : database;
