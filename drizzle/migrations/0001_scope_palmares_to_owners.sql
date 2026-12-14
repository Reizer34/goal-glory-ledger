ALTER TABLE public.careers ADD COLUMN owner_id uuid DEFAULT auth.uid();
ALTER TABLE public.players ADD COLUMN owner_id uuid DEFAULT auth.uid();

DO $$
DECLARE
  sole_user_id uuid;
BEGIN
  IF (SELECT count(*) FROM auth.users) = 1 THEN
    SELECT id INTO sole_user_id FROM auth.users;
    UPDATE public.careers SET owner_id = sole_user_id WHERE owner_id IS NULL;
    UPDATE public.players SET owner_id = sole_user_id WHERE owner_id IS NULL;
  END IF;
END $$;

ALTER TABLE public.careers ALTER COLUMN owner_id SET NOT NULL;
ALTER TABLE public.players ALTER COLUMN owner_id SET NOT NULL;
CREATE INDEX careers_owner_id_idx ON public.careers (owner_id);
CREATE INDEX players_owner_id_idx ON public.players (owner_id);
CREATE INDEX career_seasons_career_id_idx ON public.career_seasons (career_id);
CREATE INDEX career_history_events_career_id_idx ON public.career_history_events (career_id);
CREATE INDEX player_seasons_player_id_idx ON public.player_seasons (player_id);
CREATE INDEX player_titles_player_id_idx ON public.player_titles (player_id);

DROP POLICY IF EXISTS "Anyone can view careers" ON public.careers;
DROP POLICY IF EXISTS "Authenticated users insert careers" ON public.careers;
DROP POLICY IF EXISTS "Authenticated users update careers" ON public.careers;
DROP POLICY IF EXISTS "Authenticated users delete careers" ON public.careers;
CREATE POLICY "Users view own careers" ON public.careers FOR SELECT TO authenticated USING (owner_id = (select auth.uid()));
CREATE POLICY "Users insert own careers" ON public.careers FOR INSERT TO authenticated WITH CHECK (owner_id = (select auth.uid()));
CREATE POLICY "Users update own careers" ON public.careers FOR UPDATE TO authenticated USING (owner_id = (select auth.uid())) WITH CHECK (owner_id = (select auth.uid()));
CREATE POLICY "Users delete own careers" ON public.careers FOR DELETE TO authenticated USING (owner_id = (select auth.uid()));

DROP POLICY IF EXISTS "Anyone can view players" ON public.players;
DROP POLICY IF EXISTS "Authenticated users insert players" ON public.players;
DROP POLICY IF EXISTS "Authenticated users update players" ON public.players;
DROP POLICY IF EXISTS "Authenticated users delete players" ON public.players;
CREATE POLICY "Users view own players" ON public.players FOR SELECT TO authenticated USING (owner_id = (select auth.uid()));
CREATE POLICY "Users insert own players" ON public.players FOR INSERT TO authenticated WITH CHECK (owner_id = (select auth.uid()));
CREATE POLICY "Users update own players" ON public.players FOR UPDATE TO authenticated USING (owner_id = (select auth.uid())) WITH CHECK (owner_id = (select auth.uid()));
CREATE POLICY "Users delete own players" ON public.players FOR DELETE TO authenticated USING (owner_id = (select auth.uid()));

DROP POLICY IF EXISTS "Anyone can view career seasons" ON public.career_seasons;
DROP POLICY IF EXISTS "Authenticated users insert career seasons" ON public.career_seasons;
DROP POLICY IF EXISTS "Authenticated users update career seasons" ON public.career_seasons;
DROP POLICY IF EXISTS "Authenticated users delete career seasons" ON public.career_seasons;
CREATE POLICY "Users view own career seasons" ON public.career_seasons FOR SELECT TO authenticated USING (career_id IN (SELECT id FROM public.careers WHERE owner_id = (select auth.uid())));
CREATE POLICY "Users insert own career seasons" ON public.career_seasons FOR INSERT TO authenticated WITH CHECK (career_id IN (SELECT id FROM public.careers WHERE owner_id = (select auth.uid())));
CREATE POLICY "Users update own career seasons" ON public.career_seasons FOR UPDATE TO authenticated USING (career_id IN (SELECT id FROM public.careers WHERE owner_id = (select auth.uid()))) WITH CHECK (career_id IN (SELECT id FROM public.careers WHERE owner_id = (select auth.uid())));
CREATE POLICY "Users delete own career seasons" ON public.career_seasons FOR DELETE TO authenticated USING (career_id IN (SELECT id FROM public.careers WHERE owner_id = (select auth.uid())));

