-- Season 4 player profiles: details from the players' form, and a profile photo.
-- Adds 5 optional (empty by default) columns to the Season 4 people table, and a new photo folder.
-- No Season 3 table is changed. No existing row, column, view or policy is changed.

alter table public.s4_people
  add column nickname text check (char_length(nickname) <= 60),
  add column photo_url text check (char_length(photo_url) <= 500),
  add column city text check (char_length(city) <= 80),
  add column instagram_url text check (char_length(instagram_url) <= 200),
  add column s3_team_name text check (char_length(s3_team_name) <= 80); -- "Season 3 team" as written on the form

-- Photo folder: anyone can view the photos, only admins can add, replace or remove them.
insert into storage.buckets (id, name, public) values ('s4-player-photos', 's4-player-photos', true);

create policy "Anyone can view s4 player photos" on storage.objects for select
  using (bucket_id = 's4-player-photos');
create policy "Admins can upload s4 player photos" on storage.objects for insert to authenticated
  with check (bucket_id = 's4-player-photos' and public.has_role(auth.uid(), 'admin'));
create policy "Admins can update s4 player photos" on storage.objects for update to authenticated
  using (bucket_id = 's4-player-photos' and public.has_role(auth.uid(), 'admin'));
create policy "Admins can delete s4 player photos" on storage.objects for delete to authenticated
  using (bucket_id = 's4-player-photos' and public.has_role(auth.uid(), 'admin'));
