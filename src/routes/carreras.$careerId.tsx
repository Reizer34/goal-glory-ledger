import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { CareerFormDialog } from "@/components/CareerFormDialog";
import { CareerHistory } from "@/components/CareerHistory";
import { CareerPlayers } from "@/components/CareerPlayers";
import { CareerRankings } from "@/components/CareerRankings";
import { CareerRetirement } from "@/components/CareerRetirement";
import { CareerSpectator } from "@/components/CareerSpectator";
import { CareerTeams } from "@/components/CareerTeams";
import { CareerSeasonDialog } from "@/components/CareerSeasonDialog";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import {
  MAX_SEASONS,
  displayTrophyCount,
  TROPHIES,
  buildSeasonRows,
  seasonTitle,
  summarizeCareer,
  trophiesByCountry,
  type SeasonRow,
  type TrophyGroup,
} from "@/lib/careers";
import { canManageOwnedContent } from "@/lib/permissions";
import { careerQuery } from "@/lib/queries";

export const Route = createFileRoute("/carreras/$careerId")({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(careerQuery(params.careerId));
    return data ? { name: data.name, player: data.player_name } : null;
  },
  head: ({ loaderData }) => {
    const name = loaderData?.name ?? "Carrera";
    const title = loaderData?.player ? `${loaderData.player} · ${name}` : name;
    const desc = `Goles, asistencias y trofeos temporada por temporada de ${title}.`;
    return {
      meta: [
        { title: `${title} — Comparador de carreras | El Palmarés` },
        { name: "description", content: desc },
        { property: "og:title", content: `${title} — Carrera` },
        { property: "og:description", content: desc },
        { property: "og:type", content: "article" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: CareerPage,
  notFoundComponent: () => (
    <div className="mx-auto max-w-6xl px-4 py-24 text-center">
      <h1 className="text-5xl">Carrera no encontrada</h1>
      <Link to="/carreras" className="mt-4 inline-block text-primary underline-offset-4 hover:underline">
        Volver al comparador
      </Link>
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-6xl px-4 py-24 text-center text-muted-foreground">
      No se pudo cargar la carrera. {(error as Error).message}
    </div>
  ),
});

const trophyMeta = new Map(TROPHIES.map((t) => [t.key, t]));

function TrophyBadges({ row, groups }: { row: SeasonRow; groups: TrophyGroup[] }) {
  const items = TROPHIES.filter((t) => !t.hidden && groups.includes(t.group) && displayTrophyCount(row.trophyCounts, t.key) > 0);
  if (items.length === 0) return <span className="text-muted-foreground/50">—</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {items.map((t) => {
        const n = displayTrophyCount(row.trophyCounts, t.key);
        return (
          <Badge
            key={t.key}
            variant={trophyMeta.get(t.key)?.group === "individual" ? "default" : "secondary"}
            className="whitespace-nowrap font-normal"
          >
            {t.label}
            {n > 1 && <span className="stat-num ml-1">×{n}</span>}
          </Badge>
        );
      })}
    </div>
  );
}

function CareerPage() {
  const { careerId } = Route.useParams();
  const { data: career, isFetching } = useSuspenseQuery(careerQuery(careerId));
  const { session } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [upTo, setUpTo] = useState<number | null>(null);
  if (!career) {
    if (isFetching) return <main className="mx-auto max-w-6xl px-4 py-24 text-muted-foreground">Cargando carrera…</main>;
    throw notFound();
  }

  const isAdmin = canManageOwnedContent(session, career.owner_id);
  const allRows = buildSeasonRows(career.career_seasons);
  const maxNum = allRows.at(-1)?.season_number ?? 0;
  const limit = upTo === null ? maxNum : Math.min(upTo, maxNum);
  const viewSeasons = career.career_seasons.filter((s) => s.season_number <= limit);
  const rows = buildSeasonRows(viewSeasons);
  const sum = summarizeCareer(viewSeasons);
  const used = allRows.map((r) => r.season_number);
  const rewound = limit < maxNum;
  const retired = career.retired_year !== null;
  // Seasons are read-only once retired (the database enforces it too).
  const canEditSeasons = isAdmin && !retired;

  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["career", careerId] }),
      qc.invalidateQueries({ queryKey: ["careers"] }),
    ]);

  async function deleteSeason(id: string) {
    const { error } = await supabase.from("career_seasons").delete().eq("id", id);
    if (error) { toast.error("No se pudo eliminar"); return; }
    toast.success("Temporada eliminada");
    await refresh();
  }

  async function deleteCareer() {
    const { error } = await supabase.from("careers").delete().eq("id", careerId);
    if (error) { toast.error("No se pudo eliminar la carrera"); return; }
    toast.success("Carrera eliminada");
    qc.removeQueries({ queryKey: ["career", careerId] });
    await qc.invalidateQueries({ queryKey: ["careers"] });
    navigate({ to: "/carreras" });
  }

  const summary = [
    { label: "Partidos", value: sum.matches },
    { label: "Goles", value: sum.goals },
    { label: "Asistencias", value: sum.assists },
    { label: "Palmarés", value: sum.palmares, gold: true },
    { label: "Individuales", value: sum.individual, gold: true },
    { label: "Total trofeos", value: sum.totalTrophies, gold: true },
  ];

  const addButton = canEditSeasons && used.length < MAX_SEASONS && (
    <CareerSeasonDialog
      careerId={careerId}
      nationality={career.nationality}
      usedNumbers={used}
      seasons={career.career_seasons}
      trigger={
        <Button size="sm">
          <Plus /> Agregar temporada
        </Button>
      }
    />
  );

  const rowActions = (r: SeasonRow) =>
    canEditSeasons && (
      <td className="px-2 py-2">
        <div className="flex justify-end">
          <CareerSeasonDialog
            careerId={careerId}
            nationality={career.nationality}
            season={r}
            usedNumbers={used}
            trigger={
              <Button variant="ghost" size="icon" aria-label={`Editar temporada ${r.season_number}`}>
                <Pencil />
              </Button>
            }
          />
          <ConfirmDelete
            title={`¿Eliminar la temporada ${r.season_number}?`}
            onConfirm={() => deleteSeason(r.id)}
            trigger={
              <Button variant="ghost" size="icon" aria-label={`Eliminar temporada ${r.season_number}`}>
                <Trash2 />
              </Button>
            }
          />
        </div>
      </td>
    );

  const th = "px-3 py-3 text-right whitespace-nowrap";
  const td = "stat-num px-3 py-2 text-right text-base";
  const last = rows.at(-1);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <Link to="/carreras" className="eyebrow inline-flex items-center gap-1 text-muted-foreground hover:text-primary">
        <ArrowLeft className="size-3.5" /> Comparador de carreras
      </Link>

      <header className="mt-6 flex flex-wrap items-end justify-between gap-6">
        <div>
          {career.player_name && <p className="eyebrow text-primary">{career.player_name}</p>}
          <h1 className="text-6xl leading-none md:text-7xl">{career.name}</h1>
          {career.description && <p className="mt-2 max-w-xl text-muted-foreground">{career.description}</p>}
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <CareerFormDialog
              career={career}
              trigger={
                <Button variant="outline" size="sm">
                  <Pencil /> Editar
                </Button>
              }
            />
            <ConfirmDelete
              title={`¿Eliminar "${career.name}"?`}
              description="Se borrarán también todas sus temporadas."
              onConfirm={deleteCareer}
              trigger={
                <Button variant="ghost" size="sm" className="text-destructive">
                  <Trash2 /> Eliminar
                </Button>
              }
            />
          </div>
        )}
      </header>

      {rewound && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/60 bg-primary/5 px-4 py-2">
          <p className="text-sm text-muted-foreground">
            Todas las pestañas muestran la carrera hasta la temporada <span className="stat-num text-primary">T{limit}</span>
          </p>
          <Button variant="outline" size="sm" onClick={() => setUpTo(null)}>
            Ver todo
          </Button>
        </div>
      )}

      <Tabs defaultValue="resumen" className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList className="h-auto flex-wrap justify-start">
            <TabsTrigger value="resumen">Resumen</TabsTrigger>
            <TabsTrigger value="historia">Historia</TabsTrigger>
            <TabsTrigger value="club">Temporadas</TabsTrigger>
            <TabsTrigger value="seleccion">Selección</TabsTrigger>
            <TabsTrigger value="equipos">Equipos</TabsTrigger>
            <TabsTrigger value="jugadores">Jugadores</TabsTrigger>
            <TabsTrigger value="vitrina">Vitrina</TabsTrigger>
            <TabsTrigger value="rankings">Rankings</TabsTrigger>
            {retired && <TabsTrigger value="espectador">Modo Espectador</TabsTrigger>}
          </TabsList>
          {addButton}
        </div>

        <TabsContent value="resumen" className="mt-6">
          <div className="mt-6 flex items-center gap-3">
            <Progress value={(allRows.length / MAX_SEASONS) * 100} className="h-1.5 max-w-xs" />
            <span className="eyebrow text-muted-foreground">
              {allRows.length} de {MAX_SEASONS} temporadas
            </span>
          </div>

          {isAdmin ? (
            <CareerRetirement career={career} onChanged={refresh} />
          ) : (
            retired && <p className="mt-6 eyebrow text-primary">Retirado en {career.retired_year}</p>
          )}

          {maxNum > 1 && (
            <div className={`mt-6 rounded-lg border p-4 ${rewound ? "border-primary/60 bg-primary/5" : "border-border bg-card"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="eyebrow text-[0.65rem] text-muted-foreground">
                  Ver la carrera hasta la temporada <span className="stat-num text-base text-primary">T{limit}</span>
                  {rewound && ` · ocultas las siguientes ${maxNum - limit}`}
                </p>
                {rewound && (
                  <Button variant="outline" size="sm" onClick={() => setUpTo(null)}>
                    Ver todo
                  </Button>
                )}
              </div>
              <div className="mt-4 flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                disabled={limit <= 1}
                onClick={() => setUpTo(Math.max(1, limit - 1))}
              >
                <ChevronLeft /> Anterior
              </Button>
              <Slider
                className="flex-1"
                min={1}
                max={maxNum}
                step={1}
                value={[limit]}
                onValueChange={(v) => setUpTo(v[0] ?? null)}
                aria-label="Retroceder hasta la temporada"
              />
              <Button
                variant="outline"
                size="sm"
                disabled={limit >= maxNum}
                onClick={() => setUpTo(limit + 1 >= maxNum ? null : limit + 1)}
              >
                Siguiente <ChevronRight />
              </Button>
              </div>
            </div>
          )}

          <dl className="mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-6">
            {summary.map((s) => (
              <div key={s.label} className="bg-card px-3 py-5 text-center">
                <dd className={`stat-num text-4xl md:text-5xl ${s.gold && s.value > 0 ? "text-gold" : ""}`}>{s.value}</dd>
                <dt className="eyebrow mt-1 text-[0.65rem] text-muted-foreground">{s.label}</dt>
              </div>
            ))}
          </dl>
        </TabsContent>

        <TabsContent value="equipos" className="mt-6">
          <CareerTeams career={{ ...career, career_seasons: viewSeasons }} worldYear={rewound ? null : career.world_year} />
        </TabsContent>

        <TabsContent value="jugadores" className="mt-6">
          <CareerPlayers career={{ ...career, career_seasons: viewSeasons }} worldYear={rewound ? null : career.world_year} />
        </TabsContent>

        <TabsContent value="rankings" className="mt-6">
          <CareerRankings career={{ ...career, career_seasons: viewSeasons }} worldYear={rewound ? null : career.world_year} />
        </TabsContent>

        <TabsContent value="historia" className="mt-6">
          <CareerHistory
            career={{ ...career, career_seasons: viewSeasons }}
            isAdmin={isAdmin}
            worldYear={rewound ? null : career.world_year}
          />
        </TabsContent>

        <TabsContent value="club" className="mt-6">
          {rows.length === 0 ? (
            <Empty isAdmin={isAdmin} />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead className="bg-secondary/60">
                  <tr className="eyebrow text-[0.62rem] text-muted-foreground">
                    <th className="px-3 py-3 text-left">Temp.</th>
                    <th className={th}>Edad</th>
                    <th className="px-3 py-3 text-left">Club</th>
                    <th className={th}>Partidos</th>
                    <th className={th}>Goles</th>
                    <th className={th}>Goles total</th>
                    <th className={th}>Asist.</th>
                    <th className={th}>Total asist.</th>
                    <th className="min-w-56 px-3 py-3 text-left">Trofeos ganados</th>
                    <th className={`${th} border-l border-border text-primary`}>Palmarés</th>
                    <th className={`${th} text-primary`}>Total trofeos</th>
                    <th className={`${th} text-primary`}>Trofeo temporada</th>
                    {canEditSeasons && <th className="w-20" />}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="border-t border-border/70 hover:bg-secondary/30">
                      <td className="stat-num whitespace-nowrap px-3 py-2 text-base">
                        <span className="text-muted-foreground">{r.season_number}.</span> {r.label ?? ""}
                      </td>
                      <td className={`${td} text-muted-foreground`}>{r.age ?? "—"}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-muted-foreground">{r.club ?? "—"}</td>
                      <td className={td}>{r.matches}</td>
                      <td className={`${td} text-primary`}>{r.goals}</td>
                      <td className={`${td} text-muted-foreground`}>{r.goalsTotal}</td>
                      <td className={td}>{r.assists}</td>
                      <td className={`${td} text-muted-foreground`}>{r.assistsTotal}</td>
                      <td className="px-3 py-2">
                        <TrophyBadges row={r} groups={["club", "seleccion", "individual"]} />
                      </td>
                      <td className={`${td} border-l border-border bg-secondary/20`}>{r.palmares}</td>
                      <td className={`${td} bg-secondary/20`}>{r.totalTrophies}</td>
                      <td className={`${td} ${r.seasonTrophies > 0 ? "text-primary" : "text-muted-foreground/50"}`}>
                        {r.seasonTrophies}
                      </td>
                      {rowActions(r)}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-primary/40 bg-secondary/60">
                    <td className="eyebrow px-3 py-3 text-primary" colSpan={3}>Total</td>
                    <td className={`${td} text-lg`}>{sum.matches}</td>
                    <td className={`${td} text-lg text-gold`} colSpan={2}>{sum.goals}</td>
                    <td className={`${td} text-lg`} colSpan={2}>{sum.assists}</td>
                    <td />
                    <td className={`${td} border-l border-border text-lg text-gold`}>{last?.palmares ?? 0}</td>
                    <td className={`${td} text-lg text-gold`}>{last?.totalTrophies ?? 0}</td>
                    <td />
                    {canEditSeasons && <td />}
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="seleccion" className="mt-6">
          {rows.length === 0 ? (
            <Empty isAdmin={isAdmin} />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead className="bg-secondary/60">
                  <tr className="eyebrow text-[0.62rem] text-muted-foreground">
                    <th className="px-3 py-3 text-left">Temp.</th>
                    <th className={th}>Edad</th>
                    <th className={th}>Partidos</th>
                    <th className={th}>Goles</th>
                    <th className={th}>Goles total</th>
                    <th className={th}>Asist.</th>
                    <th className={th}>Total asist.</th>
                    <th className="min-w-48 px-3 py-3 text-left">Títulos con la selección</th>
                    {canEditSeasons && <th className="w-20" />}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="border-t border-border/70 hover:bg-secondary/30">
                      <td className="stat-num whitespace-nowrap px-3 py-2 text-base">
                        <span className="text-muted-foreground">{r.season_number}.</span> {r.label ?? ""}
                      </td>
                      <td className={`${td} text-muted-foreground`}>{r.age ?? "—"}</td>
                      <td className={td}>{r.nt_matches}</td>
                      <td className={`${td} text-primary`}>{r.nt_goals}</td>
                      <td className={`${td} text-muted-foreground`}>{r.ntGoalsTotal}</td>
                      <td className={td}>{r.nt_assists}</td>
                      <td className={`${td} text-muted-foreground`}>{r.ntAssistsTotal}</td>
                      <td className="px-3 py-2">
                        <TrophyBadges row={r} groups={["seleccion"]} />
                      </td>
                      {rowActions(r)}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-primary/40 bg-secondary/60">
                    <td className="eyebrow px-3 py-3 text-primary" colSpan={2}>Total</td>
                    <td className={`${td} text-lg`}>{sum.nt_matches}</td>
                    <td className={`${td} text-lg text-gold`} colSpan={2}>{sum.nt_goals}</td>
                    <td className={`${td} text-lg`} colSpan={2}>{sum.nt_assists}</td>
                    <td colSpan={canEditSeasons ? 2 : 1} />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="vitrina" className="mt-6 grid gap-10">
          {trophiesByCountry().map((sec) => (
            <section key={sec.country}>
              <h3 className="eyebrow mb-3 text-muted-foreground">{sec.label}</h3>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                {sec.trophies.map((t) => {
                  const n = displayTrophyCount(sum.trophies, t.key);
                  const seasons = rows.filter((r) => displayTrophyCount(r.trophyCounts, t.key) > 0);
                  return (
                    <article
                      key={t.key}
                      className={`rounded-lg border p-3 ${n > 0 ? "surface-card border-primary/40" : "border-dashed border-border/70"}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h4 className={`font-display text-xl leading-tight ${n > 0 ? "" : "text-muted-foreground"}`}>
                          {t.label}
                        </h4>
                        <span className={`stat-num text-3xl leading-none ${n > 0 ? "text-gold" : "text-muted-foreground/40"}`}>
                          {n}
                        </span>
                      </div>
                      {seasons.length > 0 && (
                        <p className="mt-2 text-xs text-muted-foreground">
                          {seasons.map((r) => seasonTitle(r)).join(" · ")}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </TabsContent>
        {retired && (
          <TabsContent value="espectador" className="mt-6">
            <CareerSpectator career={career} isAdmin={isAdmin} onChanged={refresh} />
          </TabsContent>
        )}
      </Tabs>
    </main>
  );
}

function Empty({ isAdmin }: { isAdmin: boolean }) {
  return (
    <div className="rounded-lg border border-dashed border-border py-14 text-center text-muted-foreground">
      {isAdmin ? "Aún no hay temporadas. Agrega la primera." : "Aún no hay temporadas cargadas."}
    </div>
  );
}