DROP POLICY IF EXISTS "Anyone can view career history" ON public.career_history_events;
DROP POLICY IF EXISTS "Authenticated users insert career history" ON public.career_history_events;
DROP POLICY IF EXISTS "Authenticated users update career history" ON public.career_history_events;
DROP POLICY IF EXISTS "Authenticated users delete career history" ON public.career_history_events;
CREATE POLICY "Users view own career history" ON public.career_history_events FOR SELECT TO authenticated USING (career_id IN (SELECT id FROM public.careers WHERE owner_id = (select auth.uid())));
CREATE POLICY "Users insert own career history" ON public.career_history_events FOR INSERT TO authenticated WITH CHECK (career_id IN (SELECT id FROM public.careers WHERE owner_id = (select auth.uid())));
CREATE POLICY "Users update own career history" ON public.career_history_events FOR UPDATE TO authenticated USING (career_id IN (SELECT id FROM public.careers WHERE owner_id = (select auth.uid()))) WITH CHECK (career_id IN (SELECT id FROM public.careers WHERE owner_id = (select auth.uid())));
CREATE POLICY "Users delete own career history" ON public.career_history_events FOR DELETE TO authenticated USING (career_id IN (SELECT id FROM public.careers WHERE owner_id = (select auth.uid())));

DROP POLICY IF EXISTS "Anyone can view seasons" ON public.player_seasons;
DROP POLICY IF EXISTS "Authenticated users insert player seasons" ON public.player_seasons;
DROP POLICY IF EXISTS "Authenticated users update player seasons" ON public.player_seasons;
DROP POLICY IF EXISTS "Authenticated users delete player seasons" ON public.player_seasons;
CREATE POLICY "Users view own player seasons" ON public.player_seasons FOR SELECT TO authenticated USING (player_id IN (SELECT id FROM public.players WHERE owner_id = (select auth.uid())));
CREATE POLICY "Users insert own player seasons" ON public.player_seasons FOR INSERT TO authenticated WITH CHECK (player_id IN (SELECT id FROM public.players WHERE owner_id = (select auth.uid())));
CREATE POLICY "Users update own player seasons" ON public.player_seasons FOR UPDATE TO authenticated USING (player_id IN (SELECT id FROM public.players WHERE owner_id = (select auth.uid()))) WITH CHECK (player_id IN (SELECT id FROM public.players WHERE owner_id = (select auth.uid())));
CREATE POLICY "Users delete own player seasons" ON public.player_seasons FOR DELETE TO authenticated USING (player_id IN (SELECT id FROM public.players WHERE owner_id = (select auth.uid())));

DROP POLICY IF EXISTS "Anyone can view titles" ON public.player_titles;
DROP POLICY IF EXISTS "Authenticated users insert player titles" ON public.player_titles;
DROP POLICY IF EXISTS "Authenticated users update player titles" ON public.player_titles;
DROP POLICY IF EXISTS "Authenticated users delete player titles" ON public.player_titles;
CREATE POLICY "Users view own player titles" ON public.player_titles FOR SELECT TO authenticated USING (player_id IN (SELECT id FROM public.players WHERE owner_id = (select auth.uid())));
CREATE POLICY "Users insert own player titles" ON public.player_titles FOR INSERT TO authenticated WITH CHECK (player_id IN (SELECT id FROM public.players WHERE owner_id = (select auth.uid())));
CREATE POLICY "Users update own player titles" ON public.player_titles FOR UPDATE TO authenticated USING (player_id IN (SELECT id FROM public.players WHERE owner_id = (select auth.uid()))) WITH CHECK (player_id IN (SELECT id FROM public.players WHERE owner_id = (select auth.uid())));
CREATE POLICY "Users delete own player titles" ON public.player_titles FOR DELETE TO authenticated USING (player_id IN (SELECT id FROM public.players WHERE owner_id = (select auth.uid())));

REVOKE SELECT ON public.careers FROM anon;
REVOKE SELECT ON public.players FROM anon;
REVOKE SELECT ON public.career_seasons FROM anon;
REVOKE SELECT ON public.career_history_events FROM anon;
REVOKE SELECT ON public.player_seasons FROM anon;
REVOKE SELECT ON public.player_titles FROM anon;