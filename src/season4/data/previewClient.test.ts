import { describe, expect, it } from "vitest";
import { SEASON4_TABLES, season4Select } from "./previewClient";

describe("Season 4 pages read Season 4 tables", () => {
  it("every season table name is answered by an s4_ table or view", () => {
    for (const name of ["teams", "players", "matches", "points_table", "match_scorecards"]) {
      expect(SEASON4_TABLES[name]).toMatch(/^s4_/);
    }
  });
  it("joins written for Season 3 are pointed at Season 4", () => {
    expect(season4Select("players", "id, name, teams!inner(name)")).toBe("id, name, teams");
    expect(season4Select("teams", "*, players(*)")).toBe("*, players:s4_players(*)");
    const m = season4Select("matches", "*, team_a:teams!matches_team_a_id_fkey(name), player:players!matches_player_of_match_id_fkey(name)");
    expect(m).toContain("team_a:s4_teams!s4_matches_team_a_id_fkey(name)");
    expect(m).toContain("player:s4_people!s4_matches_player_of_match_id_fkey(name:full_name)");
    expect(m).not.toMatch(/[ :]teams!|players!/);
  });
});
