import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, Flag, Pencil, Plus, Swords, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { CareerFormDialog } from "@/components/CareerFormDialog";
import { CareerHistoryEventDialog } from "@/components/CareerHistoryEventDialog";
import { CareerTimelineAccordion } from "@/components/CareerTimelineAccordion";
import { TeamHonoursGrid } from "@/components/TeamHonoursGrid";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { buildCareerHistory } from "@/lib/career-history";
import type { CareerRow } from "@/lib/queries";

export function CareerHistory({
  career,
  isAdmin,
  worldYear = null,
}: {
  career: CareerRow;
  isAdmin: boolean;
  worldYear?: number | null;
}) {
  const qc = useQueryClient();
  const history = buildCareerHistory(
    career.career_seasons,
    career.nationality,
    career.player_name ?? career.name,
    worldYear,
  );
  const timeline = history.timeline;
  // Keep the list readable: active players, plus retired ones who won something big.
  const shownRivals = history.rivals
    .filter((rival) => rival.lastYear >= history.horizonYear || rival.ballonDOr + rival.worldCups + rival.champions > 0)
    .sort((a, b) => b.ballonDOr - a.ballonDOr || b.champions - a.champions || a.name.localeCompare(b.name));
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
                Base real hasta 2018 · Palmarés de esta línea temporal. Resultados reales hasta 2026. Lo posterior, los hijos de Messi y Cristiano y las promesas ficticias son simulación.
              </p>
            </div>
          </div>
          <section aria-labelledby="records-title" className="mt-5">
            <h4 id="records-title" className="font-display text-2xl">Récords</h4>
            <p className="mt-1 text-xs text-muted-foreground">Base disponible al iniciar 2019: Bican, 805 goles; Messi, cinco Balones de Oro y cinco Botines; Gento, seis Champions. Cristiano y Messi parten con 670 y 640 goles y suman temporadas simuladas. Goles en Mundiales y Copa América: cifras reales por edición hasta 2026. Goles y asistencias por temporada: club; goles totales: club + selección. Mundiales y Copa América usan sus campos específicos.</p>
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
            {shownRivals.map((rival) => (
              <article key={rival.id} className="rounded-md border border-border bg-secondary/20 p-4">
                <h4 className="font-display text-xl text-gold">{rival.name}{rival.fictional && <span className="ml-2 text-xs text-muted-foreground">ficticio</span>}</h4>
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
                {(rival.worldCupGoals > 0 || rival.copaAmericaGoals > 0) && <p className="mt-2 text-xs text-muted-foreground">Goles en Mundiales: {rival.worldCupGoals} · Copa América: {rival.copaAmericaGoals}</p>}
                {rival.totalGoals !== null && <p className="mt-2 text-xs text-muted-foreground">Goles totales: {rival.totalGoals} · temporadas de club simuladas desde 2019</p>}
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

        <TeamHonoursGrid clubs={history.teamHonours.clubs} countries={history.teamHonours.countries} />

        <CareerTimelineAccordion timeline={timeline} />
      </section>
    </div>
  );
}
