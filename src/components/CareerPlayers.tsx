import { useMemo, useState } from "react";

import { buildCareerHistory } from "@/lib/career-history";
import { normalizeHistoricalName } from "@/lib/career-history-data";
import { rivalsAsOf } from "@/lib/career-records";
import { continentalOf } from "@/lib/confederation";
import type { CareerRow } from "@/lib/queries";

const FAMILY = [
  { id: "cr7junior", name: "Cristiano Ronaldo Jr.", debut: 2027 },
  { id: "messijunior", name: "Thiago Messi", debut: 2029 },
  { id: "mateomessi", name: "Mateo Messi", debut: 2032 },
  { id: "ciromessi", name: "Ciro Messi", debut: 2035 },
];

export function CareerPlayers({ career, worldYear }: { career: CareerRow; worldYear: number | null }) {
  const [search, setSearch] = useState("");
  const history = useMemo(
    () => buildCareerHistory(career.career_seasons, career.nationality, career.player_name ?? career.name, worldYear, { seed: career.id, retiredYear: career.retired_year }),
    [career.career_seasons, career.nationality, career.id, career.retired_year, career.player_name, career.name, worldYear],
  );
  const timeline = history.timeline;
  const all = rivalsAsOf(history.rivals, history.horizonYear);
  const query = normalizeHistoricalName(search);
  // Without a search: active players, plus retired ones who won something big.
  const shownRivals = all
    .filter((rival) => query
      ? normalizeHistoricalName(rival.name).includes(query)
      : rival.lastYear >= history.horizonYear || rival.ballonDOr + rival.worldCups + rival.champions > 0)
    .sort((a, b) => b.ballonDOr - a.ballonDOr || b.champions - a.champions || a.name.localeCompare(b.name));

  return (
    <div className="grid gap-6">
      <section className="rounded-lg border border-primary/25 bg-card p-5">
        <h3 className="font-display text-2xl">La nueva generación Messi y Ronaldo</h3>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {FAMILY.map((son) => {
            const data = all.find((rival) => rival.id === son.id);
            const goals = data?.seasons.reduce((sum, season) => sum + season.goals, 0) ?? 0;
            return (
              <li key={son.id} className="rounded-md border border-border p-3 text-sm">
                <p className="font-display text-lg text-gold">{son.name}</p>
                <p className="text-xs text-muted-foreground">
                  {data
                    ? `${data.seasons.length} temporadas · ${goals} goles de club · ${data.ballonDOr} Balones de Oro`
                    : `Debuta en ${son.debut}`}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <input
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Buscar jugador"
        aria-label="Buscar jugador"
        className="w-full max-w-sm rounded-md border border-border bg-card px-3 py-2 text-sm"
      />

          <div className="grid gap-3 sm:grid-cols-2">
            <article className="rounded-md border border-primary/40 bg-primary/5 p-4">
              <h4 className="font-display text-xl text-gold">{career.player_name ?? career.name}</h4>
              <p className="mt-2 text-xs text-primary">Tu jugador · Temporadas seleccionadas</p>
              <dl className="mt-3 grid grid-cols-2 gap-3">
                {[['Balones de Oro', 'balon_oro'], ['Botines europeos', 'botin_oro_europeo'], ['Mundiales', 'mundial'], ['Champions', 'champions']].map(([label, key]) => (
                  <div key={key}><dd className="stat-num text-3xl">{timeline.reduce((total, row) => total + (row.trophyCounts[key ?? ''] ?? 0), 0)}</dd><dt className="text-xs text-muted-foreground">{label}</dt></div>
                ))}
              </dl>
            </article>
            {shownRivals.map((rival) => (
              <article key={rival.id} className="rounded-md border border-border bg-secondary/20 p-4">
                <h4 className="font-display text-xl text-gold">{rival.name}{rival.fictional && <span className="ml-2 text-xs text-muted-foreground">ficticio</span>}</h4>
                <p className="mt-1 text-xs text-primary">
                  {rival.nationality} · Debut {rival.debutYear} · {rival.retired
                    ? `Retirado en ${rival.lastYear} a los ${rival.lastYear - rival.birthYear}`
                    : `${history.horizonYear - rival.birthYear} años en ${history.horizonYear}`}
                </p>
                <dl className="mt-3 grid grid-cols-2 gap-3">
                  <div>
                    <dd className="stat-num text-3xl">{rival.ballonDOr}</dd>
                    <dt className="eyebrow text-[0.55rem] text-muted-foreground">Balones de Oro</dt>
                  </div>
                  <div>
                    <dd className="stat-num text-3xl">{rival.goldenShoes}</dd>
                    <dt className="text-xs text-muted-foreground">Botines europeos</dt>
                  </div>
                  <div>
                    <dd className="stat-num text-3xl">{rival.worldCups}</dd>
                    <dt className="eyebrow text-[0.55rem] text-muted-foreground">Mundiales</dt>
                  </div>
                  <div>
                    <dd className="stat-num text-3xl">{rival.champions}</dd>
                    <dt className="text-xs text-muted-foreground">Champions</dt>
                  </div>
                </dl>
                <p className="mt-3 text-xs leading-5 text-muted-foreground">
                  Balones de Oro: {rival.ballonYears.join(" · ") || "—"}
                  {rival.championsYears.length > 0 && ` · Champions League: ${rival.championsYears.join(" · ")}`}
                  {rival.goldenShoeYears.length > 0 && ` · Botines europeos: ${rival.goldenShoeYears.join(" · ")}`}
                  {rival.worldCupYears.length > 0 && ` · Mundial: ${rival.worldCupYears.join(" · ")}`}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Goles en Mundiales: {rival.worldCupGoals}
                  {continentalOf(rival.nationality) === "eurocopa" && ` · Eurocopa: ${rival.euroGoals}`}
                  {continentalOf(rival.nationality) === "copa_america" && ` · Copa América: ${rival.copaAmericaGoals}`}
                </p>
                {rival.totalGoals !== null && <p className="mt-2 text-xs text-muted-foreground">Goles totales: {rival.totalGoals}</p>}
                <details open={timeline.length === 0} className="mt-3 text-xs text-muted-foreground">
                  <summary className="cursor-pointer text-primary">Trayectoria y minipalmarés</summary>
                  <ol className="mt-2 grid gap-2">
                    {rival.path.map((spell) => (
                      <li key={`${spell.club}-${spell.from}`} className={`rounded-md border p-2 ${spell.comeback ? "border-primary/60" : "border-border/70"}`}>
                        <p className="text-sm text-foreground">
                          {spell.club} · {spell.from}–{spell.to ?? "hoy"}
                          {spell.comeback && <span className="ml-2 rounded bg-primary/15 px-1.5 text-xs text-primary">Regreso</span>}
                        </p>
                        {spell.goals !== null && (
                          <p>{spell.goals} goles de club{spell.realGoals ? " (reales)" : spell.from < 2019 ? " desde 2019" : ""}</p>
                        )}
                        <p>{spell.honours.map((h) => `${h.label} ×${h.years.length} (${h.years.join(", ")})`).join(" · ") || "Sin títulos de club"}</p>
                      </li>
                    ))}
                    {rival.path.length === 0 && <li>Sin temporadas activas</li>}
                  </ol>
                  {rival.seasons.length > 0 && (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-primary">Temporada a temporada desde 2019</summary>
                      <ul className="mt-1 grid gap-0.5">
                        {rival.seasons.map((s) => (
                          <li key={s.year}>{s.year} · {s.age} años · {s.club} · {s.goals} goles · {s.assists} asist.</li>
                        ))}
                      </ul>
                    </details>
                  )}
                  <p className="mt-2 text-primary">Palmarés completo</p>
                  <ul className="mt-2 grid gap-1">
                    {rival.honours.map((honour) => <li key={honour.label}>{honour.label}: {honour.years.length} · {honour.years.join(" · ")}</li>)}
                  </ul>
                </details>
                {rival.note && <p className="mt-2 text-xs leading-5 text-primary">{rival.note}</p>}
              </article>
            ))}
          </div>
    </div>
  );
}
