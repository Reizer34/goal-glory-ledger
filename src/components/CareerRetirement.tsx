import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDelete } from "@/components/ConfirmDelete";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { MAX_SEASONS } from "@/lib/careers";
import { retirementBlocker, retirementYear } from "@/lib/career-retirement";
import type { CareerRow } from "@/lib/queries";

export function CareerRetirement({ career, onChanged }: { career: CareerRow; onChanged: () => Promise<unknown> }) {
  const [busy, setBusy] = useState(false);
  const retired = career.retired_year;
  const year = retirementYear(career.career_seasons);
  const blocker = retirementBlocker(career.career_seasons);
  const lastAge = [...career.career_seasons].sort((a, b) => b.season_number - a.season_number)[0]?.age ?? null;
  const dueByAge = (lastAge !== null && lastAge >= 38) || career.career_seasons.length >= MAX_SEASONS;
  const canUndo = retired !== null && (career.world_year ?? retired) <= retired;

  async function save(retiredYear: number | null) {
    setBusy(true);
    const { error } = await supabase
      .from("careers")
      .update({ retired_year: retiredYear, world_year: retiredYear })
      .eq("id", career.id)
      .select("id")
      .single();
    setBusy(false);
    if (error) {
      toast.error(error.message || "No se pudo guardar el retiro");
      return;
    }
    toast.success(retiredYear === null ? "Retiro deshecho" : `Retiro registrado en ${retiredYear}`);
    await onChanged();
  }

  if (retired !== null) {
    return (
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/50 bg-primary/5 p-4">
        <p className="text-sm">
          <span className="font-display text-2xl text-gold">Retirado en {retired}.</span>{" "}
          <span className="text-muted-foreground">
            Sus estadísticas son definitivas. El mundo va en {career.world_year ?? retired}.
          </span>
        </p>
        {canUndo && (
          <Button variant="outline" size="sm" disabled={busy} onClick={() => save(null)}>
            Deshacer retiro
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card p-4">
      <p className="max-w-xl text-sm text-muted-foreground">
        {blocker ??
          (dueByAge
            ? `Tu jugador está al final de su carrera. Puede retirarse en ${year}.`
            : `Puedes retirarlo tras su última temporada cargada (${year}).`)}
      </p>
      {blocker === null && year !== null && (
        <ConfirmDelete
          title={`¿Retirar al jugador en ${year}?`}
          description="Sus temporadas quedarán bloqueadas. Solo podrás deshacerlo mientras no avances ningún año como espectador."
          onConfirm={() => save(year)}
          trigger={
            <Button size="sm" variant={dueByAge ? "default" : "outline"} disabled={busy}>
              Retirar jugador
            </Button>
          }
        />
      )}
    </div>
  );
}
