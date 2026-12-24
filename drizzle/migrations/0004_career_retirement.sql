ALTER TABLE public.careers
  ADD COLUMN retired_year integer CHECK (retired_year BETWEEN 2019 AND 2053),
  ADD COLUMN world_year integer CHECK (world_year BETWEEN 2019 AND 2053),
  ADD CONSTRAINT careers_world_after_retirement
    CHECK (world_year IS NULL OR (retired_year IS NOT NULL AND world_year >= retired_year));
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.guard_career_retirement()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF OLD.retired_year IS NULL THEN
    RETURN NEW;
  END IF;
  -- Undo is allowed only while no spectator year has been played.
  IF NEW.retired_year IS NULL THEN
    IF OLD.world_year IS NOT NULL AND OLD.world_year > OLD.retired_year THEN
      RAISE EXCEPTION 'El retiro ya no se puede deshacer: hay años simulados como espectador';
    END IF;
    NEW.world_year := NULL;
  ELSIF NEW.retired_year <> OLD.retired_year THEN
    RAISE EXCEPTION 'El año de retiro no se puede cambiar';
  ELSIF OLD.world_year IS NOT NULL AND (NEW.world_year IS NULL OR NEW.world_year < OLD.world_year) THEN
    RAISE EXCEPTION 'El mundo no puede retroceder';
  END IF;
  -- These fields feed the simulation, so they freeze with the player.
  IF NEW.retired_year IS NOT NULL
     AND (NEW.nationality IS DISTINCT FROM OLD.nationality OR NEW.player_name IS DISTINCT FROM OLD.player_name) THEN
    RAISE EXCEPTION 'El jugador está retirado: nombre y nacionalidad son definitivos';
  END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER careers_guard_retirement
  BEFORE UPDATE ON public.careers
  FOR EACH ROW EXECUTE FUNCTION public.guard_career_retirement();
--> statement-breakpoint
CREATE OR REPLACE FUNCTION public.guard_retired_seasons()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  -- When a whole career is deleted, the parent row is already gone and the cascade passes.
  IF TG_OP <> 'INSERT' AND EXISTS (SELECT 1 FROM public.careers WHERE id = OLD.career_id AND retired_year IS NOT NULL) THEN
    RAISE EXCEPTION 'El jugador está retirado: sus temporadas son definitivas';
  END IF;
  IF TG_OP <> 'DELETE' AND EXISTS (SELECT 1 FROM public.careers WHERE id = NEW.career_id AND retired_year IS NOT NULL) THEN
    RAISE EXCEPTION 'El jugador está retirado: sus temporadas son definitivas';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END $$;
--> statement-breakpoint
CREATE TRIGGER career_seasons_guard_retired
  BEFORE INSERT OR UPDATE OR DELETE ON public.career_seasons
  FOR EACH ROW EXECUTE FUNCTION public.guard_retired_seasons();
