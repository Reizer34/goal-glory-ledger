DROP POLICY IF EXISTS "Admins insert careers" ON public.careers;
DROP POLICY IF EXISTS "Admins update careers" ON public.careers;
DROP POLICY IF EXISTS "Admins delete careers" ON public.careers;
CREATE POLICY "Authenticated users insert careers" ON public.careers FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) IS NOT NULL);
CREATE POLICY "Authenticated users update careers" ON public.careers FOR UPDATE TO authenticated USING ((select auth.uid()) IS NOT NULL) WITH CHECK ((select auth.uid()) IS NOT NULL);
CREATE POLICY "Authenticated users delete careers" ON public.careers FOR DELETE TO authenticated USING ((select auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "Admins insert career seasons" ON public.career_seasons;
DROP POLICY IF EXISTS "Admins update career seasons" ON public.career_seasons;
DROP POLICY IF EXISTS "Admins delete career seasons" ON public.career_seasons;
CREATE POLICY "Authenticated users insert career seasons" ON public.career_seasons FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) IS NOT NULL);
CREATE POLICY "Authenticated users update career seasons" ON public.career_seasons FOR UPDATE TO authenticated USING ((select auth.uid()) IS NOT NULL) WITH CHECK ((select auth.uid()) IS NOT NULL);
CREATE POLICY "Authenticated users delete career seasons" ON public.career_seasons FOR DELETE TO authenticated USING ((select auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "Admins insert career history" ON public.career_history_events;
DROP POLICY IF EXISTS "Admins update career history" ON public.career_history_events;
DROP POLICY IF EXISTS "Admins delete career history" ON public.career_history_events;
CREATE POLICY "Authenticated users insert career history" ON public.career_history_events FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) IS NOT NULL);
CREATE POLICY "Authenticated users update career history" ON public.career_history_events FOR UPDATE TO authenticated USING ((select auth.uid()) IS NOT NULL) WITH CHECK ((select auth.uid()) IS NOT NULL);
CREATE POLICY "Authenticated users delete career history" ON public.career_history_events FOR DELETE TO authenticated USING ((select auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "Admins insert players" ON public.players;
DROP POLICY IF EXISTS "Admins update players" ON public.players;
DROP POLICY IF EXISTS "Admins delete players" ON public.players;
CREATE POLICY "Authenticated users insert players" ON public.players FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) IS NOT NULL);
CREATE POLICY "Authenticated users update players" ON public.players FOR UPDATE TO authenticated USING ((select auth.uid()) IS NOT NULL) WITH CHECK ((select auth.uid()) IS NOT NULL);
CREATE POLICY "Authenticated users delete players" ON public.players FOR DELETE TO authenticated USING ((select auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "Admins insert seasons" ON public.player_seasons;
DROP POLICY IF EXISTS "Admins update seasons" ON public.player_seasons;
DROP POLICY IF EXISTS "Admins delete seasons" ON public.player_seasons;
CREATE POLICY "Authenticated users insert player seasons" ON public.player_seasons FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) IS NOT NULL);
CREATE POLICY "Authenticated users update player seasons" ON public.player_seasons FOR UPDATE TO authenticated USING ((select auth.uid()) IS NOT NULL) WITH CHECK ((select auth.uid()) IS NOT NULL);
CREATE POLICY "Authenticated users delete player seasons" ON public.player_seasons FOR DELETE TO authenticated USING ((select auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "Admins insert titles" ON public.player_titles;
DROP POLICY IF EXISTS "Admins update titles" ON public.player_titles;
DROP POLICY IF EXISTS "Admins delete titles" ON public.player_titles;
CREATE POLICY "Authenticated users insert player titles" ON public.player_titles FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) IS NOT NULL);
CREATE POLICY "Authenticated users update player titles" ON public.player_titles FOR UPDATE TO authenticated USING ((select auth.uid()) IS NOT NULL) WITH CHECK ((select auth.uid()) IS NOT NULL);
CREATE POLICY "Authenticated users delete player titles" ON public.player_titles FOR DELETE TO authenticated USING ((select auth.uid()) IS NOT NULL);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.careers TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.career_seasons TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.career_history_events TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.players TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.player_seasons TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.player_titles TO authenticated;
GRANT ALL ON public.careers TO service_role;
GRANT ALL ON public.career_seasons TO service_role;
GRANT ALL ON public.career_history_events TO service_role;
GRANT ALL ON public.players TO service_role;
GRANT ALL ON public.player_seasons TO service_role;
GRANT ALL ON public.player_titles TO service_role;