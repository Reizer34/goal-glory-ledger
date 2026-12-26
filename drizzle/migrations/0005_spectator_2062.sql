ALTER TABLE public.careers
  DROP CONSTRAINT IF EXISTS careers_retired_year_check,
  DROP CONSTRAINT IF EXISTS careers_world_year_check,
  ADD CONSTRAINT careers_retired_year_check CHECK (retired_year BETWEEN 2019 AND 2062),
  ADD CONSTRAINT careers_world_year_check CHECK (world_year BETWEEN 2019 AND 2062);
