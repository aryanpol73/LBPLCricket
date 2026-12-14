CREATE OR REPLACE FUNCTION public.get_community_reaction_summaries(p_post_ids uuid[])
RETURNS TABLE (
  post_id uuid,
  reaction_type text,
  reaction_count bigint,
  user_reacted boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    r.post_id,
    r.reaction_type,
    count(*)::bigint AS reaction_count,
    coalesce(bool_or(r.user_id = (select auth.uid())), false) AS user_reacted
  FROM public.community_reactions AS r
  WHERE r.post_id = ANY(p_post_ids)
  GROUP BY r.post_id, r.reaction_type;
$$;

REVOKE ALL ON FUNCTION public.get_community_reaction_summaries(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_community_reaction_summaries(uuid[]) TO anon, authenticated;

DROP POLICY "Reactions are viewable by everyone" ON public.community_reactions;

CREATE POLICY "Users and admins can view individual reactions"
ON public.community_reactions
FOR SELECT
TO authenticated
USING (
  user_id = (select auth.uid())
  OR (select public.has_role((select auth.uid()), 'admin'))
);