# Season 4 (2027) database: plan and full SQL

Nothing below has been run on your database. I only rehearsed the SQL on a throwaway test database inside my workspace, where it applied cleanly and the access rules, the "correction replaces" rule and the overs conversion all behaved as described.

## What I found first

- `src/season4` is there (merged PR 3). I will use its design as it is.
- Season 3 today: 18 teams, 227 players, 33 matches, 30 points rows, 33 scorecards.
- **Nobody is an admin right now.** The admin list (`user_roles`) is empty, although 33 people have signed in. Until one account is made admin, the new admin screens will open for no one and nothing can be saved. See "Needs your decision".

## How Season 3 stays untouched

- Every new object is named `s4_…`. The SQL has no `ALTER`, `DROP`, `UPDATE`, `DELETE` or `INSERT` on any existing table.
- The optional link from a person to their Season 3 player is stored as a plain ID that a check validates. I did not use a foreign key on purpose: a foreign key would attach hidden system triggers to the Season 3 `players` table.
- Code changes stay inside `src/season4` (plus the auto-generated database types file).

## New tables

| Table | What it holds |
|---|---|
| `s4_teams` | The 18 Season 4 teams, copied from `data.ts` (name, city, logo path, poster order). |
| `s4_people` | One permanent record per person: name, and an optional Season 3 player ID that you pick. One Season 3 player can be linked to only one person. |
| `s4_squad_members` | The person's Season 4 team, role and key-player flag. One row per person, so one team per person this season. Changing team = editing this row; leaving = no row. |
| `s4_matches` | The 33 fixtures: teams (empty = TBD), time, stage, status, winner, player of the match, toss and result text, and each innings total (runs, wickets, legal balls, extras). The "140/3" score text is worked out from those numbers, so it can't disagree with them. |
| `s4_player_match_stats` | One row per player per match: batting, bowling (legal balls), fielding. The database allows only one row for a given match + player, and the admin screen saves by overwriting that row, so a correction replaces the old entry. |
| `s4_points_table` | One row per team per round: group, played, won, lost, tied, NRR, points. Entered by admins, as in Season 3. It starts empty because groups aren't announced. |

## Calculated views (read-only)

- `s4_player_totals`: every season total per player (matches, runs, average, strike rate, wickets, economy, catches, stumpings, run-outs), calculated from `s4_player_match_stats` only. No totals are stored anywhere.
- `s4_players`, `s4_points_standings`, `s4_match_scorecards`: the same data in the shape the Season 4 pages already read, so the pages need no design change.

## Rules built into the database

- Everyone (signed out included) can read. Only admins can add, edit or delete.
- Overs are stored as legal balls and shown as overs (9 balls shows as 1.3).
- A stats row must belong to one of the two teams playing that match.
- Fours and sixes can't add up to more than the runs; maidens can't exceed overs; winner must be one of the two teams.
- Teams, people and matches that have stats can't be deleted by accident.

## Starting data (copied, nothing invented)

- 18 teams from `SEASON4_TEAMS`, same names, cities, logo paths and order.
- 33 fixtures, both teams TBD, with the same times, days (2 and 3 January 2027, India time), stages and venue "Malkapur" that `data.ts` produces.
- No players, no squads, no points rows, no stats.

## App work after your OK (all in `src/season4`)

1. **Connect the pages**: the Season 4 data file sends reads of teams, players, matches, points and scorecards to the new tables. Gallery, votes, home-page counters and CricHeroes links stay as they are today (they are not part of this request and would otherwise show Season 3 content).
2. **Live updates**: the Matches and Results pages listen to the Season 4 matches table.
3. **Fielding leaderboard**: read catches, stumpings and run-outs from the saved stats instead of guessing them from dismissal text.
4. **Admin screens, phone-friendly, in the Season 4 look**:
   - **Squads**: pick a team, add a player as either "Returning from Season 3" (you search the Season 3 list and pick the person yourself) or "New player". Nothing is matched by name automatically. Move a player to another team or remove them from the squad.
   - **Fixtures**: set the two teams, time, group, status, stream and highlight links for each of the 33 matches.
   - **Points**: add or edit a team's row per round.
   - **Scorecards**: pick a match, enter innings totals, toss, result, winner and player of the match, then each player's batting, bowling (typed as overs, saved as balls) and fielding.
   - The Season 4 admin's current Teams / Points / Matches tabs would be replaced by these; the Gallery tab stays.
5. **Tests** for the overs conversion and the "correction replaces" rule.

## Proof at the end that Season 3 didn't change

Before running anything I'll take a fingerprint of every existing table (row count plus a checksum of every row), and of their columns, security rules, triggers and constraints. After everything is done I'll take it again and show you both side by side. This is the query:

