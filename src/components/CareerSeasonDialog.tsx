import { useQueryClient } from "@tanstack/react-query";
import { Minus, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CONTINENTAL_GOALS_LABEL, continentalOf } from "@/lib/confederation";
import { supabase } from "@/integrations/supabase/client";
import {
  MAX_SEASONS,
  displayTrophyCount,
  setDisplayTrophyCount,
  parseTrophies,
  suggestNextSeason,
  trophiesByCountry,
  trophyPoints,
  type CareerSeason,
  type TrophyCounts,
} from "@/lib/careers";

const count = z
  .string()
  .trim()
  .transform((v) => (v === "" ? 0 : Number(v)))
  .refine((v) => Number.isInteger(v) && v >= 0 && v <= 1000, "Los números deben ser enteros positivos");

const schema = z.object({
  label: z.string().trim().max(20).transform((v) => (v === "" ? null : v)),
  club: z.string().trim().max(100).transform((v) => (v === "" ? null : v)),
  age: z
    .string()
    .trim()
    .transform((v) => (v === "" ? null : Number(v)))
    .refine((v) => v === null || (Number.isInteger(v) && v >= 10 && v <= 60), "La edad debe estar entre 10 y 60"),
  matches: count,
  goals: count,
  assists: count,
  nt_matches: count,
  nt_goals: count,
  nt_assists: count,
  world_cup_goals: count,
  copa_america_goals: count,
});

type NumField = "matches" | "goals" | "assists" | "nt_matches" | "nt_goals" | "nt_assists" | "world_cup_goals" | "copa_america_goals";

