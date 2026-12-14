import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { REAL_HISTORY_END_YEAR, type CareerHistoryEvent } from "@/lib/career-history";

const optionalText = (max: number) =>
  z.string().trim().max(max).transform((value) => value || null);

const schema = z.object({
  year: z
    .string()
    .trim()
    .transform(Number)
    .refine(
      (year) => Number.isInteger(year) && year >= 1800 && year <= REAL_HISTORY_END_YEAR,
      `El año debe estar entre 1800 y ${REAL_HISTORY_END_YEAR}`,
    ),
  title: z.string().trim().min(1, "Escribe qué ocurrió").max(120),
  club: optionalText(100),
  description: optionalText(1000),
});

export function CareerHistoryEventDialog({
  careerId,
  moment,
  trigger,
}: {
  careerId: string;
  moment?: CareerHistoryEvent;
  trigger: ReactNode;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const initial = () => ({
    year: moment ? String(moment.year) : "",
    title: moment?.title ?? "",
    club: moment?.club ?? "",
    description: moment?.description ?? "",
  });
  const [form, setForm] = useState(initial);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Revisa los datos");
      return;
    }
    setSaving(true);
    const result = moment
      ? await supabase.from("career_history_events").update(parsed.data).eq("id", moment.id)
      : await supabase.from("career_history_events").insert({ ...parsed.data, career_id: careerId });
    setSaving(false);
    if (result.error) {
      toast.error("No se pudo guardar el momento histórico");
      return;
    }
    toast.success(moment ? "Momento actualizado" : "Momento agregado");
    await qc.invalidateQueries({ queryKey: ["career", careerId] });
    setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) setForm(initial());
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl">
            {moment ? "Editar momento real" : "Agregar momento real"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <p className="text-sm text-muted-foreground">
            Este espacio es solo para hechos ocurridos hasta {REAL_HISTORY_END_YEAR}. La nueva historia comienza en 2019.
          </p>
          <div className="grid grid-cols-3 gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="history-year">Año *</Label>
              <Input
                id="history-year"
                inputMode="numeric"
                max={REAL_HISTORY_END_YEAR}
                value={form.year}
                onChange={(event) => setForm((current) => ({ ...current, year: event.target.value }))}
                placeholder="2018"
              />
            </div>
            <div className="col-span-2 grid gap-1.5">
              <Label htmlFor="history-club">Club o selección</Label>
              <Input
                id="history-club"
                value={form.club}
                onChange={(event) => setForm((current) => ({ ...current, club: event.target.value }))}
                placeholder="Colo-Colo"
              />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="history-title">Momento *</Label>
            <Input
              id="history-title"
              value={form.title}
              onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
              placeholder="Debut en el primer equipo"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="history-description">Detalle</Label>
            <Textarea
              id="history-description"
              rows={4}
              value={form.description}
              onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))}
              placeholder="Contexto, cifras reales o un recuerdo de ese año…"
            />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving ? "Guardando…" : "Guardar momento"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
