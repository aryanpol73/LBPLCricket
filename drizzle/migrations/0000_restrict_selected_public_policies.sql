DROP POLICY "Anyone can log PWA installs" ON public.pwa_installs;

CREATE POLICY "Anyone can log valid PWA installs"
ON public.pwa_installs
FOR INSERT
TO anon, authenticated
WITH CHECK (
  platform IN ('iOS', 'Android', 'Desktop')
  AND user_agent IS NOT NULL
  AND char_length(user_agent) BETWEEN 10 AND 512
  AND installed_at BETWEEN now() - interval '5 minutes' AND now() + interval '5 minutes'
  AND created_at BETWEEN now() - interval '5 minutes' AND now() + interval '5 minutes'
);

DROP POLICY "Tournament settings are viewable by everyone" ON public.tournament_settings;

CREATE POLICY "Only public tournament links are viewable"
ON public.tournament_settings
FOR SELECT
TO anon, authenticated
USING (
  setting_key IN (
    'cricheroes_matches_url',
    'cricheroes_points_table_url',
    'cricheroes_stats_url',
    'cricheroes_tournament_base_url'
  )
);