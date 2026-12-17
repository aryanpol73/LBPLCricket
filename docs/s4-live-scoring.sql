-- Season 4 live ball-by-ball scoring.
-- Adds two NEW tables only. No Season 3 table, and no existing Season 4 table, is changed.
-- Anyone can read them (for live score pages); only admins can write.

-- One row per delivery (and one row when a batter retires).
create table public.s4_balls (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.s4_matches(id) on delete cascade,
  innings smallint not null check (innings between 1 and 8), -- 1-2 = the match, 3+ = Super Overs
  seq integer not null check (seq > 0),                      -- order within the innings
  batting_team_id uuid not null references public.s4_teams(id),
  bowling_team_id uuid not null references public.s4_teams(id),
  striker_id uuid not null references public.s4_people(id),
  non_striker_id uuid not null references public.s4_people(id),
  bowler_id uuid references public.s4_people(id),
  runs_bat smallint not null default 0 check (runs_bat between 0 and 7),
  runs_extra smallint not null default 0 check (runs_extra between 0 and 7),
  penalty smallint not null default 0 check (penalty between 0 and 5),
  extra_type text check (extra_type in ('wide', 'noball', 'bye', 'legbye', 'retired')),
  is_wicket boolean not null default false,
  wicket_type text check (wicket_type in ('bowled', 'caught', 'lbw', 'run_out', 'stumped', 'hit_wicket')),
  out_player_id uuid references public.s4_people(id),
  fielder_id uuid references public.s4_people(id),
  free_hit boolean not null default false,
  created_at timestamptz not null default now(),
  unique (match_id, innings, seq)
);
create index s4_balls_match_idx on public.s4_balls (match_id, innings, seq);

-- One row per live-scored match: its rules, who bats first, who is at the crease now.
create table public.s4_match_scoring (
  match_id uuid primary key references public.s4_matches(id) on delete cascade,
  rules jsonb not null default '{}'::jsonb,
  batting_first_team_id uuid references public.s4_teams(id),
  current_innings smallint not null default 1,
  striker_id uuid references public.s4_people(id),
  non_striker_id uuid references public.s4_people(id),
  bowler_id uuid references public.s4_people(id),
  penalties jsonb not null default '{}'::jsonb,
  finished boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.s4_balls enable row level security;
alter table public.s4_match_scoring enable row level security;

create policy "Anyone can read s4_balls" on public.s4_balls for select using (true);
create policy "Admins can manage s4_balls" on public.s4_balls for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create policy "Anyone can read s4_match_scoring" on public.s4_match_scoring for select using (true);
create policy "Admins can manage s4_match_scoring" on public.s4_match_scoring for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

-- Live updates for future ball-by-ball views
alter publication supabase_realtime add table public.s4_balls;
alter publication supabase_realtime add table public.s4_match_scoring;
