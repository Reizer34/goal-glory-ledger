import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { buildCareerHistory, type CareerHistoryBuild } from "@/lib/career-history";
import { rivalsAsOf } from "@/lib/career-records";
import { SIMULATION_END_YEAR, clubSpells, finalNumbers } from "@/lib/career-retirement";
import type { CareerRow } from "@/lib/queries";

const STATUS = { superado: "Te superó", igualado: "Te igualó", cerca: "Se acerca" } as const;

export function CareerSpectator({
  career,
  isAdmin,
  onChanged,
}: {
  career: CareerRow;
  isAdmin: boolean;
  onChanged: () => Promise<unknown>;
}) {
  const retired = career.retired_year!;
  const world = career.world_year ?? retired;
  const [picked, setPicked] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const year = picked ?? world;

  const history = useMemo(
    () => buildCareerHistory(career.career_seasons, career.nationality, career.player_name ?? career.name, world, { seed: career.id, retiredYear: career.retired_year }),
    [career, world],
  );
  const numbers = finalNumbers(career.career_seasons);
  const spells = clubSpells(career.career_seasons);

  async function advance(years: number) {
    const next = Math.min(SIMULATION_END_YEAR, world + years);
    // Once the world moves, the retirement cannot be undone.
    if (world === retired && !window.confirm("Al avanzar, el retiro será definitivo. ¿Continuar?")) return;
    setBusy(true);
    const { error } = await supabase.from("careers").update({ world_year: next }).eq("id", career.id).select("id").single();
    setBusy(false);
    if (error) {
      toast.error(error.message || "No se pudo avanzar");
      return;
    }
    setPicked(null);
    await onChanged();
  }

  return (
    <div className="grid gap-8">
      <section className="rounded-lg border border-primary/40 bg-card p-5">
        <h3 className="font-display text-2xl">Legado · retirado en {retired}</h3>
        <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            ["Partidos", numbers.matches],
            ["Goles", numbers.goals],
            ["Asistencias", numbers.assists],
            ["Títulos", numbers.palmares],
            ["Premios", numbers.individual],
          ].map(([label, value]) => (
            <div key={label}>
              <dd className="stat-num text-3xl text-gold">{value}</dd>
              <dt className="text-xs text-muted-foreground">{label}</dt>
            </div>
          ))}
        </dl>
        <ul className="mt-4 grid gap-1 text-sm text-muted-foreground">
          {spells.map((spell) => (
            <li key={`${spell.club}-${spell.from}`}>
              <span className="text-foreground">{spell.club}</span> {spell.from}
              {spell.to !== spell.from && `–${spell.to}`}: {spell.matches} PJ, {spell.goals} goles, {spell.assists} asist.,{" "}
              {spell.titles} trofeos (club y selección)
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-wrap items-center gap-3">
        <label className="text-sm">
          Ver año{" "}
          <select
            className="ml-1 rounded-md border border-border bg-background px-2 py-1"
            value={year}
            onChange={(e) => setPicked(Number(e.target.value))}
          >
            {Array.from({ length: world - retired + 1 }, (_, i) => world - i).map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </label>
        {isAdmin && (
          <>
            <Button size="sm" disabled={busy || world >= SIMULATION_END_YEAR} onClick={() => advance(1)}>
              Avanzar 1 año
            </Button>
            <Button size="sm" variant="outline" disabled={busy || world >= SIMULATION_END_YEAR} onClick={() => advance(4)}>
              Avanzar 4 años
            </Button>
          </>
        )}
        {world >= SIMULATION_END_YEAR && (
          <span className="text-sm text-muted-foreground">Fin de la simulación ({SIMULATION_END_YEAR}).</span>
        )}
      </section>

      <YearSummary history={history} year={year} />
      <Watch history={history} />
    </div>
  );
}

function YearSummary({ history, year }: { history: CareerHistoryBuild; year: number }) {
  const events = history.newsEvents.get(year) ?? [];
  const groups = [
    ["Torneos", events.filter((e) => e.kind === "competition")],
    ["Premios individuales", events.filter((e) => e.kind === "award")],
    ["Goleadores de liga", events.filter((e) => e.kind === "scorer")],
    ["Retiros y leyendas", events.filter((e) => e.kind === "retirement")],
  ] as const;
  const leaders = rivalsAsOf(history.rivals, year)
    .flatMap((rival) => {
      const season = rival.seasons.find((s) => s.year === year);
      return season ? [{ rival, season }] : [];
    })
    .sort((a, b) => b.season.goals - a.season.goals)
    .slice(0, 10);

  return (
    <section className="grid gap-4 lg:grid-cols-2">
      {groups.map(([title, list]) => (
        <article key={title} className="rounded-lg border border-border bg-card p-4">
          <h4 className="font-display text-xl">{title} {year}</h4>
          <ul className="mt-2 grid gap-1 text-sm text-muted-foreground">
            {list.length === 0 ? <li>Sin ediciones este año.</li> : list.map((e) => <li key={e.id}>{e.text}</li>)}
          </ul>
        </article>
      ))}
      {leaders.length > 0 && (
        <article className="overflow-x-auto rounded-lg border border-border bg-card p-4 lg:col-span-2">
          <h4 className="font-display text-xl">Figuras de {year} (temporada de club simulada)</h4>
          <table className="mt-2 w-full text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="p-2">Jugador</th><th className="p-2">Edad</th><th className="p-2">Club</th>
                <th className="p-2">Goles</th><th className="p-2">Asist.</th>
              </tr>
            </thead>
            <tbody>
              {leaders.map(({ rival, season }) => (
                <tr key={rival.id} className="border-b border-border/60">
                  <td className="p-2">{rival.name}{rival.fictional && " (ficticio)"}</td>
                  <td className="p-2">{season.age}</td>
                  <td className="p-2">{season.club}</td>
                  <td className="p-2 stat-num">{season.goals}</td>
                  <td className="p-2 stat-num">{season.assists}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </article>
      )}
    </section>
  );
}

function Watch({ history }: { history: CareerHistoryBuild }) {
  return (
    <section className="grid gap-4 lg:grid-cols-2">
      <article className="rounded-lg border border-primary/30 bg-card p-4">
        <h4 className="font-display text-xl">Tus marcas en peligro (hasta {history.horizonYear})</h4>
        <ul className="mt-2 grid gap-2 text-sm">
          {history.recordWatch.length === 0 && <li className="text-muted-foreground">Nadie se acerca todavía.</li>}
          {history.recordWatch.map((w) => (
            <li key={`${w.key}-${w.rival}`}>
              <span className={w.status === "superado" ? "text-gold" : "text-primary"}>{STATUS[w.status]}</span>{" "}
              {w.rival}{w.newcomer && " (nueva generación)"} · {w.label}: {w.rivalValue} frente a {w.playerValue}
            </li>
          ))}
        </ul>
      </article>
      <article className="rounded-lg border border-border bg-card p-4">
        <h4 className="font-display text-xl">Récords históricos caídos sin tu jugador</h4>
        <ul className="mt-2 grid max-h-72 gap-1 overflow-y-auto text-sm text-muted-foreground">
          {history.worldRecordNews.length === 0 && <li>Ninguno todavía.</li>}
          {[...history.worldRecordNews].reverse().map((n) => (
            <li key={`${n.year}-${n.text}`}><span className="stat-num">{n.year}</span> · {n.text}</li>
          ))}
        </ul>
      </article>
    </section>
  );
}
