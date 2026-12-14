import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Check, Crown, Plus, Scale } from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { z } from "zod";

import { CareerFormDialog } from "@/components/CareerFormDialog";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useAuth } from "@/hooks/useAuth";
import {
  COMPARE_METRICS,
  MAX_SEASONS,
  buildSeasonRows,
  compareCareers,
  summarizeCareer,
  type SeasonRow,
} from "@/lib/careers";
import { careersQuery } from "@/lib/queries";

const searchSchema = z.object({ c: z.string().optional() });

export const Route = createFileRoute("/carreras/")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Comparador de carreras — ¿Cuál fue mejor? | El Palmarés" },
      {
        name: "description",
        content: "Compara distintas carreras de un jugador en hasta 35 temporadas: goles, asistencias, Champions, Mundiales, Balones de Oro y total de trofeos.",
      },
      { property: "og:title", content: "Comparador de carreras" },
      { property: "og:description", content: "Pon frente a frente las carreras de un jugador y descubre cuál fue la mejor." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(careersQuery),
  component: ComparatorPage,
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-6xl px-4 py-24 text-center text-muted-foreground">
      No se pudieron cargar las carreras. {(error as Error).message}
    </div>
  ),
});

type ChartMetric = "goalsTotal" | "assistsTotal" | "palmares" | "totalTrophies";
const CHART_LABELS: Record<ChartMetric, string> = {
  goalsTotal: "Goles",
  assistsTotal: "Asistencias",
  palmares: "Palmarés",
  totalTrophies: "Total trofeos",
};

const SCORE_PILLARS = [
  { key: "nationalTeam", label: "Selección" },
  { key: "internationalClubs", label: "Clubes internacionales" },
  { key: "local", label: "Ligas y copas locales" },
  { key: "individualAndStats", label: "Premios + G+A" },
] as const;

