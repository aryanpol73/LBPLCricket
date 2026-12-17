alter table public.s4_people
  add column nickname text check (char_length(nickname) <= 60),
  add column photo_url text check (char_length(photo_url) <= 500),
  add column city text check (char_length(city) <= 80),
  add column instagram_url text check (char_length(instagram_url) <= 200),
  add column s3_team_name text check (char_length(s3_team_name) <= 80);

create policy "Anyone can view s4 player photos" on storage.objects for select
  using (bucket_id = 's4-player-photos');
create policy "Admins can upload s4 player photos" on storage.objects for insert to authenticated
  with check (bucket_id = 's4-player-photos' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can update s4 player photos" on storage.objects for update to authenticated
  using (bucket_id = 's4-player-photos' and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins can delete s4 player photos" on storage.objects for delete to authenticated
  using (bucket_id = 's4-player-photos' and (select public.has_role((select auth.uid()), 'admin')));