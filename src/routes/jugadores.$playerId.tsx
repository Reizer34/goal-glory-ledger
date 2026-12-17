import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDelete } from "@/components/ConfirmDelete";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { PlayerFormDialog } from "@/components/PlayerFormDialog";
import { SeasonFormDialog } from "@/components/SeasonFormDialog";
import { TitleFormDialog } from "@/components/TitleFormDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import {
  categoryLabel,
  displayTitleCategory,
  computeTotals,
  countByCategory,
  countTeamTitles,
  sortBySeason,
  titleCategoriesByCountry,
  titlesBySeason,
} from "@/lib/palmares";
import { canManageOwnedContent } from "@/lib/permissions";
import { playerQuery } from "@/lib/queries";

export const Route = createFileRoute("/jugadores/$playerId")({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(playerQuery(params.playerId));
    return data.player ? { name: data.player.name, nationality: data.player.nationality } : null;
  },
  head: ({ loaderData }) => {
    const name = loaderData?.name ?? "Jugador";
    const desc = `Goles, asistencias por temporada y palmarés completo de ${name}.`;
    return {
      meta: [
        { title: `${name} — Palmarés y estadísticas | El Palmarés` },
        { name: "description", content: desc },
        { property: "og:title", content: `${name} — Palmarés` },
        { property: "og:description", content: desc },
        { property: "og:type", content: "profile" },
        { name: "twitter:card", content: "summary" },
        ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  component: PlayerPage,
  notFoundComponent: () => (
    <div className="mx-auto max-w-6xl px-4 py-24 text-center">
      <h1 className="text-5xl">Jugador no encontrado</h1>
      <Link to="/" className="mt-4 inline-block text-primary underline-offset-4 hover:underline">
        Volver al listado
      </Link>
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="mx-auto max-w-6xl px-4 py-24 text-center text-muted-foreground">
      No se pudo cargar el jugador. {(error as Error).message}
    </div>
  ),
});

function PlayerPage() {
  const { playerId } = Route.useParams();
  const { data, isFetching } = useSuspenseQuery(playerQuery(playerId));
  const { session } = useAuth();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const player = data.player;
  if (!player) {
    if (isFetching) return <main className="mx-auto max-w-6xl px-4 py-24 text-muted-foreground">Cargando jugador…</main>;
    throw notFound();
  }

  const isAdmin = canManageOwnedContent(session, player.owner_id);
  const seasons = sortBySeason(data.seasons);
  const totals = computeTotals(seasons);
  const counts = countByCategory(data.titles);
  const awardsBySeason = titlesBySeason(data.titles);
  const teamTitles = countTeamTitles(data.titles);

  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: ["player", playerId] }),
      qc.invalidateQueries({ queryKey: ["players"] }),
    ]);

  async function deleteRow(table: "player_seasons" | "player_titles", id: string) {
    const { error } = await supabase.from(table).delete().eq("id", id);
    if (error) { toast.error("No se pudo eliminar"); return; }
    toast.success("Eliminado");
    await refresh();
  }

  async function deletePlayer() {
    const { error } = await supabase.from("players").delete().eq("id", playerId);
    if (error) { toast.error("No se pudo eliminar el jugador"); return; }
    toast.success("Jugador eliminado");
    qc.removeQueries({ queryKey: ["player", playerId] });
    await qc.invalidateQueries({ queryKey: ["players"] });
    navigate({ to: "/" });
  }

  const summary = [
    { label: "Goles", value: totals.goals },
    { label: "Asistencias", value: totals.assists },
    { label: "Partidos", value: totals.matches },
    { label: "Títulos", value: teamTitles },
    { label: "Balones de Oro", value: counts["balon_oro"] ?? 0, gold: true },
    { label: "Botas de Oro", value: counts["bota_oro"] ?? 0, gold: true },
  ];

  const titleSections = titleCategoriesByCountry();

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <Link to="/" className="eyebrow inline-flex items-center gap-1 text-muted-foreground hover:text-primary">
        <ArrowLeft className="size-3.5" /> Todos los jugadores
      </Link>

      <header className="mt-6 flex flex-wrap items-end justify-between gap-6">
        <div className="flex items-center gap-5">
          <PlayerAvatar name={player.name} photoUrl={player.photo_url} className="size-24 text-5xl shadow-gold" />
          <div>
            <p className="eyebrow text-primary">
              {[player.nationality, player.position, player.birth_year && `n. ${player.birth_year}`]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <h1 className="text-6xl leading-none md:text-7xl">{player.name}</h1>
            {(player.full_name || player.current_club) && (
              <p className="mt-1 text-muted-foreground">
                {[player.full_name, player.current_club].filter(Boolean).join(" — ")}
              </p>
            )}
          </div>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <PlayerFormDialog
              player={player}
              trigger={
                <Button variant="outline" size="sm">
                  <Pencil /> Editar datos
                </Button>
              }
            />
            <ConfirmDelete
              title={`¿Eliminar a ${player.name}?`}
              description="Se borrarán también todas sus temporadas y títulos."
              onConfirm={deletePlayer}
              trigger={
                <Button variant="ghost" size="sm" className="text-destructive">
                  <Trash2 /> Eliminar
                </Button>
              }
            />
          </div>
        )}
      </header>

      <dl className="mt-8 grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-6">
        {summary.map((s) => (
          <div key={s.label} className="bg-card px-4 py-5 text-center">
            <dd className={`stat-num text-4xl md:text-5xl ${s.gold && s.value > 0 ? "text-gold" : ""}`}>
              {s.value}
            </dd>
            <dt className="eyebrow mt-1 text-[0.65rem] text-muted-foreground">{s.label}</dt>
          </div>
        ))}
      </dl>

      <Tabs defaultValue="temporadas" className="mt-10">
        <TabsList>
          <TabsTrigger value="temporadas">Por temporada</TabsTrigger>
          <TabsTrigger value="palmares">Palmarés</TabsTrigger>
        </TabsList>

        <TabsContent value="temporadas" className="mt-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-3xl">Goles y asistencias</h2>
            {isAdmin && (
              <SeasonFormDialog
                playerId={playerId}
                trigger={
                  <Button size="sm">
                    <Plus /> Agregar temporada
                  </Button>
                }
              />
            )}
          </div>

          {seasons.length === 0 ? (
            <EmptyState
              text={isAdmin ? "Aún no hay temporadas. Agrega la primera." : "Aún no hay temporadas cargadas."}
            />
          ) : (
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-sm">
                <thead className="bg-secondary/60">
                  <tr className="eyebrow text-[0.65rem] text-muted-foreground">
                    <th className="px-4 py-3 text-left">Temporada</th>
                    <th className="px-4 py-3 text-left">Equipo</th>
                    <th className="px-4 py-3 text-right">PJ</th>
                    <th className="px-4 py-3 text-right">Goles</th>
                    <th className="px-4 py-3 text-right">Asist.</th>
                    <th className="px-4 py-3 text-right">G+A</th>
                    <th className="px-4 py-3 text-left">Títulos y premios</th>
                    {isAdmin && <th className="w-20" />}
                  </tr>
                </thead>
                <tbody>
                  {seasons.map((s) => {
                    const won = titlesForRow(s, seasons, awardsBySeason);
                    return (
                      <tr key={s.id} className="border-t border-border/70 hover:bg-secondary/30">
                        <td className="stat-num px-4 py-3 text-base">{s.season}</td>
                        <td className="px-4 py-3 text-muted-foreground">{s.team ?? "—"}</td>
                        <td className="stat-num px-4 py-3 text-right text-base">{s.matches}</td>
                        <td className="stat-num px-4 py-3 text-right text-base text-primary">{s.goals}</td>
                        <td className="stat-num px-4 py-3 text-right text-base">{s.assists}</td>
                        <td className="stat-num px-4 py-3 text-right text-base text-muted-foreground">
                          {s.goals + s.assists}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {won.map((t) => (
                                <Badge
                                  key={t.id}
                                  variant={t.category === "balon_oro" || t.category === "bota_oro" ? "default" : "secondary"}
                                  className="font-normal"
                                >
                                  {t.name || categoryLabel(t.category)}
                                </Badge>
                              ))}
                          </div>
                        </td>
                        {isAdmin && (
                          <td className="px-2 py-3">
                            <div className="flex justify-end">
                              <SeasonFormDialog
                                playerId={playerId}
                                season={s}
                                trigger={
                                  <Button variant="ghost" size="icon" aria-label="Editar temporada">
                                    <Pencil />
                                  </Button>
                                }
                              />
                              <ConfirmDelete
                                title={`¿Eliminar la temporada ${s.season}?`}
                                onConfirm={() => deleteRow("player_seasons", s.id)}
                                trigger={
                                  <Button variant="ghost" size="icon" aria-label="Eliminar temporada">
                                    <Trash2 />
                                  </Button>
                                }
                              />
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-primary/40 bg-secondary/60">
                    <td className="eyebrow px-4 py-3 text-primary" colSpan={2}>
                      Total · {seasons.length} {seasons.length === 1 ? "fila" : "filas"}
                    </td>
                    <td className="stat-num px-4 py-3 text-right text-lg">{totals.matches}</td>
                    <td className="stat-num px-4 py-3 text-right text-lg text-gold">{totals.goals}</td>
                    <td className="stat-num px-4 py-3 text-right text-lg">{totals.assists}</td>
                    <td className="stat-num px-4 py-3 text-right text-lg">{totals.goals + totals.assists}</td>
                    <td colSpan={isAdmin ? 2 : 1} />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="palmares" className="mt-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-3xl">Títulos y premios</h2>
            {isAdmin && (
              <TitleFormDialog
                playerId={playerId}
                trigger={
                  <Button size="sm">
                    <Plus /> Agregar título
                  </Button>
                }
              />
            )}
          </div>

          <div className="grid gap-10">
            {titleSections.map((section) => {
              const categories = section.categories.filter(
                (category) => !category.legacy || data.titles.some((title) => title.category === category.key),
              );
              if (categories.length === 0) return null;
              return (
              <section key={section.country}>
                <h3 className="eyebrow mb-3 text-muted-foreground">{section.label}</h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {categories.map((c) => {
                    const entries = sortBySeason(data.titles.filter((t) => displayTitleCategory(t.category) === c.key));
                    const won = entries.length > 0;
                    return (
                      <article
                        key={c.key}
                        className={`rounded-lg border p-4 ${won ? "surface-card border-primary/40" : "border-dashed border-border/70"}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h4 className={`font-display text-2xl leading-none ${won ? "" : "text-muted-foreground"}`}>
                            {c.label}
                          </h4>
                          <span className={`stat-num text-3xl leading-none ${won ? "text-gold" : "text-muted-foreground/50"}`}>
                            {entries.length}
                          </span>
                        </div>
                        {won && (
                          <ul className="mt-3 flex flex-wrap gap-1.5">
                            {entries.map((t) => (
                              <li key={t.id}>
                                <Badge variant="secondary" className="gap-1 font-normal">
                                  <span className="stat-num">{t.season}</span>
                                  {(t.name || t.team) && (
                                    <span className="text-muted-foreground">
                                      · {[t.name, t.team].filter(Boolean).join(", ")}
                                    </span>
                                  )}
                                  {isAdmin && (
                                    <ConfirmDelete
                                      title="¿Eliminar este título?"
                                      description={`${c.label} ${t.season}`}
                                      onConfirm={() => deleteRow("player_titles", t.id)}
                                      trigger={
                                        <button
                                          type="button"
                                          aria-label="Eliminar título"
                                          className="ml-0.5 rounded-sm text-muted-foreground hover:text-destructive"
                                        >
                                          <X className="size-3" />
                                        </button>
                                      }
                                    />
                                  )}
                                </Badge>
                              </li>
                            ))}
                          </ul>
                        )}
                        {isAdmin && (
                          <TitleFormDialog
                            playerId={playerId}
                            defaultCategory={c.key}
                            trigger={
                              <button
                                type="button"
                                className="eyebrow mt-3 inline-flex items-center gap-1 text-[0.65rem] text-primary hover:underline"
                              >
                                <Plus className="size-3" /> Agregar
                              </button>
                            }
                          />
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
    </main>
  );
}

/** A title shows on the row of its season whose team matches; otherwise on that season's first row. */
function titlesForRow<T extends { team: string | null }>(
  row: { id: string; season: string; team: string | null },
  rows: { id: string; season: string; team: string | null }[],
  bySeason: Map<string, T[]>,
): T[] {
  const key = row.season.trim();
  const sameSeason = rows.filter((r) => r.season.trim() === key);
  const norm = (v: string | null) => (v ?? "").trim().toLowerCase();
  return (bySeason.get(key) ?? []).filter((t) => {
    const match = sameSeason.find((r) => norm(t.team) !== "" && norm(r.team) === norm(t.team));
    return match ? match.id === row.id : sameSeason[0]?.id === row.id;
  });
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-lg border border-dashed border-border py-14 text-center text-muted-foreground">
      {text}
    </div>
  );
}
