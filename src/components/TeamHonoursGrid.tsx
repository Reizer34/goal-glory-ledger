import { Flag, Landmark, Trophy } from "lucide-react";

import type { TeamHonours } from "@/lib/career-team-honours";

function TeamCard({ team }: { team: TeamHonours }) {
  const quick = [...team.honours].sort((a, b) => b.total - a.total || a.label.localeCompare(b.label)).slice(0, 4);
  return (
    <article className="rounded-lg border border-border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="truncate font-display text-2xl text-gold">{team.name}</h4>
          <p className="mt-1 text-xs text-muted-foreground">{team.kind === "club" ? "Club" : "Selección"} · Base real a 2018 + esta carrera</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="stat-num text-3xl text-gold">{team.totalTitles}</p>
          <p className="eyebrow text-[0.52rem] text-muted-foreground">Títulos</p>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-2">
        {quick.map((honour) => (
          <div key={honour.trophyKey} className="rounded-md bg-secondary/30 p-2">
            <dd className="stat-num text-xl">{honour.total}</dd>
            <dt className="text-xs leading-4 text-muted-foreground">{honour.label}</dt>
          </div>
        ))}
      </dl>
      <details className="mt-4 border-t border-border pt-3 text-xs text-muted-foreground">
        <summary className="cursor-pointer font-medium text-primary">Palmarés histórico completo</summary>
        {!team.hasHistoricalBaseline && (
          <p className="mt-3 leading-5 text-primary">No hay base de 2018 cargada para este equipo; el detalle muestra sus títulos de esta carrera.</p>
        )}
        <ul className="mt-3 grid gap-2">
          {team.honours.map((honour) => (
            <li key={honour.trophyKey} className="leading-5">
              <strong className="font-medium text-foreground">{honour.label}: {honour.total}</strong>
              <br />Base a 2018: {honour.historicalCount}. Esta carrera: {honour.careerYears.length > 0 ? honour.careerYears.join(" · ") : "sin títulos"}.
            </li>
          ))}
        </ul>
      </details>
    </article>
  );
}

export function TeamHonoursGrid({ clubs, countries }: { clubs: TeamHonours[]; countries: TeamHonours[] }) {
  return (
    <section aria-labelledby="team-honours-title" className="mt-6 rounded-lg border border-primary/25 bg-secondary/10 p-5">
      <div className="flex items-start gap-3">
        <Landmark className="mt-1 size-5 shrink-0 text-primary" />
        <div>
          <h3 id="team-honours-title" className="font-display text-2xl">Palmarés de clubes y países</h3>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">Competiciones del catálogo. Cada nueva conquista se suma al total histórico y conserva su año.</p>
        </div>
      </div>
      {clubs.length > 0 && (
        <section aria-labelledby="club-honours-title" className="mt-5">
          <h4 id="club-honours-title" className="flex items-center gap-2 font-display text-xl"><Trophy className="size-4 text-primary" /> Clubes · minipalmarés</h4>
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{clubs.map((team) => <TeamCard key={team.id} team={team} />)}</div>
        </section>
      )}
      {countries.length > 0 && (
        <section aria-labelledby="country-honours-title" className="mt-6">
          <h4 id="country-honours-title" className="flex items-center gap-2 font-display text-xl"><Flag className="size-4 text-primary" /> Países · minipalmarés</h4>
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">{countries.map((team) => <TeamCard key={team.id} team={team} />)}</div>
        </section>
      )}
    </section>
  );
}
