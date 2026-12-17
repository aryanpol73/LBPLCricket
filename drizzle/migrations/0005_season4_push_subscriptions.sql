-- Season 4 push notifications: one row per phone that turned alerts on.
-- Only the s4-push edge function (service role) reads or writes it, so no one can list
-- other people's phones. Nothing here touches a Season 3 table.
create table if not exists public.s4_push_subscriptions (
  endpoint   text primary key,
  p256dh     text not null,
  auth       text not null,
  team_id    uuid references public.s4_teams(id) on delete set null,
  prefs      jsonb not null default '{"start": true, "wicket": false, "innings": false, "over": false, "result": true}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.s4_push_subscriptions enable row level security;
-- No policies on purpose: the public and signed-in users have no access; the edge function uses the service role.

create index if not exists s4_push_subscriptions_team_idx on public.s4_push_subscriptions (team_id);
