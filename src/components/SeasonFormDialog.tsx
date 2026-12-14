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
import { supabase } from "@/integrations/supabase/client";
import type { SeasonStat } from "@/lib/palmares";

const count = z
  .string()
  .trim()
  .transform((v) => (v === "" ? 0 : Number(v)))
  .refine((v) => Number.isInteger(v) && v >= 0 && v <= 1000, "Los números deben ser enteros positivos");

const schema = z.object({
  season: z.string().trim().min(1, "Escribe la temporada").max(20),
  team: z
    .string()
    .trim()
    .max(100)
    .transform((v) => (v === "" ? null : v)),
  matches: count,
  goals: count,
  assists: count,
});

export function SeasonFormDialog({
  playerId,
  season,
  trigger,
}: {
  playerId: string;
  season?: SeasonStat;
  trigger: ReactNode;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const initial = {
    season: season?.season ?? "",
    team: season?.team ?? "",
    matches: season ? String(season.matches) : "",
    goals: season ? String(season.goals) : "",
    assists: season ? String(season.assists) : "",
  };
  const [f, setF] = useState(initial);
  const set = (k: keyof typeof initial) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((s) => ({ ...s, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse(f);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Revisa los datos");
      return;
    }
    setSaving(true);
    const res = season
      ? await supabase.from("player_seasons").update(parsed.data).eq("id", season.id)
      : await supabase.from("player_seasons").insert({ ...parsed.data, player_id: playerId });
    setSaving(false);
    if (res.error) {
      toast.error("No se pudo guardar la temporada");
      return;
    }
    toast.success(season ? "Temporada actualizada" : "Temporada agregada");
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["player", playerId] }),
      qc.invalidateQueries({ queryKey: ["players"] }),
    ]);
    setOpen(false);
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
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl">
            {season ? "Editar temporada" : "Nueva temporada"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="s-season">Temporada *</Label>
              <Input id="s-season" value={f.season} onChange={set("season")} placeholder="2011/12" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="s-team">Equipo</Label>
              <Input id="s-team" value={f.team} onChange={set("team")} placeholder="FC Barcelona" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="s-m">Partidos</Label>
              <Input id="s-m" inputMode="numeric" value={f.matches} onChange={set("matches")} placeholder="0" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="s-g">Goles</Label>
              <Input id="s-g" inputMode="numeric" value={f.goals} onChange={set("goals")} placeholder="0" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="s-a">Asistencias</Label>
              <Input id="s-a" inputMode="numeric" value={f.assists} onChange={set("assists")} placeholder="0" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Si jugó en dos equipos la misma temporada (o con la selección), agrega una fila por cada uno.
          </p>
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
