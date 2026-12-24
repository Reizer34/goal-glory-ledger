import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { computeTotals, countByCategory, countTeamTitles } from "./palmares";

export interface PlayerRow {
  id: string;
  owner_id: string;
  name: string;
  full_name: string | null;
  nationality: string | null;
  position: string | null;
  current_club: string | null;
  birth_year: number | null;
  photo_url: string | null;
}

export const playersQuery = queryOptions({
  queryKey: ["players"],
  queryFn: async () => {
    await supabase.auth.getSession();
    const [players, seasons, titles] = await Promise.all([
      supabase.from("players").select("*").order("name"),
      supabase.from("player_seasons").select("player_id, matches, goals, assists").range(0, 9999),
      supabase.from("player_titles").select("player_id, category").range(0, 9999),
    ]);
    if (players.error) throw players.error;
    if (seasons.error) throw seasons.error;
    if (titles.error) throw titles.error;

    return players.data.map((p) => {
      const ps = seasons.data.filter((s) => s.player_id === p.id);
      const pt = titles.data.filter((t) => t.player_id === p.id);
      return {
        ...(p as PlayerRow),
        totals: computeTotals(ps),
        seasonCount: ps.length,
        counts: countByCategory(pt),
        teamTitles: countTeamTitles(pt),
      };
    });
  },
});

export const playerQuery = (id: string) =>
  queryOptions({
    queryKey: ["player", id],
    queryFn: async () => {
      await supabase.auth.getSession();
      const [player, seasons, titles] = await Promise.all([
        supabase.from("players").select("*").eq("id", id).maybeSingle(),
        supabase.from("player_seasons").select("*").eq("player_id", id),
        supabase.from("player_titles").select("*").eq("player_id", id),
      ]);
      if (player.error) throw player.error;
      if (seasons.error) throw seasons.error;
      if (titles.error) throw titles.error;
      return { player: player.data as PlayerRow | null, seasons: seasons.data, titles: titles.data };
    },
  });

export interface CareerRow {
  id: string;
  owner_id: string;
  name: string;
  player_name: string | null;
  nationality: string | null;
  prologue: string | null;
  description: string | null;
  created_at: string;
  retired_year: number | null;
  world_year: number | null;
  career_seasons: import("./careers").CareerSeason[];
  career_history_events: import("./career-history").CareerHistoryEvent[];
}

export const careersQuery = queryOptions({
  queryKey: ["careers"],
  queryFn: async () => {
    await supabase.auth.getSession();
    const { data, error } = await supabase
      .from("careers")
      .select("id, owner_id, name, player_name, nationality, prologue, description, created_at, retired_year, world_year, career_seasons(*), career_history_events(*)")
      .order("created_at");
    if (error) throw error;
    return data as CareerRow[];
  },
});

export const careerQuery = (id: string) =>
  queryOptions({
    queryKey: ["career", id],
    queryFn: async () => {
      await supabase.auth.getSession();
      const { data, error } = await supabase
        .from("careers")
        .select("id, owner_id, name, player_name, nationality, prologue, description, created_at, retired_year, world_year, career_seasons(*), career_history_events(*)")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data as CareerRow | null;
    },
  });
