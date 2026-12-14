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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { isTitleCategory, titleCategoriesByCountry, type TitleCategory } from "@/lib/palmares";

const schema = z.object({
  category: z.string().trim().refine(isTitleCategory, "Elige el tipo de título"),
  season: z.string().trim().min(1, "Escribe la temporada o el año").max(20),
  name: z
    .string()
    .trim()
    .max(120)
    .transform((v) => (v === "" ? null : v)),
  team: z
    .string()
    .trim()
    .max(100)
    .transform((v) => (v === "" ? null : v)),
});

const NAME_HINT: Partial<Record<TitleCategory, string>> = {
  liga: "LaLiga, Premier League, Ligue 1…",
  copa: "Copa del Rey, FA Cup…",
  supercopa: "Supercopa de España…",
  otro: "Nombre del título",
  otro_individual: "The Best, Golden Boy, Pichichi…",
};

export function TitleFormDialog({
  playerId,
  trigger,
  defaultCategory,
}: {
  playerId: string;
  trigger: ReactNode;
  defaultCategory?: TitleCategory;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const initial = { category: defaultCategory ?? "", season: "", name: "", team: "" };
  const [f, setF] = useState(initial);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse(f);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Revisa los datos");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("player_titles").insert({ ...parsed.data, player_id: playerId });
    setSaving(false);
    if (error) {
      toast.error("No se pudo guardar el título");
      return;
    }
    toast.success("Título agregado");
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["player", playerId] }),
      qc.invalidateQueries({ queryKey: ["players"] }),
    ]);
    // Keep the dialog open with the same category so several seasons can be added in a row.
    setF((s) => ({ ...s, season: "" }));
  }

  const sections = titleCategoriesByCountry();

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
          <DialogTitle className="font-display text-3xl">Agregar título o premio</DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label>Tipo *</Label>
            <Select value={f.category} onValueChange={(v) => setF((s) => ({ ...s, category: v }))}>
              <SelectTrigger>
                <SelectValue placeholder="Elige…" />
              </SelectTrigger>
              <SelectContent>
                {sections.map((section) => (
                  <SelectGroup key={section.country}>
                    <SelectLabel>{section.label}</SelectLabel>
                    {section.categories.map((category) => (
                      <SelectItem key={category.key} value={category.key}>
                        {category.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-1.5">
              <Label htmlFor="t-season">Temporada / año *</Label>
              <Input
                id="t-season"
                value={f.season}
                onChange={(e) => setF((s) => ({ ...s, season: e.target.value }))}
                placeholder="2014/15 o 2022"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="t-team">Equipo / selección</Label>
              <Input
                id="t-team"
                value={f.team}
                onChange={(e) => setF((s) => ({ ...s, team: e.target.value }))}
              />
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="t-name">Nombre (opcional)</Label>
            <Input
              id="t-name"
              value={f.name}
              onChange={(e) => setF((s) => ({ ...s, name: e.target.value }))}
              placeholder={NAME_HINT[f.category as TitleCategory] ?? "Ej. LaLiga"}
            />
          </div>
          <DialogFooter className="gap-2 sm:justify-between">
            <span className="self-center text-xs text-muted-foreground">
              Puedes agregar varios seguidos.
            </span>
            <Button type="submit" disabled={saving}>
              {saving ? "Guardando…" : "Agregar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
