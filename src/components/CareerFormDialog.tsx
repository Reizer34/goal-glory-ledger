import { useQueryClient } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";

const opt = (max: number) =>
  z.string().trim().max(max).transform((v) => (v === "" ? null : v));

const schema = z.object({
  name: z.string().trim().min(1, "Ponle un nombre a la carrera").max(80),
  player_name: opt(80),
  nationality: opt(80),
  description: opt(400),
  prologue: opt(4000),
});

export function CareerFormDialog({
  career,
  trigger,
  onSaved,
}: {
  career?: {
    id: string;
    name: string;
    player_name: string | null;
    nationality: string | null;
    prologue: string | null;
    description: string | null;
    retired_year?: number | null;
  };
  trigger: ReactNode;
  onSaved?: (id: string) => void;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const initial = {
    name: career?.name ?? "",
    player_name: career?.player_name ?? "",
    nationality: career ? (career.nationality ?? "") : "Chile",
    description: career?.description ?? "",
    prologue: career?.prologue ?? "",
  };
  const [f, setF] = useState(initial);
  const locked = career?.retired_year != null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse(f);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Revisa los datos");
      return;
    }
    setSaving(true);
    const res = career
      ? await supabase.from("careers").update(parsed.data).eq("id", career.id).select("id").single()
      : await supabase.from("careers").insert(parsed.data).select("id").single();
    setSaving(false);
    if (res.error) {
      toast.error("No se pudo guardar la carrera");
      return;
    }
    toast.success(career ? "Carrera actualizada" : "Carrera creada");
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["careers"] }),
      qc.invalidateQueries({ queryKey: ["career", res.data.id] }),
    ]);
    setOpen(false);
    onSaved?.(res.data.id);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setF(initial);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[92vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl">{career ? "Editar carrera" : "Nueva carrera"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="c-name">Nombre de la carrera *</Label>
            <Input
              id="c-name"
              value={f.name}
              onChange={(e) => setF((s) => ({ ...s, name: e.target.value }))}
              placeholder="Carrera 1 — Arsenal"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="c-player">Jugador</Label>
            <Input
              id="c-player"
              disabled={locked}
              value={f.player_name}
              onChange={(e) => setF((s) => ({ ...s, player_name: e.target.value }))}
              placeholder="Lamine Yamal"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="c-nationality">Nacionalidad</Label>
            <Input
              id="c-nationality"
              disabled={locked}
              value={f.nationality}
              onChange={(e) => setF((s) => ({ ...s, nationality: e.target.value }))}
              placeholder="Chile"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="c-desc">Notas</Label>
            <Textarea
              id="c-desc"
              rows={3}
              value={f.description}
              onChange={(e) => setF((s) => ({ ...s, description: e.target.value }))}
              placeholder="Clubes por los que pasó, dificultad, etc."
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="c-prologue">Prólogo · historia real hasta 2018</Label>
            <Textarea
              id="c-prologue"
              rows={5}
              value={f.prologue}
              onChange={(e) => setF((s) => ({ ...s, prologue: e.target.value }))}
              placeholder="Clubes, debut, títulos y demás hechos reales anteriores a 2019…"
            />
            <p className="text-xs text-muted-foreground">Es solo narrativo: no modifica estadísticas, trofeos ni puntaje.</p>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={saving}>
              {saving ? "Guardando…" : "Guardar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
