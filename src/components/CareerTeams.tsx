import { useMemo, useState } from "react";

import { TeamHonoursGrid } from "@/components/TeamHonoursGrid";
import { buildCareerHistory } from "@/lib/career-history";
import { normalizeHistoricalName } from "@/lib/career-history-data";
import { allTeamHonours, clubCareers } from "@/lib/career-rankings";
import { TROPHIES, buildSeasonRows } from "@/lib/careers";
import type { CareerRow } from "@/lib/queries";

const trophyList = (titles: Record<string, number>) =>
  TROPHIES.filter((t) => titles[t.key])
    .map((t) => `${t.label}${(titles[t.key] ?? 0) > 1 ? ` ×${titles[t.key]}` : ""}`)
    .join(" · ") || "Sin títulos";

export function CareerTeams({ career, worldYear }: { career: CareerRow; worldYear: number | null }) {
  const [search, setSearch] = useState("");
  const history = useMemo(
    () => buildCareerHistory(career.career_seasons, career.nationality, career.player_name ?? career.name, worldYear, { seed: career.id, retiredYear: career.retired_year }),
    [career.career_seasons, career.nationality, career.id, career.retired_year, career.player_name, career.name, worldYear],
  );
  const mine = clubCareers(buildSeasonRows(career.career_seasons));
  const honours = allTeamHonours(
    history.newsEvents,
    mine.map((club) => club.name),
    career.nationality ? [career.nationality] : [],
  );
  const query = normalizeHistoricalName(search);
  const match = (team: { name: string }) => normalizeHistoricalName(team.name).includes(query);
  const myClubs = new Set(mine.map((club) => club.key));
  const clubs = query
    ? honours.clubs.filter(match)
    : honours.clubs.filter((team, index) => index < 30 || myClubs.has(team.id));

  return (
    <div className="grid gap-8">
      <section>
        <h3 className="font-display text-2xl">Tus etapas por club</h3>
        {mine.length === 0 && <p className="mt-2 text-sm text-muted-foreground">Aún no hay clubes registrados.</p>}
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {mine.map((club) => (
            <article key={club.key} className="rounded-lg border border-border bg-card p-4">
              <h4 className="font-display text-xl text-gold">{club.name}</h4>
              <p className="mt-1 text-xs text-primary">
                Total: {club.total.matches} PJ · {club.total.goals} goles · {club.total.assists} asist.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{trophyList(club.total.titles)}</p>
              <ol className="mt-3 grid gap-2">
                {club.spells.map((spell, index) => (
                  <li key={spell.from} className="rounded-md border border-border/70 p-2 text-sm">
                    <p>
                      {index === 0 ? "1ª etapa" : `${index + 1}ª etapa (regreso)`} · {spell.from}
                      {spell.to !== spell.from && `–${spell.to}`}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {spell.matches} PJ · {spell.goals} goles · {spell.assists} asist.
                    </p>
                    <p className="text-xs text-muted-foreground">{trophyList(spell.titles)}</p>
                  </li>
                ))}
              </ol>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-3">
        <h3 className="font-display text-2xl">Palmarés de cada equipo</h3>
        <p className="text-sm text-muted-foreground">Base real hasta 2018 más todo lo ganado desde 2019. Se muestran los 30 clubes con más títulos y los tuyos; usa el buscador para ver cualquier otro.</p>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar equipo o selección"
          aria-label="Buscar equipo o selección"
          className="w-full max-w-sm rounded-md border border-border bg-card px-3 py-2 text-sm"
        />
        <TeamHonoursGrid clubs={clubs} countries={honours.countries.filter(match)} />
      </section>
    </div>
  );
}