```sql
SELECT 'app_ratings' AS table_name, count(*) AS row_count, md5(coalesce(string_agg(md5(x::text), '' ORDER BY x.id), '')) AS fingerprint FROM public.app_ratings x
UNION ALL
SELECT 'community_comments' AS table_name, count(*) AS row_count, md5(coalesce(string_agg(md5(x::text), '' ORDER BY x.id), '')) AS fingerprint FROM public.community_comments x
UNION ALL
SELECT 'community_posts' AS table_name, count(*) AS row_count, md5(coalesce(string_agg(md5(x::text), '' ORDER BY x.id), '')) AS fingerprint FROM public.community_posts x
UNION ALL
SELECT 'community_reactions' AS table_name, count(*) AS row_count, md5(coalesce(string_agg(md5(x::text), '' ORDER BY x.id), '')) AS fingerprint FROM public.community_reactions x
UNION ALL
SELECT 'email_otps' AS table_name, count(*) AS row_count, md5(coalesce(string_agg(md5(x::text), '' ORDER BY x.id), '')) AS fingerprint FROM public.email_otps x
UNION ALL
SELECT 'gallery_images' AS table_name, count(*) AS row_count, md5(coalesce(string_agg(md5(x::text), '' ORDER BY x.id), '')) AS fingerprint FROM public.gallery_images x
UNION ALL
SELECT 'match_predictions' AS table_name, count(*) AS row_count, md5(coalesce(string_agg(md5(x::text), '' ORDER BY x.id), '')) AS fingerprint FROM public.match_predictions x
UNION ALL
SELECT 'match_scorecards' AS table_name, count(*) AS row_count, md5(coalesce(string_agg(md5(x::text), '' ORDER BY x.id), '')) AS fingerprint FROM public.match_scorecards x
UNION ALL
SELECT 'matches' AS table_name, count(*) AS row_count, md5(coalesce(string_agg(md5(x::text), '' ORDER BY x.id), '')) AS fingerprint FROM public.matches x
UNION ALL
SELECT 'players' AS table_name, count(*) AS row_count, md5(coalesce(string_agg(md5(x::text), '' ORDER BY x.id), '')) AS fingerprint FROM public.players x
UNION ALL
SELECT 'points_table' AS table_name, count(*) AS row_count, md5(coalesce(string_agg(md5(x::text), '' ORDER BY x.id), '')) AS fingerprint FROM public.points_table x
UNION ALL
SELECT 'potm_votes' AS table_name, count(*) AS row_count, md5(coalesce(string_agg(md5(x::text), '' ORDER BY x.id), '')) AS fingerprint FROM public.potm_votes x
UNION ALL
SELECT 'pwa_installs' AS table_name, count(*) AS row_count, md5(coalesce(string_agg(md5(x::text), '' ORDER BY x.id), '')) AS fingerprint FROM public.pwa_installs x
UNION ALL
SELECT 'site_stats' AS table_name, count(*) AS row_count, md5(coalesce(string_agg(md5(x::text), '' ORDER BY x.id), '')) AS fingerprint FROM public.site_stats x
UNION ALL
SELECT 'teams' AS table_name, count(*) AS row_count, md5(coalesce(string_agg(md5(x::text), '' ORDER BY x.id), '')) AS fingerprint FROM public.teams x
UNION ALL
SELECT 'tournament_settings' AS table_name, count(*) AS row_count, md5(coalesce(string_agg(md5(x::text), '' ORDER BY x.id), '')) AS fingerprint FROM public.tournament_settings x
UNION ALL
SELECT 'user_roles' AS table_name, count(*) AS row_count, md5(coalesce(string_agg(md5(x::text), '' ORDER BY x.id), '')) AS fingerprint FROM public.user_roles x;
```

Tables that visitors write to on the live site (app ratings, install counts, votes, community, sign-in codes) can change on their own while I work; if one does, I'll say so and show which rows are new.

## Needs your decision

1. **Admin account.** Making an account admin means adding one row to the existing `user_roles` table. That is not a Season 3 table, but it is an existing one, so I won't do it without your say-so. Tell me the email you sign in with.
2. I will not publish. You do that.

## Full SQL (one migration)