function ComparatorPage() {
  const { data: careers } = useSuspenseQuery(careersQuery);
  const { c } = Route.useSearch();
  const navigate = useNavigate({ from: "/carreras/" });
  const { isAdmin } = useAuth();
  const [chartMetric, setChartMetric] = useState<ChartMetric>("goalsTotal");

  const enriched = useMemo(
    () =>
      careers.map((k) => ({
        ...k,
        summary: summarizeCareer(k.career_seasons),
        rows: buildSeasonRows(k.career_seasons),
      })),
    [careers],
  );

  const selectedIds = useMemo(() => {
    const valid = new Set(careers.map((k) => k.id));
    if (c === undefined) return careers.slice(0, 4).map((k) => k.id);
    return c.split(",").filter((id) => valid.has(id));
  }, [c, careers]);

  const toggle = (id: string) => {
    const next = selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id];
    navigate({ search: { c: next.join(",") }, replace: true, resetScroll: false });
  };

  const selected = enriched.filter((k) => selectedIds.includes(k.id));
  const result = compareCareers(selected.map((k) => ({ id: k.id, summary: k.summary })));
  const best = selected.find((k) => k.id === result.best);
  const overall = compareCareers(enriched.map((k) => ({ id: k.id, summary: k.summary })));
  const ranked = overall.ranking.map((id) => enriched.find((k) => k.id === id)).filter((k) => k !== undefined);
  const scored = selected.filter((k) => (result.scores[k.id]?.total ?? 0) > 0).length;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <p className="eyebrow text-primary">Cara a cara</p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-6xl leading-[0.9] md:text-7xl">
          Comparador de <span className="text-gold">carreras</span>
        </h1>
        {isAdmin && (
          <CareerFormDialog
            trigger={
              <Button>
                <Plus /> Nueva carrera
              </Button>
            }
            onSaved={(id) => navigate({ to: "/carreras/$careerId", params: { careerId: id } })}
          />
        )}
      </div>
      <p className="mt-3 max-w-2xl text-muted-foreground">
        Hasta {MAX_SEASONS} temporadas por carrera. El puntaje combina selección, títulos internacionales,
        ligas locales, premios individuales, estadísticas y eficiencia.
      </p>

      <details className="mt-6 rounded-lg border border-border bg-card p-4">
        <summary className="cursor-pointer font-display text-2xl">Guía rápida: cómo crear tu historia</summary>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3">
          <li className="rounded-md bg-secondary/40 p-4">
            <span className="stat-num text-2xl text-gold">01</span>
            <h2 className="mt-1 font-display text-xl">Escribe el prólogo</h2>
            <p className="mt-1 text-sm text-muted-foreground">En Editar, agrega la nacionalidad y los hechos reales hasta 2018.</p>
          </li>
          <li className="rounded-md bg-secondary/40 p-4">
            <span className="stat-num text-2xl text-gold">02</span>
            <h2 className="mt-1 font-display text-xl">Crea la nueva historia</h2>
            <p className="mt-1 text-sm text-muted-foreground">Desde 2019, carga cada temporada con club, edad, estadísticas y trofeos.</p>
          </li>
          <li className="rounded-md bg-secondary/40 p-4">
            <span className="stat-num text-2xl text-gold">03</span>
            <h2 className="mt-1 font-display text-xl">Revisa y compara</h2>
            <p className="mt-1 text-sm text-muted-foreground">Historia reúne clubes y primeras conquistas; el ranking se actualiza al guardar.</p>
          </li>
        </ol>
        <p className="mt-4 text-xs text-muted-foreground">Todo lo posterior a 2018 pertenece a tu línea temporal alternativa, no a la historia real.</p>
      </details>

      {ranked.length > 0 && (
        <section className="mt-8 overflow-hidden rounded-lg border border-border bg-card">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-3xl">Ranking histórico</h2>
            <p className="mt-1 text-xs text-muted-foreground">Se reordena automáticamente al guardar cualquier carrera.</p>
          </div>
          <ol>
            {ranked.map((k, i) => {
              const score = overall.scores[k.id];
              return (
                <li key={k.id} className="border-b border-border/60 px-4 py-4 last:border-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className={`stat-num w-8 text-2xl ${i === 0 ? "text-gold" : "text-muted-foreground"}`}>#{i + 1}</span>
                    <Link
                      to="/carreras/$careerId"
                      params={{ careerId: k.id }}
                      className="min-w-0 flex-1 truncate font-display text-xl hover:text-primary"
                    >
                      {k.name}
                    </Link>
                    {i === 0 && <Crown className="size-4 text-primary" />}
                    <div className="ml-auto text-right">
                      <p className="stat-num text-xl text-gold">{(score?.total ?? 0).toFixed(1)} pts</p>
                      <p className="text-xs text-muted-foreground">
                        {(score?.contributionsPerMatch ?? 0).toFixed(2)} G+A/P · {k.summary.totalTrophies} títulos
                      </p>
                    </div>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {SCORE_PILLARS.map((pillar) => (
                      <div key={pillar.key} className="rounded-md bg-secondary/40 px-3 py-2">
                        <dt className="eyebrow text-[0.55rem] text-muted-foreground">{pillar.label}</dt>
                        <dd className="stat-num mt-1 text-sm">{(score?.[pillar.key] ?? 0).toFixed(1)} pts</dd>
                      </div>
                    ))}
                  </dl>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {careers.length === 0 ? (
        <div className="mt-10 rounded-lg border border-dashed border-border py-16 text-center text-muted-foreground">
          {isAdmin ? "Crea la primera carrera para empezar a comparar." : "Todavía no hay carreras cargadas."}
        </div>
      ) : (
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {enriched.map((k) => {
            const on = selectedIds.includes(k.id);
            return (
              <li
                key={k.id}
                className={`surface-card relative rounded-lg border p-4 transition ${
                  on ? "border-primary/70 shadow-gold" : "border-border"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    {k.player_name && <p className="eyebrow truncate text-[0.65rem] text-primary">{k.player_name}</p>}
                    <Link
                      to="/carreras/$careerId"
                      params={{ careerId: k.id }}
                      className="block truncate font-display text-3xl leading-none hover:text-primary"
                    >
                      {k.name}
                    </Link>
                    <p className="eyebrow mt-1 text-[0.6rem] text-muted-foreground">
                      {k.rows.length}/{MAX_SEASONS} temporadas
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={on ? "default" : "outline"}
                    onClick={() => toggle(k.id)}
                    aria-pressed={on}
                  >
                    {on ? <Check /> : <Scale />} {on ? "Comparando" : "Comparar"}
                  </Button>
                </div>
                <dl className="mt-4 grid grid-cols-4 gap-2 border-t border-border/70 pt-3 text-center">
                  <MiniStat label="Goles" value={k.summary.goals + k.summary.nt_goals} />
                  <MiniStat label="Asist." value={k.summary.assists + k.summary.nt_assists} />
                  <MiniStat label="Palmarés" value={k.summary.palmares} />
                  <MiniStat label="Trofeos" value={k.summary.totalTrophies} gold />
                </dl>
              </li>
            );
          })}
        </ul>
      )}

      {careers.length > 0 && selected.length < 2 && (
        <p className="mt-10 rounded-lg border border-dashed border-border py-10 text-center text-muted-foreground">
          Elige al menos dos carreras para compararlas.
        </p>
      )}

      {selected.length >= 2 && (
        <>
          <section className="mt-12 overflow-hidden rounded-lg border border-primary/40 bg-card">
            <div className="flex flex-wrap items-center gap-4 border-b border-border px-5 py-5">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-gold text-primary-foreground">
                <Crown className="size-6" />
              </span>
              <div>
                <p className="eyebrow text-muted-foreground">Mejor carrera</p>
                {best ? (
                  <p className="font-display text-4xl leading-none">
                    <span className="text-gold">{best.name}</span>
                  </p>
                ) : (
                  <p className="font-display text-4xl leading-none text-muted-foreground">
                    {scored === 0 ? "Sin datos todavía" : "Empate"}
                  </p>
                )}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-px bg-border sm:grid-cols-4">
              {selected.map((k) => (
                <div key={k.id} className="bg-card px-4 py-3">
                  <p className="truncate text-sm">{k.name}</p>
                  <p className="stat-num text-3xl">
                    <span className={k.id === result.best ? "text-gold" : ""}>{(result.scores[k.id]?.total ?? 0).toFixed(1)}</span>
                    <span className="text-base text-muted-foreground"> pts</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {(result.scores[k.id]?.contributionsPerMatch ?? 0).toFixed(2)} G+A/P · {k.summary.totalTrophies} títulos
                  </p>
                  <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1">
                    {SCORE_PILLARS.map((pillar) => (
                      <p key={pillar.key} className="text-[0.65rem] text-muted-foreground">
                        {pillar.label}: <span className="stat-num text-foreground">{(result.scores[k.id]?.[pillar.key] ?? 0).toFixed(1)}</span>
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-8">
            <h2 className="mb-3 text-3xl">Rendimiento por temporada</h2>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead className="bg-secondary"><tr>
                  <th className="px-3 py-3 text-left">Rendimiento</th>
                  {selected.map((k) => <th key={k.id} className="min-w-28 px-3 py-3 text-right">{k.name}</th>)}
                </tr></thead>
                <tbody>
                  {([
                    ["playedSeasons", "Temporadas con datos"],
                    ["goalsPerSeason", "Goles / temporada"],
                    ["assistsPerSeason", "Asistencias / temporada"],
                    ["titlesPerSeason", "Palmarés / temporada"],
                    ["awardsPerSeason", "Premios individuales / temporada"],
                    ["contributionsPerMatch", "Goles + asistencias / partido"],
                    ["peakContributions", "Mejor temporada · goles + asistencias"],
                    ["titleSeasonRatio", "Temporadas con títulos"],
                  ] as const).map(([key, label]) => (
                    <tr key={key} className="border-t border-border">
                      <td className="px-3 py-2">{label}</td>
                      {selected.map((k) => <td key={k.id} className="stat-num px-3 py-2 text-right">
                        {key === "titleSeasonRatio" ? `${(k.summary.performance[key] * 100).toFixed(0)}%` : k.summary.performance[key].toFixed(key === "playedSeasons" || key === "peakContributions" ? 0 : 2)}
                      </td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="mt-8">
            <h2 className="mb-3 text-3xl">Categoría por categoría</h2>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead className="bg-secondary/60">
                  <tr>
                    <th className="sticky left-0 z-10 bg-secondary px-3 py-3 text-left eyebrow text-[0.62rem] text-muted-foreground">
                      Categoría
                    </th>
                    {selected.map((k) => (
                      <th key={k.id} className="min-w-28 px-3 py-3 text-right font-display text-lg font-normal">
                        {k.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {COMPARE_METRICS.map((m, i) => {
                    const newSection = i === 0 || COMPARE_METRICS[i - 1]?.section !== m.section;
                    const leaders = result.leaders[m.key] ?? [];
                    return (
                      <Fragment key={m.key}>
                        {newSection && (
                          <tr className="border-t border-border bg-secondary/30">
                            <td
                              colSpan={selected.length + 1}
                              className="eyebrow px-3 py-2 text-[0.62rem] text-primary"
                            >
                              {m.section}
                            </td>
                          </tr>
                        )}
                        <tr className="border-t border-border/60">
                          <td className="sticky left-0 z-10 whitespace-nowrap bg-background px-3 py-2">{m.label}</td>
                          {selected.map((k) => {
                            const v = m.get(k.summary);
                            const lead = leaders.includes(k.id);
                            const solo = lead && leaders.length === 1;
                            return (
                              <td
                                key={k.id}
                                className={`stat-num px-3 py-2 text-right text-base ${
                                  solo ? "bg-primary/10" : ""
                                } ${v === 0 ? "text-muted-foreground/40" : ""}`}
                              >
                                <span className={solo ? "text-gold text-lg" : ""}>{v}</span>
                                {solo && <Crown className="ml-1 inline size-3.5 text-primary" />}
                              </td>
                            );
                          })}
                        </tr>
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="mt-10">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-3xl">Temporada a temporada</h2>
              <ToggleGroup
                type="single"
                value={chartMetric}
                onValueChange={(v) => v && setChartMetric(v as ChartMetric)}
                variant="outline"
                size="sm"
              >
                {(Object.keys(CHART_LABELS) as ChartMetric[]).map((k) => (
                  <ToggleGroupItem key={k} value={k}>
                    {CHART_LABELS[k]}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            <ProgressChart careers={selected} metric={chartMetric} />
          </section>
        </>
      )}
    </main>
  );
}

function ProgressChart({
  careers,
  metric,
}: {
  careers: { id: string; name: string; rows: SeasonRow[] }[];
  metric: ChartMetric;
}) {
  const maxSeason = Math.max(1, ...careers.flatMap((k) => k.rows.map((r) => r.season_number)));
  const config = Object.fromEntries(
    careers.map((k, i) => [`c${i}`, { label: k.name, color: `var(--chart-${(i % 5) + 1})` }]),
  );
  const data = Array.from({ length: maxSeason }, (_, idx) => {
    const n = idx + 1;
    const point: Record<string, number | undefined> = { season: n };
    careers.forEach((k, i) => {
      const lastNum = k.rows.at(-1)?.season_number ?? 0;
      const row = [...k.rows].reverse().find((r) => r.season_number <= n);
      point[`c${i}`] = n <= lastNum ? (row?.[metric] ?? 0) : undefined;
    });
    return point;
  });

  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <p className="eyebrow mb-2 text-[0.62rem] text-muted-foreground">{CHART_LABELS[metric]} acumulados</p>
      <ChartContainer config={config} className="aspect-auto h-72 w-full">
        <LineChart data={data} margin={{ left: 0, right: 12, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="season" tickLine={false} axisLine={false} tickFormatter={(v) => `T${v}`} />
          <YAxis tickLine={false} axisLine={false} width={36} allowDecimals={false} />
          <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => `Temporada ${p?.[0]?.payload?.season ?? ""}`} />} />
          <ChartLegend content={<ChartLegendContent />} />
          {careers.map((_, i) => (
            <Line
              key={i}
              dataKey={`c${i}`}
              type="monotone"
              stroke={`var(--color-c${i})`}
              strokeWidth={2.5}
              dot={false}
              connectNulls={false}
            />
          ))}
        </LineChart>
      </ChartContainer>
    </div>
  );
}

function MiniStat({ label, value, gold }: { label: string; value: number; gold?: boolean }) {
  return (
    <div>
      <dd className={`stat-num text-xl ${gold && value > 0 ? "text-gold" : ""}`}>{value}</dd>
      <dt className="eyebrow text-[0.55rem] text-muted-foreground">{label}</dt>
    </div>
  );
}
