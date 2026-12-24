import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, Flag, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { CareerFormDialog } from "@/components/CareerFormDialog";
import { CareerHistoryEventDialog } from "@/components/CareerHistoryEventDialog";
import { CareerTimelineAccordion } from "@/components/CareerTimelineAccordion";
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
    { seed: career.id, retiredYear: career.retired_year },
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

        <CareerTimelineAccordion timeline={timeline} />
      </section>
    </div>
  );
}
