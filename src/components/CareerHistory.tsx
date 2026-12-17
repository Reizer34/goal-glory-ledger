import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, Flag, Hash, Pencil, Plus, Sparkles, Swords, Trash2, Trophy } from "lucide-react";
import { toast } from "sonner";

import { CareerFormDialog } from "@/components/CareerFormDialog";
import { CareerHistoryEventDialog } from "@/components/CareerHistoryEventDialog";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { displayTrophyCount, seasonTitle, seasonTrophyCounts, TROPHIES } from "@/lib/careers";
import { buildCareerHistory } from "@/lib/career-history";
import type { CareerRow } from "@/lib/queries";

export function CareerHistory({ career, isAdmin }: { career: CareerRow; isAdmin: boolean }) {
  const qc = useQueryClient();
  const history = buildCareerHistory(
    career.career_seasons,
    career.nationality,
    career.player_name ?? career.name,
  );
  const timeline = history.timeline;
  const moments = [...career.career_history_events].sort(
    (a, b) => a.year - b.year || a.created_at.localeCompare(b.created_at),
  );
  const clubs = [...new Set(timeline.map((row) => row.club?.trim()).filter((club) => club))];

  async function deleteMoment(id: string) {
    const { error } = await supabase.from("career_history_events").delete().eq("id", id);
    if (error) {
      toast.error("No se pudo eliminar el momento");
      return;
    }
    toast.success("Momento eliminado");
    await qc.invalidateQueries({ queryKey: ["career", career.id] });
  }

  const editPrologue = isAdmin && (
    <CareerFormDialog
      career={career}
      trigger={
        <Button variant="outline" size="sm">
          <Pencil /> Editar prólogo
        </Button>
      }
    />
  );

  const addMoment = isAdmin && (
    <CareerHistoryEventDialog
      careerId={career.id}
      trigger={
        <Button size="sm">
          <Plus /> Agregar momento real
        </Button>
      }
    />
  );

  return (
    <div className="grid gap-10">
      <section className="overflow-hidden rounded-lg border border-primary/30 bg-card">
        <div className="grid gap-px bg-border sm:grid-cols-2">
          <div className="bg-card p-5">
            <p className="eyebrow text-muted-foreground">Hasta 2018</p>
            <h2 className="mt-2 text-3xl">Historia real</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              El prólogo reúne los antecedentes verdaderos del jugador antes de que empiece esta carrera.
            </p>
          </div>
          <div className="bg-primary/5 p-5">
            <p className="eyebrow text-primary">Desde 2019</p>
            <h2 className="mt-2 text-3xl text-gold">Una nueva historia</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Clubes, estadísticas y trofeos posteriores pertenecen a esta línea temporal alternativa.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="real-history-title">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow text-primary">Prólogo</p>
            <h2 id="real-history-title" className="mt-1 text-4xl">Lo que ocurrió hasta 2018</h2>
            {career.nationality && (
              <p className="mt-2 inline-flex items-center gap-2 text-sm text-muted-foreground">
                <Flag className="size-4 text-primary" /> Nacionalidad: {career.nationality}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">{editPrologue}{addMoment}</div>
        </div>

        {career.prologue ? (
          <div className="mt-5 rounded-lg border border-border bg-card p-5">
            <BookOpen className="size-5 text-primary" />
            <p className="mt-3 whitespace-pre-wrap leading-7 text-muted-foreground">{career.prologue}</p>
          </div>
        ) : (
          <div className="mt-5 rounded-lg border border-dashed border-border p-5 text-sm text-muted-foreground">
            {isAdmin
              ? "Escribe el prólogo con los datos reales del jugador hasta 2018. No cambiará las estadísticas ni el puntaje."
              : "El prólogo histórico todavía no ha sido escrito."}
          </div>
        )}

        {moments.length > 0 && (
          <ol className="mt-6 border-l border-border pl-5">
            {moments.map((moment) => (
              <li key={moment.id} className="relative pb-5 last:pb-0">
                <span className="absolute -left-[1.65rem] top-5 size-2.5 rounded-full bg-primary" />
                <article className="rounded-lg border border-border bg-card p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="stat-num text-2xl text-gold">{moment.year}</p>
                      <h3 className="mt-1 font-display text-2xl">{moment.title}</h3>
                      {moment.club && <p className="mt-1 text-sm text-primary">{moment.club}</p>}
                    </div>
                    {isAdmin && (
                      <div className="flex shrink-0">
                        <CareerHistoryEventDialog
                          careerId={career.id}
                          moment={moment}
                          trigger={
                            <Button variant="ghost" size="icon" aria-label={`Editar ${moment.title}`}>
                              <Pencil />
                            </Button>
                          }
                        />
                        <ConfirmDelete
                          title={`¿Eliminar "${moment.title}"?`}
                          onConfirm={() => deleteMoment(moment.id)}
                          trigger={
                            <Button variant="ghost" size="icon" aria-label={`Eliminar ${moment.title}`}>
                              <Trash2 />
                            </Button>
                          }
                        />
                      </div>
                    )}
                  </div>
                  {moment.description && (
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{moment.description}</p>
                  )}
                </article>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section aria-labelledby="alternate-history-title">
        <div className="border-t-2 border-primary/40 pt-8">
          <p className="eyebrow text-primary">2019 en adelante · Ficción de esta carrera</p>
          <h2 id="alternate-history-title" className="mt-2 text-4xl">La nueva línea temporal</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Se construye automáticamente con las temporadas guardadas. Las primeras conquistas aparecen como hitos.
          </p>
        </div>

        {clubs.length > 0 && (
          <div className="mt-5 rounded-lg border border-border bg-card p-4">
            <p className="eyebrow text-[0.62rem] text-muted-foreground">Clubes de esta historia</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {clubs.map((club) => <Badge key={club} variant="secondary">{club}</Badge>)}
            </div>
          </div>
        )}

        <section aria-labelledby="rivals-title" className="mt-6 rounded-lg border border-primary/25 bg-card p-5">
          <div className="flex items-start gap-3">
            <Swords className="mt-1 size-5 shrink-0 text-primary" />
            <div>
              <h3 id="rivals-title" className="font-display text-2xl">Rivales y récords</h3>
              <p className="mt-1 text-sm leading-6 text-muted-foreground">
                Base real hasta 2018 · Palmarés de esta línea temporal. Los hijos de Messi y Cristiano y las nuevas promesas ficticias son proyecciones.
              </p>
            </div>
          </div>
          <section aria-labelledby="records-title" className="mt-5">
            <h4 id="records-title" className="font-display text-2xl">Récords</h4>
            <p className="mt-1 text-xs text-muted-foreground">Referencias históricas fijas; se recalculan al editar temporadas. Goles y asistencias por temporada: club, sin agrupar años. Goles totales: club + selección. Referencias de temporada: Messi 2011/12 (73 goles y 30 asistencias); goles totales: Cristiano, 988 (referencia 2026). No se inventan estadísticas de goles ni asistencias para rivales.</p>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead><tr className="border-b border-border"><th className="p-2">Récord</th><th className="p-2">Marca</th><th className="p-2">Poseedor</th><th className="p-2">Año de conquista</th></tr></thead>
                <tbody>{history.records.map((record) => <tr key={record.key} className="border-b border-border"><td className="p-2">{record.label}</td><td className="p-2 stat-num text-gold">{record.value}</td><td className="p-2">{record.holder}</td><td className="p-2">{record.year ?? "—"}</td></tr>)}</tbody>
              </table>
            </div>
          </section>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <article className="rounded-md border border-primary/40 bg-primary/5 p-4">
              <h4 className="font-display text-xl text-gold">{career.player_name ?? career.name}</h4>
              <p className="mt-2 text-xs text-primary">Tu jugador · Temporadas seleccionadas</p>
              <dl className="mt-3 grid grid-cols-2 gap-3">
                {[['Balones de Oro', 'balon_oro'], ['Botines europeos', 'botin_oro_europeo'], ['Mundiales', 'mundial'], ['Champions', 'champions']].map(([label, key]) => (
                  <div key={key}><dd className="stat-num text-3xl">{timeline.reduce((total, row) => total + (row.trophyCounts[key ?? ''] ?? 0), 0)}</dd><dt className="text-xs text-muted-foreground">{label}</dt></div>
                ))}
              </dl>
            </article>
            {history.rivals.map((rival) => (
              <article key={rival.id} className="rounded-md border border-border bg-secondary/20 p-4">
                <h4 className="font-display text-xl text-gold">{rival.name}</h4>
                <p className="mt-1 text-xs text-primary">{rival.nationality} · Debut {rival.debutYear}</p>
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
                <details open={timeline.length === 0} className="mt-3 text-xs text-muted-foreground">
                  <summary className="cursor-pointer text-primary">Trayectoria y minipalmarés</summary>
                  <p className="mt-2 leading-5">{rival.clubs.join(" → ") || "Sin temporadas activas"}</p>
                  <ul className="mt-2 grid gap-1">
                    {rival.honours.map((honour) => <li key={honour.label}>{honour.label}: {honour.years.length} · {honour.years.join(" · ")}</li>)}
                  </ul>
                </details>
                {rival.note && <p className="mt-2 text-xs leading-5 text-primary">{rival.note}</p>}
              </article>
            ))}
          </div>
        </section>

        {timeline.length === 0 ? (
          <p className="mt-5 rounded-lg border border-dashed border-border py-10 text-center text-muted-foreground">
            Agrega temporadas desde 2019 para comenzar la nueva historia.
          </p>
        ) : (
          <ol className="mt-6 grid gap-4">
            {timeline.map((row) => {
              const trophies = TROPHIES.filter((trophy) => !trophy.hidden && displayTrophyCount(row.trophyCounts, trophy.key) > 0);
              return (
                <li key={row.id}>
                  <article className="rounded-lg border border-border bg-card p-5">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="eyebrow text-muted-foreground">Temporada {row.season_number}</p>
                        <h3 className="mt-1 font-display text-3xl text-gold">{seasonTitle(row)}</h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                          {[row.club, row.age != null ? `${row.age} años` : null].filter(Boolean).join(" · ") || "Sin club cargado"}
                        </p>
                      </div>
                      <dl className="grid grid-cols-3 gap-4 text-center">
                        <div><dd className="stat-num text-xl">{row.goals + row.nt_goals}</dd><dt className="eyebrow text-[0.55rem] text-muted-foreground">Goles</dt></div>
                        <div><dd className="stat-num text-xl">{row.assists + row.nt_assists}</dd><dt className="eyebrow text-[0.55rem] text-muted-foreground">Asist.</dt></div>
                        <div><dd className="stat-num text-xl text-gold">{seasonTrophyCounts(row.trophyCounts).total}</dd><dt className="eyebrow text-[0.55rem] text-muted-foreground">Trofeos</dt></div>
                      </dl>
                    </div>

                    {trophies.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {trophies.map((trophy) => (
                          <Badge key={trophy.key} variant={trophy.group === "individual" ? "default" : "secondary"}>
                            {trophy.label}{displayTrophyCount(row.trophyCounts, trophy.key) > 1 ? ` ×${displayTrophyCount(row.trophyCounts, trophy.key)}` : ""}
                          </Badge>
                        ))}
                      </div>
                    )}

                    {row.numberedTitles.length > 0 && (
                      <div className="mt-4 grid gap-2 border-t border-border/70 pt-4">
                        {row.numberedTitles.map((title) => (
                          <p key={`${title.team}-${title.trophyKey}`} className="flex items-start gap-2 text-sm text-muted-foreground">
                            <Hash className="mt-0.5 size-4 shrink-0 text-primary" />
                            <span>
                              <strong className="font-medium text-foreground">{title.label}</strong>: {title.numbers.length === 1 ? "título" : "títulos"} {title.numbers.map((number) => `${number}.º`).join(" y ")} de {title.team}.
                            </span>
                          </p>
                        ))}
                      </div>
                    )}

                    {(row.milestones.length > 0 || row.recordMilestones.length > 0) && (
                      <div className="mt-4 grid gap-2 border-t border-border/70 pt-4">
                        {row.milestones.map((milestone) => (
                          <p
                            key={milestone.trophyKey}
                            className={`flex items-start gap-2 text-sm ${milestone.nationalFirst ? "font-medium text-gold" : "text-muted-foreground"}`}
                          >
                            {milestone.nationalFirst ? <Sparkles className="mt-0.5 size-4 shrink-0" /> : <Trophy className="mt-0.5 size-4 shrink-0 text-primary" />}
                            {milestone.text}
                          </p>
                        ))}
                        {row.recordMilestones.map((record) => (
                          <p key={record} className="flex items-start gap-2 text-sm font-medium text-gold">
                            <Sparkles className="mt-0.5 size-4 shrink-0" /> {record}
                          </p>
                        ))}
                      </div>
                    )}

                    {row.rivalEvents.length > 0 && (
                      <div className="mt-4 rounded-md border border-border/70 bg-secondary/20 p-3">
                        <p className="eyebrow flex items-center gap-2 text-[0.58rem] text-primary">
                          <Swords className="size-3.5" /> Mientras tanto, con los rivales
                        </p>
                        <div className="mt-2 grid gap-2">
                          {row.rivalEvents.map((event) => (
                            <p key={event.id} className="text-sm leading-6 text-muted-foreground">{event.text}</p>
                          ))}
                        </div>
                      </div>
                    )}
                    {row.newsEvents.length > 0 && (
                      <details className="mt-4 border-t border-border pt-4" open>
                        <summary className="cursor-pointer font-display text-xl text-primary">Noticias de {seasonTitle(row)} · Simulación</summary>
                        <div className="mt-3 grid gap-4">
                          {([['competition', 'Campeones de clubes y selecciones'], ['award', 'Premios individuales'], ['scorer', 'Goleadores por liga'], ['player', 'Trayectoria del jugador']] as const).map(([kind, title]) => (
                            <section key={kind}>
                              <h4 className="text-sm font-medium text-gold">{title}</h4>
                              <ul className="mt-2 grid gap-2">
                                {row.newsEvents.filter((event) => event.kind === kind).map((event) => <li key={event.id} className="text-sm leading-6 text-muted-foreground">{event.text}</li>)}
                              </ul>
                            </section>
                          ))}
                        </div>
                      </details>
                    )}
                  </article>
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </div>
  );
}
