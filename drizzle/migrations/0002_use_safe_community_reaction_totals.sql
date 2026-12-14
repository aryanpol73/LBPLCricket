DROP FUNCTION public.get_community_reaction_summaries(uuid[]);

CREATE VIEW public.community_reaction_summaries
WITH (security_invoker = false)
AS
SELECT
  r.post_id,
  r.reaction_type,
  count(*)::bigint AS reaction_count
FROM public.community_reactions AS r
GROUP BY r.post_id, r.reaction_type;

REVOKE ALL ON public.community_reaction_summaries FROM PUBLIC;
GRANT SELECT ON public.community_reaction_summaries TO anon, authenticated;

COMMENT ON VIEW public.community_reaction_summaries IS 'Public aggregate reaction counts only; individual reaction ownership remains protected by community_reactions RLS.';