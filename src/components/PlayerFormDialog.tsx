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
import type { PlayerRow } from "@/lib/queries";

const optional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v));

const schema = z.object({
  name: z.string().trim().min(1, "Escribe el nombre").max(100),
  full_name: optional(200),
  nationality: optional(80),
  position: optional(60),
  current_club: optional(100),
  birth_year: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : Number(v)))
    .refine((v) => v === null || (Number.isInteger(v) && v >= 1850 && v <= 2100), "Año no válido"),
  photo_url: optional(1000).refine((v) => v === null || /^https?:\/\//.test(v), "Debe empezar con http"),
});

type Fields = Record<keyof z.input<typeof schema>, string>;

export function PlayerFormDialog({
  player,
  trigger,
  onSaved,
}: {
  player?: PlayerRow;
  trigger: ReactNode;
  onSaved?: (id: string) => void;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const empty: Fields = {
    name: player?.name ?? "",
    full_name: player?.full_name ?? "",
    nationality: player?.nationality ?? "",
    position: player?.position ?? "",
    current_club: player?.current_club ?? "",
    birth_year: player?.birth_year?.toString() ?? "",
    photo_url: player?.photo_url ?? "",
  };
  const [fields, setFields] = useState<Fields>(empty);

  const set = (k: keyof Fields) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setFields((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse(fields);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Revisa los datos");
      return;
    }
    setSaving(true);
    const res = player
      ? await supabase.from("players").update(parsed.data).eq("id", player.id).select("id").single()
      : await supabase.from("players").insert(parsed.data).select("id").single();
    setSaving(false);
    if (res.error) {
      toast.error("No se pudo guardar el jugador");
      return;
    }
    toast.success(player ? "Jugador actualizado" : "Jugador agregado");
    await qc.invalidateQueries({ queryKey: ["players"] });
    await qc.invalidateQueries({ queryKey: ["player", res.data.id] });
    setOpen(false);
    onSaved?.(res.data.id);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setFields(empty);
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl">
            {player ? "Editar jugador" : "Nuevo jugador"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="p-name">Nombre *</Label>
            <Input id="p-name" value={fields.name} onChange={set("name")} placeholder="Lionel Messi" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="p-full">Nombre completo</Label>
            <Input id="p-full" value={fields.full_name} onChange={set("full_name")} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="p-nat">Nacionalidad</Label>
              <Input id="p-nat" value={fields.nationality} onChange={set("nationality")} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="p-pos">Posición</Label>
              <Input id="p-pos" value={fields.position} onChange={set("position")} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="p-club">Club actual</Label>
              <Input id="p-club" value={fields.current_club} onChange={set("current_club")} />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="p-year">Año de nacimiento</Label>
              <Input id="p-year" inputMode="numeric" value={fields.birth_year} onChange={set("birth_year")} />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="p-photo">Foto (enlace)</Label>
            <Input id="p-photo" value={fields.photo_url} onChange={set("photo_url")} placeholder="https://…" />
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
