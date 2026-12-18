ALTER TABLE public.career_seasons
  ADD COLUMN world_cup_goals integer NOT NULL DEFAULT 0 CHECK (world_cup_goals >= 0),
  ADD COLUMN copa_america_goals integer NOT NULL DEFAULT 0 CHECK (copa_america_goals >= 0);

COMMENT ON COLUMN public.career_seasons.world_cup_goals IS 'Goals scored by the player in World Cup tournaments during this season.';
COMMENT ON COLUMN public.career_seasons.copa_america_goals IS 'Goals scored by the player in Copa América tournaments during this season.';