```sql
-- =====================================================================
-- LBPL Season 4 (2027) database. New objects only, all named s4_*.
-- Nothing here alters, drops, reads-for-write or writes any existing table.
-- =====================================================================

-- ---------- helpers ----------
CREATE FUNCTION public.s4_set_updated_at() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END $$;

-- legal balls -> overs text: 9 balls = '1.3'
CREATE FUNCTION public.s4_overs_text(p_balls integer) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = public AS $$
  SELECT CASE WHEN p_balls IS NULL THEN NULL
              ELSE (p_balls / 6)::text || '.' || (p_balls % 6)::text END
$$;

-- ---------- 1. teams ----------
CREATE TABLE public.s4_teams (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug          text NOT NULL UNIQUE,
  name          text NOT NULL UNIQUE,
  short_name    text,
  logo_url      text,
  home_city     text,
  fun_fact      text,
  display_order integer NOT NULL DEFAULT 0,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

-- ---------- 2. people: one permanent record per person ----------
CREATE TABLE public.s4_people (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name    text NOT NULL CHECK (length(btrim(full_name)) > 0),
  -- Optional link to the person's Season 3 row in public.players, chosen by an admin.
  -- Deliberately NOT a foreign key: a foreign key would attach system triggers to the
  -- Season 3 players table. The trigger below checks the id exists instead.
  -- UNIQUE: one Season 3 player can be linked to only one person.
  s3_player_id uuid UNIQUE,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE FUNCTION public.s4_check_s3_player_link() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.s3_player_id IS NOT NULL
     AND NOT EXISTS (SELECT 1 FROM public.players WHERE id = NEW.s3_player_id) THEN
    RAISE EXCEPTION 'Season 3 player % does not exist', NEW.s3_player_id;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER s4_people_check_s3_player_link
  BEFORE INSERT OR UPDATE OF s3_player_id ON public.s4_people
  FOR EACH ROW EXECUTE FUNCTION public.s4_check_s3_player_link();

-- ---------- 3. Season 4 squads: one team per person ----------
CREATE TABLE public.s4_squad_members (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id     uuid NOT NULL UNIQUE REFERENCES public.s4_people(id) ON DELETE CASCADE,
  team_id       uuid NOT NULL REFERENCES public.s4_teams(id) ON DELETE RESTRICT,
  role          text,
  is_key_player boolean NOT NULL DEFAULT false,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX s4_squad_members_team_id_idx ON public.s4_squad_members (team_id);

-- ---------- 4. matches (fixtures, results, innings totals) ----------
CREATE TABLE public.s4_matches (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_no            integer NOT NULL UNIQUE CHECK (match_no >= 1),
  match_date          timestamptz NOT NULL,
  team_a_id           uuid REFERENCES public.s4_teams(id) ON DELETE RESTRICT,   -- NULL = TBD
  team_b_id           uuid REFERENCES public.s4_teams(id) ON DELETE RESTRICT,   -- NULL = TBD
  venue               text,
  status              text NOT NULL DEFAULT 'upcoming' CHECK (status IN ('upcoming', 'live', 'completed')),
  match_phase         text NOT NULL DEFAULT 'league1',
  round_no            integer,
  group_name          text,
  winner_id           uuid REFERENCES public.s4_teams(id) ON DELETE RESTRICT,
  player_of_match_id  uuid REFERENCES public.s4_people(id) ON DELETE SET NULL,
  toss_text           text,
  result_text         text,
  -- innings totals; overs stored as legal balls
  team_a_runs         integer CHECK (team_a_runs >= 0),
  team_a_wickets      integer CHECK (team_a_wickets BETWEEN 0 AND 10),
  team_a_balls        integer CHECK (team_a_balls >= 0),
  team_a_extras       integer CHECK (team_a_extras >= 0),
  team_b_runs         integer CHECK (team_b_runs >= 0),
  team_b_wickets      integer CHECK (team_b_wickets BETWEEN 0 AND 10),
  team_b_balls        integer CHECK (team_b_balls >= 0),
  team_b_extras       integer CHECK (team_b_extras >= 0),
  -- "140/3", the text the pages already show; always worked out from the numbers above
  team_a_score        text GENERATED ALWAYS AS (
                        CASE WHEN team_a_runs IS NULL THEN NULL
                             ELSE team_a_runs::text || '/' || coalesce(team_a_wickets, 0)::text END) STORED,
  team_b_score        text GENERATED ALWAYS AS (
                        CASE WHEN team_b_runs IS NULL THEN NULL
                             ELSE team_b_runs::text || '/' || coalesce(team_b_wickets, 0)::text END) STORED,
  youtube_stream_url  text,
  video_highlight_url text,
  scorer_link         text,
  cricheroes_match_id text,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT s4_matches_different_teams CHECK (team_a_id <> team_b_id),
  CONSTRAINT s4_matches_winner_played  CHECK (winner_id IS NULL OR winner_id = team_a_id OR winner_id = team_b_id)
);
CREATE INDEX s4_matches_team_a_id_idx ON public.s4_matches (team_a_id);
CREATE INDEX s4_matches_team_b_id_idx ON public.s4_matches (team_b_id);
CREATE INDEX s4_matches_winner_id_idx ON public.s4_matches (winner_id);
CREATE INDEX s4_matches_player_of_match_id_idx ON public.s4_matches (player_of_match_id);
CREATE INDEX s4_matches_status_idx ON public.s4_matches (status);

-- ---------- 5. stats: ONE row per player per match ----------
-- UNIQUE (match_id, person_id) is what makes a correction replace the old entry:
-- the admin screen saves with "insert, or overwrite the row for this match + player".
CREATE TABLE public.s4_player_match_stats (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id         uuid NOT NULL REFERENCES public.s4_matches(id) ON DELETE RESTRICT,
  person_id        uuid NOT NULL REFERENCES public.s4_people(id) ON DELETE RESTRICT,
  team_id          uuid NOT NULL REFERENCES public.s4_teams(id) ON DELETE RESTRICT,  -- team played for in this match
  -- batting
  batted           boolean NOT NULL DEFAULT false,
  batting_position integer CHECK (batting_position BETWEEN 1 AND 11),
  bat_runs         integer NOT NULL DEFAULT 0 CHECK (bat_runs >= 0),
  bat_balls        integer NOT NULL DEFAULT 0 CHECK (bat_balls >= 0),
  bat_fours        integer NOT NULL DEFAULT 0 CHECK (bat_fours >= 0),
  bat_sixes        integer NOT NULL DEFAULT 0 CHECK (bat_sixes >= 0),
  is_out           boolean NOT NULL DEFAULT false,
  how_out          text,
  -- bowling (overs as legal balls: 1.3 overs = 9)
  bowling_position integer CHECK (bowling_position >= 1),
  bowl_balls       integer NOT NULL DEFAULT 0 CHECK (bowl_balls >= 0),
  bowl_maidens     integer NOT NULL DEFAULT 0 CHECK (bowl_maidens >= 0),
  bowl_runs        integer NOT NULL DEFAULT 0 CHECK (bowl_runs >= 0),
  bowl_wickets     integer NOT NULL DEFAULT 0 CHECK (bowl_wickets BETWEEN 0 AND 10),
  -- fielding
  catches          integer NOT NULL DEFAULT 0 CHECK (catches >= 0),
  stumpings        integer NOT NULL DEFAULT 0 CHECK (stumpings >= 0),
  run_outs         integer NOT NULL DEFAULT 0 CHECK (run_outs >= 0),
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT s4_stats_one_row_per_player_per_match UNIQUE (match_id, person_id),
  CONSTRAINT s4_stats_boundaries_fit_runs CHECK (bat_fours * 4 + bat_sixes * 6 <= bat_runs),
  CONSTRAINT s4_stats_no_batting_without_batted CHECK (
    batted OR (bat_runs = 0 AND bat_balls = 0 AND bat_fours = 0 AND bat_sixes = 0 AND NOT is_out)),
  CONSTRAINT s4_stats_maidens_fit_overs CHECK (bowl_maidens * 6 <= bowl_balls),
  CONSTRAINT s4_stats_no_bowling_without_balls CHECK (
    bowl_balls > 0 OR (bowl_runs = 0 AND bowl_wickets = 0 AND bowl_maidens = 0))
);
CREATE INDEX s4_player_match_stats_person_id_idx ON public.s4_player_match_stats (person_id);
CREATE INDEX s4_player_match_stats_team_id_idx   ON public.s4_player_match_stats (team_id);

-- a stats row must be for one of the two teams playing that match
CREATE FUNCTION public.s4_check_stat_team() RETURNS trigger
LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.s4_matches m
    WHERE m.id = NEW.match_id AND NEW.team_id IN (m.team_a_id, m.team_b_id)
  ) THEN
    RAISE EXCEPTION 'That team is not playing in this match';
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER s4_player_match_stats_check_team
  BEFORE INSERT OR UPDATE OF match_id, team_id ON public.s4_player_match_stats
  FOR EACH ROW EXECUTE FUNCTION public.s4_check_stat_team();

-- ---------- 6. points table (entered by admins, one row per team per round) ----------
CREATE TABLE public.s4_points_table (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id        uuid NOT NULL REFERENCES public.s4_teams(id) ON DELETE CASCADE,
  round          integer NOT NULL DEFAULT 1 CHECK (round >= 1),
  group_name     text,
  matches_played integer NOT NULL DEFAULT 0 CHECK (matches_played >= 0),
  wins           integer NOT NULL DEFAULT 0 CHECK (wins >= 0),
  losses         integer NOT NULL DEFAULT 0 CHECK (losses >= 0),
  ties           integer NOT NULL DEFAULT 0 CHECK (ties >= 0),
  net_run_rate   numeric(7,3) NOT NULL DEFAULT 0,
  points         integer NOT NULL DEFAULT 0 CHECK (points >= 0),
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT s4_points_one_row_per_team_per_round UNIQUE (team_id, round),
  CONSTRAINT s4_points_results_fit_played CHECK (wins + losses + ties <= matches_played)
);

-- ---------- access: everyone reads, only admins change ----------
GRANT SELECT ON public.s4_teams TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.s4_teams TO authenticated;
GRANT ALL ON public.s4_teams TO service_role;
ALTER TABLE public.s4_teams ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read s4_teams" ON public.s4_teams
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can add s4_teams" ON public.s4_teams
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can edit s4_teams" ON public.s4_teams
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can delete s4_teams" ON public.s4_teams
  FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE TRIGGER s4_teams_set_updated_at BEFORE UPDATE ON public.s4_teams
  FOR EACH ROW EXECUTE FUNCTION public.s4_set_updated_at();

GRANT SELECT ON public.s4_people TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.s4_people TO authenticated;
GRANT ALL ON public.s4_people TO service_role;
ALTER TABLE public.s4_people ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read s4_people" ON public.s4_people
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can add s4_people" ON public.s4_people
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can edit s4_people" ON public.s4_people
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can delete s4_people" ON public.s4_people
  FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE TRIGGER s4_people_set_updated_at BEFORE UPDATE ON public.s4_people
  FOR EACH ROW EXECUTE FUNCTION public.s4_set_updated_at();

GRANT SELECT ON public.s4_squad_members TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.s4_squad_members TO authenticated;
GRANT ALL ON public.s4_squad_members TO service_role;
ALTER TABLE public.s4_squad_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read s4_squad_members" ON public.s4_squad_members
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can add s4_squad_members" ON public.s4_squad_members
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can edit s4_squad_members" ON public.s4_squad_members
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can delete s4_squad_members" ON public.s4_squad_members
  FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE TRIGGER s4_squad_members_set_updated_at BEFORE UPDATE ON public.s4_squad_members
  FOR EACH ROW EXECUTE FUNCTION public.s4_set_updated_at();

GRANT SELECT ON public.s4_matches TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.s4_matches TO authenticated;
GRANT ALL ON public.s4_matches TO service_role;
ALTER TABLE public.s4_matches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read s4_matches" ON public.s4_matches
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can add s4_matches" ON public.s4_matches
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can edit s4_matches" ON public.s4_matches
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can delete s4_matches" ON public.s4_matches
  FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE TRIGGER s4_matches_set_updated_at BEFORE UPDATE ON public.s4_matches
  FOR EACH ROW EXECUTE FUNCTION public.s4_set_updated_at();

GRANT SELECT ON public.s4_player_match_stats TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.s4_player_match_stats TO authenticated;
GRANT ALL ON public.s4_player_match_stats TO service_role;
ALTER TABLE public.s4_player_match_stats ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read s4_player_match_stats" ON public.s4_player_match_stats
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can add s4_player_match_stats" ON public.s4_player_match_stats
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can edit s4_player_match_stats" ON public.s4_player_match_stats
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can delete s4_player_match_stats" ON public.s4_player_match_stats
  FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE TRIGGER s4_player_match_stats_set_updated_at BEFORE UPDATE ON public.s4_player_match_stats
  FOR EACH ROW EXECUTE FUNCTION public.s4_set_updated_at();

GRANT SELECT ON public.s4_points_table TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.s4_points_table TO authenticated;
GRANT ALL ON public.s4_points_table TO service_role;
ALTER TABLE public.s4_points_table ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read s4_points_table" ON public.s4_points_table
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can add s4_points_table" ON public.s4_points_table
  FOR INSERT TO authenticated
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can edit s4_points_table" ON public.s4_points_table
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can delete s4_points_table" ON public.s4_points_table
  FOR DELETE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE TRIGGER s4_points_table_set_updated_at BEFORE UPDATE ON public.s4_points_table
  FOR EACH ROW EXECUTE FUNCTION public.s4_set_updated_at();

-- ---------- views: every total is calculated from s4_player_match_stats ----------
-- security_invoker: the views use the reader's own access (the tables are public-read).

CREATE VIEW public.s4_player_totals WITH (security_invoker = true) AS
SELECT
  s.person_id,
  count(*)::integer                                   AS matches_played,
  count(*) FILTER (WHERE s.batted)::integer           AS innings_batted,
  sum(s.bat_runs)::integer                            AS runs_scored,
  sum(s.bat_balls)::integer                           AS balls_faced,
  sum(s.bat_fours)::integer                           AS fours,
  sum(s.bat_sixes)::integer                           AS sixes,
  max(s.bat_runs) FILTER (WHERE s.batted)             AS highest_score,
  count(*) FILTER (WHERE s.is_out)::integer           AS dismissals,
  CASE WHEN count(*) FILTER (WHERE s.is_out) > 0
       THEN round(sum(s.bat_runs)::numeric / count(*) FILTER (WHERE s.is_out), 2) END AS batting_average,
  CASE WHEN sum(s.bat_balls) > 0
       THEN round(sum(s.bat_runs) * 100.0 / sum(s.bat_balls), 2) END                  AS strike_rate,
  sum(s.bowl_balls)::integer                          AS balls_bowled,
  public.s4_overs_text(sum(s.bowl_balls)::integer)    AS overs_bowled,
  sum(s.bowl_maidens)::integer                        AS maidens,
  sum(s.bowl_runs)::integer                           AS runs_conceded,
  sum(s.bowl_wickets)::integer                        AS wickets_taken,
  CASE WHEN sum(s.bowl_wickets) > 0
       THEN round(sum(s.bowl_runs)::numeric / sum(s.bowl_wickets), 2) END             AS bowling_average,
  CASE WHEN sum(s.bowl_balls) > 0
       THEN round(sum(s.bowl_runs) * 6.0 / sum(s.bowl_balls), 2) END                  AS economy_rate,
  sum(s.catches)::integer                             AS catches,
  sum(s.stumpings)::integer                           AS stumpings,
  sum(s.run_outs)::integer                            AS run_outs
FROM public.s4_player_match_stats s
GROUP BY s.person_id;

-- Season 4 squad list in the same shape the pages read today ("players"), with zero
-- totals until a player has a match row. "teams" is the player's Season 4 team.
CREATE VIEW public.s4_players WITH (security_invoker = true) AS
SELECT
  p.id,
  sq.team_id,
  p.full_name                        AS name,
  NULL::integer                      AS age,
  sq.role,
  sq.is_key_player,
  p.created_at,
  coalesce(t.matches_played, 0)      AS matches_played,
  coalesce(t.runs_scored, 0)         AS runs_scored,
  coalesce(t.wickets_taken, 0)       AS wickets_taken,
  t.batting_average,
  t.strike_rate,
  t.bowling_average,
  t.economy_rate,
  coalesce(t.catches, 0)             AS catches,
  coalesce(t.stumpings, 0)           AS stumpings,
  coalesce(t.run_outs, 0)            AS run_outs,
  p.s3_player_id,
  jsonb_build_object('id', tm.id, 'name', tm.name, 'short_name', tm.short_name, 'logo_url', tm.logo_url) AS teams
FROM public.s4_people p
JOIN public.s4_squad_members sq ON sq.person_id = p.id
JOIN public.s4_teams tm         ON tm.id = sq.team_id
LEFT JOIN public.s4_player_totals t ON t.person_id = p.id;

-- points rows with the team name, as the pages expect
CREATE VIEW public.s4_points_standings WITH (security_invoker = true) AS
SELECT pt.id, pt.team_id, tm.name AS team_name, pt.round, pt.group_name, pt.matches_played,
       pt.wins, pt.losses, pt.ties, pt.net_run_rate, pt.points, pt.updated_at
FROM public.s4_points_table pt
JOIN public.s4_teams tm ON tm.id = pt.team_id;

-- one scorecard per match that has stats, in the shape the scorecard screen reads today
CREATE VIEW public.s4_match_scorecards WITH (security_invoker = true) AS
SELECT
  m.id, m.id AS match_id, m.match_no,
  m.team_a_id, ta.name AS team_a_name,
  coalesce(m.team_a_runs, 0) AS team_a_runs, coalesce(m.team_a_wickets, 0) AS team_a_wickets,
  coalesce(public.s4_overs_text(m.team_a_balls), '0.0') AS team_a_overs, m.team_a_extras::text AS team_a_extras,
  m.team_b_id, tb.name AS team_b_name,
  coalesce(m.team_b_runs, 0) AS team_b_runs, coalesce(m.team_b_wickets, 0) AS team_b_wickets,
  coalesce(public.s4_overs_text(m.team_b_balls), '0.0') AS team_b_overs, m.team_b_extras::text AS team_b_extras,
  coalesce(w.name, '') AS winner_name, coalesce(m.result_text, '') AS result_text, m.toss_text,
  (SELECT coalesce(jsonb_agg(jsonb_build_object(
            'player_id', s.person_id, 'player_name', pe.full_name,
            'runs', s.bat_runs, 'balls', s.bat_balls, 'fours', s.bat_fours, 'sixes', s.bat_sixes,
            'strike_rate', CASE WHEN s.bat_balls > 0 THEN round(s.bat_runs * 100.0 / s.bat_balls, 2) END,
            'how_out', coalesce(s.how_out, CASE WHEN s.is_out THEN 'out' ELSE 'not out' END))
            ORDER BY s.batting_position NULLS LAST, pe.full_name), '[]'::jsonb)
     FROM public.s4_player_match_stats s JOIN public.s4_people pe ON pe.id = s.person_id
     WHERE s.match_id = m.id AND s.team_id = m.team_a_id AND s.batted) AS team_a_batting,
  -- the bowlers who bowled AT team A (they play for team B), as the scorecard screen expects
  (SELECT coalesce(jsonb_agg(jsonb_build_object(
            'player_id', s.person_id, 'player_name', pe.full_name,
            'overs', public.s4_overs_text(s.bowl_balls), 'maidens', s.bowl_maidens,
            'runs', s.bowl_runs, 'wickets', s.bowl_wickets,
            'economy', round(s.bowl_runs * 6.0 / s.bowl_balls, 2))
            ORDER BY s.bowling_position NULLS LAST, pe.full_name), '[]'::jsonb)
     FROM public.s4_player_match_stats s JOIN public.s4_people pe ON pe.id = s.person_id
     WHERE s.match_id = m.id AND s.team_id = m.team_b_id AND s.bowl_balls > 0) AS team_a_bowling,
  (SELECT coalesce(jsonb_agg(jsonb_build_object(
            'player_id', s.person_id, 'player_name', pe.full_name,
            'runs', s.bat_runs, 'balls', s.bat_balls, 'fours', s.bat_fours, 'sixes', s.bat_sixes,
            'strike_rate', CASE WHEN s.bat_balls > 0 THEN round(s.bat_runs * 100.0 / s.bat_balls, 2) END,
            'how_out', coalesce(s.how_out, CASE WHEN s.is_out THEN 'out' ELSE 'not out' END))
            ORDER BY s.batting_position NULLS LAST, pe.full_name), '[]'::jsonb)
     FROM public.s4_player_match_stats s JOIN public.s4_people pe ON pe.id = s.person_id
     WHERE s.match_id = m.id AND s.team_id = m.team_b_id AND s.batted) AS team_b_batting,
  -- the bowlers who bowled AT team B (they play for team A), as the scorecard screen expects
  (SELECT coalesce(jsonb_agg(jsonb_build_object(
            'player_id', s.person_id, 'player_name', pe.full_name,
            'overs', public.s4_overs_text(s.bowl_balls), 'maidens', s.bowl_maidens,
            'runs', s.bowl_runs, 'wickets', s.bowl_wickets,
            'economy', round(s.bowl_runs * 6.0 / s.bowl_balls, 2))
            ORDER BY s.bowling_position NULLS LAST, pe.full_name), '[]'::jsonb)
     FROM public.s4_player_match_stats s JOIN public.s4_people pe ON pe.id = s.person_id
     WHERE s.match_id = m.id AND s.team_id = m.team_a_id AND s.bowl_balls > 0) AS team_b_bowling,
  m.created_at
FROM public.s4_matches m
JOIN public.s4_teams ta ON ta.id = m.team_a_id
JOIN public.s4_teams tb ON tb.id = m.team_b_id
LEFT JOIN public.s4_teams w ON w.id = m.winner_id
WHERE EXISTS (SELECT 1 FROM public.s4_player_match_stats s WHERE s.match_id = m.id);

GRANT SELECT ON public.s4_player_totals, public.s4_players, public.s4_points_standings, public.s4_match_scorecards
  TO anon, authenticated, service_role;

-- ---------- live updates for the Matches and Results pages ----------
ALTER PUBLICATION supabase_realtime ADD TABLE public.s4_matches;

-- ---------- starting rows: copied from src/season4/data/data.ts, nothing invented ----------
INSERT INTO public.s4_teams (slug, name, home_city, logo_url, display_order) VALUES
  ('malkapur-risers', 'Malkapur Risers', 'Malkapur', '/team-logos/malkapur-risers.jpeg', 1),
  ('malkapur', 'Malkapur', 'Malkapur', NULL, 2),
  ('puneri-yoddhas', 'Puneri Yoddhas', 'Pune', NULL, 3),
  ('puneri-paltan', 'Puneri Paltan', 'Pune', '/team-logos/puneri-paltan.jpeg', 4),
  ('aflatoon-akola', 'Aflatoon Akola', 'Akola', '/team-logos/aflatoon-akola.jpeg', 5),
  ('akot-avengers', 'Akot Avengers', 'Akot', '/team-logos/akot-avengers.jpeg', 6),
  ('sharangdhar-mehkar', 'Sharangdhar Mehkar', 'Mehkar', '/team-logos/sharangdhar-mehkar.jpeg', 7),
  ('shandaar-chikhli', 'Shandaar Chikhli', 'Chikhli', NULL, 8),
  ('buldhana-blasters', 'Buldhana Blasters', 'Buldhana', '/team-logos/buldhana-blasters.jpeg', 9),
  ('nagpur-tigers', 'Nagpur Tigers', 'Nagpur', '/team-logos/nagpur-tigers.jpeg', 10),
  ('dhamakedar-mumbai', 'Dhamakedar Mumbai', 'Mumbai', '/team-logos/dhamakedar-mumbai.jpeg', 11),
  ('jmct', 'JMCT', 'Sakharkherda', NULL, 12),
  ('shree-balaji-mehkar', 'Shree Balaji Mehkar', 'Mehkar', '/team-logos/shri-balaji-mehkar.jpeg', 13),
  ('ajey-akola', 'Ajey Akola', 'Akola', '/team-logos/ajey-akola.jpeg', 14),
  ('damdarr-dongaon', 'Damdarr Dongaon', 'Dongaon', '/team-logos/damdar-dongaon.jpeg', 15),
  ('nagpur-panthers', 'Nagpur Panthers', 'Nagpur', '/team-logos/nagpur-panthers.jpeg', 16),
  ('wardha-reloaded', 'Wardha Reloaded', 'Wardha', '/team-logos/wardha-reloaded.jpeg', 17),
  ('dhurandhar-sambhajinagar', 'Dhurandhar Sambhajinagar', 'Chhatrapati Sambhajinagar', '/team-logos/dhurandhar-sambhajinagar.jpeg', 18);

-- 33 fixture slots, both teams TBD (NULL), times in India time
INSERT INTO public.s4_matches (match_no, match_date, match_phase, round_no, venue, status) VALUES
  (1, '2027-01-02T07:00:00+05:30', 'league1', 1, 'Malkapur', 'upcoming'),
  (2, '2027-01-02T07:50:00+05:30', 'league1', 1, 'Malkapur', 'upcoming'),
  (3, '2027-01-02T08:40:00+05:30', 'league1', 1, 'Malkapur', 'upcoming'),
  (4, '2027-01-02T09:30:00+05:30', 'league1', 1, 'Malkapur', 'upcoming'),
  (5, '2027-01-02T10:20:00+05:30', 'league1', 1, 'Malkapur', 'upcoming'),
  (6, '2027-01-02T11:10:00+05:30', 'league1', 1, 'Malkapur', 'upcoming'),
  (7, '2027-01-02T12:00:00+05:30', 'league1', 1, 'Malkapur', 'upcoming'),
  (8, '2027-01-02T12:50:00+05:30', 'league1', 1, 'Malkapur', 'upcoming'),
  (9, '2027-01-02T13:40:00+05:30', 'league1', 1, 'Malkapur', 'upcoming'),
  (10, '2027-01-02T14:30:00+05:30', 'league1', 1, 'Malkapur', 'upcoming'),
  (11, '2027-01-02T15:20:00+05:30', 'league1', 1, 'Malkapur', 'upcoming'),
  (12, '2027-01-02T16:10:00+05:30', 'league1', 1, 'Malkapur', 'upcoming'),
  (13, '2027-01-02T18:10:00+05:30', 'league1', 1, 'Malkapur', 'upcoming'),
  (14, '2027-01-02T19:00:00+05:30', 'league1', 1, 'Malkapur', 'upcoming'),
  (15, '2027-01-02T19:50:00+05:30', 'league1', 1, 'Malkapur', 'upcoming'),
  (16, '2027-01-02T20:40:00+05:30', 'league1', 1, 'Malkapur', 'upcoming'),
  (17, '2027-01-02T21:30:00+05:30', 'league1', 1, 'Malkapur', 'upcoming'),
  (18, '2027-01-02T22:20:00+05:30', 'league1', 1, 'Malkapur', 'upcoming'),
  (19, '2027-01-03T07:00:00+05:30', 'league2', 2, 'Malkapur', 'upcoming'),
  (20, '2027-01-03T07:50:00+05:30', 'league2', 2, 'Malkapur', 'upcoming'),
  (21, '2027-01-03T08:40:00+05:30', 'league2', 2, 'Malkapur', 'upcoming'),
  (22, '2027-01-03T09:30:00+05:30', 'league2', 2, 'Malkapur', 'upcoming'),
  (23, '2027-01-03T10:20:00+05:30', 'league2', 2, 'Malkapur', 'upcoming'),
  (24, '2027-01-03T11:10:00+05:30', 'league2', 2, 'Malkapur', 'upcoming'),
  (25, '2027-01-03T12:00:00+05:30', 'league2', 2, 'Malkapur', 'upcoming'),
  (26, '2027-01-03T12:50:00+05:30', 'league2', 2, 'Malkapur', 'upcoming'),
  (27, '2027-01-03T13:40:00+05:30', 'league2', 2, 'Malkapur', 'upcoming'),
  (28, '2027-01-03T14:30:00+05:30', 'league2', 2, 'Malkapur', 'upcoming'),
  (29, '2027-01-03T15:20:00+05:30', 'league2', 2, 'Malkapur', 'upcoming'),
  (30, '2027-01-03T16:10:00+05:30', 'league2', 2, 'Malkapur', 'upcoming'),
  (31, '2027-01-03T17:10:00+05:30', 'semifinal', 3, 'Malkapur', 'upcoming'),
  (32, '2027-01-03T18:00:00+05:30', 'semifinal', 3, 'Malkapur', 'upcoming'),
  (33, '2027-01-03T19:00:00+05:30', 'final', 4, 'Malkapur', 'upcoming');
```