export function CareerSeasonDialog({
  careerId,
  season,
  usedNumbers,
  seasons = [],
  trigger,
  nationality = null,
}: {
  nationality?: string | null;
  careerId: string;
  season?: CareerSeason;
  usedNumbers: number[];
  seasons?: Pick<CareerSeason, "season_number" | "label" | "age">[];
  trigger: ReactNode;
}) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const continental = continentalOf(nationality);

  const free = Array.from({ length: MAX_SEASONS }, (_, i) => i + 1).filter(
    (n) => n === season?.season_number || !usedNumbers.includes(n),
  );
  const initial = () => {
    const number = season?.season_number ?? free[0] ?? 1;
    const sug = season ? null : suggestNextSeason(seasons, number);
    return {
    number,
    label: season ? (season.label ?? "") : sug!.label,
    club: season?.club ?? "",
    age: season ? (season.age != null ? String(season.age) : "") : sug!.age,
    matches: season ? String(season.matches) : "",
    goals: season ? String(season.goals) : "",
    assists: season ? String(season.assists) : "",
    nt_matches: season ? String(season.nt_matches) : "",
    nt_goals: season ? String(season.nt_goals) : "",
    nt_assists: season ? String(season.nt_assists) : "",
    world_cup_goals: season ? String(season.world_cup_goals ?? 0) : "",
    copa_america_goals: season ? String(season.copa_america_goals ?? 0) : "",
    };
  };
  const [f, setF] = useState(initial);
  const [trophies, setTrophies] = useState<TrophyCounts>(() => parseTrophies(season?.trophies, season?.age));

  const setText = (k: keyof ReturnType<typeof initial>) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((s) => ({ ...s, [k]: e.target.value }));
  const bump = (key: string, d: number) =>
    setTrophies((t) => {
      const n = Math.max(0, Math.min(1000, displayTrophyCount(t, key) + d));
      return setDisplayTrophyCount(t, key, n);
    });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = schema.safeParse(f);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Revisa los datos");
      return;
    }
    const row = { ...parsed.data, season_number: f.number, trophies };
    setSaving(true);
    const res = season
      ? await supabase.from("career_seasons").update(row).eq("id", season.id)
      : await supabase.from("career_seasons").insert({ ...row, career_id: careerId });
    setSaving(false);
    if (res.error) {
      toast.error(res.error.code === "23505" ? `La temporada ${f.number} ya está cargada` : "No se pudo guardar la temporada");
      return;
    }
    toast.success(season ? "Temporada actualizada" : "Temporada agregada");
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["career", careerId] }),
      qc.invalidateQueries({ queryKey: ["careers"] }),
    ]);
    setOpen(false);
  }

  const statField = (id: NumField, label: string) => (
    <div className="grid gap-1.5">
      <Label htmlFor={`cs-${id}`}>{label}</Label>
      <Input id={`cs-${id}`} inputMode="numeric" value={f[id]} onChange={setText(id)} placeholder="0" />
    </div>
  );

  const sections = trophiesByCountry();

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          setF(initial());
          setTrophies(parseTrophies(season?.trophies, season?.age));
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display text-3xl">
            {season ? `Editar temporada ${season.season_number}` : "Nueva temporada"}
          </DialogTitle>
        </DialogHeader>
        {free.length === 0 ? (
          <p className="text-muted-foreground">Ya cargaste las {MAX_SEASONS} temporadas de esta carrera.</p>
        ) : (
          <form onSubmit={submit} className="grid gap-6">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div className="grid gap-1.5">
                <Label>Temporada *</Label>
                <Select value={String(f.number)} onValueChange={(v) =>
                    setF((s) => {
                      const number = Number(v);
                      if (season) return { ...s, number };
                      const sug = suggestNextSeason(seasons, number);
                      return { ...s, number, label: sug.label || s.label, age: sug.age || s.age };
                    })
                  }>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {free.map((n) => (
                      <SelectItem key={n} value={String(n)}>
                        Temporada {n}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="cs-label">Año</Label>
                <Input id="cs-label" value={f.label} onChange={setText("label")} placeholder="2025/26" />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="cs-age">Edad</Label>
                <Input id="cs-age" inputMode="numeric" value={f.age} onChange={setText("age")} placeholder="18" />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="cs-club">Club</Label>
                <Input id="cs-club" value={f.club} onChange={setText("club")} placeholder="Arsenal" />
              </div>
            </div>

            <fieldset className="grid gap-2">
              <legend className="eyebrow mb-2 text-primary">Club</legend>
              <div className="grid grid-cols-3 gap-4">
                {statField("matches", "Partidos")}
                {statField("goals", "Goles")}
                {statField("assists", "Asistencias")}
              </div>
            </fieldset>

            <fieldset className="grid gap-2">
              <legend className="eyebrow mb-2 text-primary">Selección</legend>
              <div className="grid grid-cols-3 gap-4">
                {statField("nt_matches", "Partidos")}
                {statField("nt_goals", "Goles")}
                {statField("nt_assists", "Asistencias")}
              </div>
            </fieldset>

            <fieldset className="grid gap-2">
              <legend className="eyebrow mb-2 text-primary">Goles en torneos de selección</legend>
              <p className="text-xs text-muted-foreground">Solo los goles marcados en cada competición; alimentan sus récords históricos.</p>
              <div className="grid grid-cols-2 gap-4">
                {statField("world_cup_goals", "Goles en Mundiales")}
                {/* One saved column: it holds the goals of the player's own continental tournament. */}
                {continental && statField("copa_america_goals", CONTINENTAL_GOALS_LABEL[continental])}
              </div>
            </fieldset>

            {sections.map((sec) => (
              <fieldset key={sec.country} className="grid gap-2">
                <legend className="eyebrow mb-2 text-primary">
                  {sec.label} <span className="text-muted-foreground">· ganados esta temporada</span>
                </legend>
                <div className="grid gap-2 sm:grid-cols-2">
                  {sec.trophies.map((t) => {
                    const n = displayTrophyCount(trophies, t.key);
                    return (
                      <div
                        key={t.key}
                        className={`flex items-center justify-between gap-2 rounded-md border px-3 py-1.5 ${
                          n > 0 ? "border-primary/60 bg-primary/10" : "border-border"
                        }`}
                      >
                        <span className={`text-sm ${n > 0 ? "" : "text-muted-foreground"}`}>
                          {t.label}
                          <span className="ml-1 text-xs text-muted-foreground/70">+{trophyPoints(t)}</span>
                        </span>
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7"
                            aria-label={`Quitar ${t.label}`}
                            disabled={n === 0}
                            onClick={() => bump(t.key, -1)}
                          >
                            <Minus />
                          </Button>
                          <span className="stat-num w-5 text-center text-lg">{n}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-7"
                            aria-label={`Sumar ${t.label}`}
                            onClick={() => bump(t.key, 1)}
                          >
                            <Plus />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </fieldset>
            ))}

            <DialogFooter className="sticky bottom-0 -mx-6 -mb-6 border-t border-border bg-background px-6 py-3">
              <Button type="submit" disabled={saving}>
                {saving ? "Guardando…" : "Guardar temporada"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
