import { useMemo, useState } from "react";

import { seasonStartYear } from "@/lib/career-history";
import { POWER_RANKING_START, buildPowerRanking, type PowerEntry, type PowerRankingInput } from "@/lib/career-power-ranking";
import type { SeasonRow } from "@/lib/careers";

const TOP = 20;
const rowYear = (row: SeasonRow) => seasonStartYear(row.label) ?? 2018 + row.season_number;

function Movement({ value }: { value: number }) {
  if (value === 0) return <span className="text-muted-foreground" aria-label="Sin cambios">=</span>;
  return value > 0
    ? <span className="text-primary" aria-label={`Sube ${value}`}>▲{value}</span>
    : <span className="text-destructive" aria-label={`Baja ${-value}`}>▼{-value}</span>;
}

function Table({ title, column, entries }: { title: string; column: string; entries: PowerEntry[] }) {
  const [all, setAll] = useState(false);
  const shown = entries.filter((e) => all || e.position <= TOP || e.mine);
  return (
    <section className="min-w-0">
      <h3 className="font-display text-2xl">{title}</h3>
      <div className="mt-3 overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-secondary/60">
            <tr className="eyebrow text-[0.62rem] text-muted-foreground">
              <th className="px-3 py-3 text-left">Pos.</th>
              <th className="px-2 py-3 text-left">+/-</th>
              <th className="px-3 py-3 text-left">{column}</th>
              <th className="px-3 py-3 text-right">Puntos</th>
              <th className="px-3 py-3 text-right">Títulos</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((entry) => (
              <tr key={entry.key} className={`border-t border-border/70 ${entry.mine ? "bg-primary/10" : ""}`}>
                <td className="stat-num px-3 py-2">{entry.position}</td>
                <td className="stat-num px-2 py-2 text-xs"><Movement value={entry.movement} /></td>
                <td className="px-3 py-2">
                  {entry.name}
                  {entry.mine && <span className="ml-2 text-xs text-primary">tú</span>}
                </td>
                <td className="stat-num px-3 py-2 text-right text-gold">{entry.points.toLocaleString("es-CL")}</td>
                <td className="stat-num px-3 py-2 text-right">{entry.titles}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {entries.length > TOP && (
        <button type="button" onClick={() => setAll(!all)} className="mt-2 text-xs text-primary underline">
          {all ? `Ver solo los ${TOP} primeros` : `Ver los ${entries.length}`}
        </button>
      )}
    </section>
  );
}

export function CareerPowerRanking(props: Omit<PowerRankingInput, "rowYear">) {
  const { newsEvents, rivals, rows, myClub, myCountry, seed, lastYear } = props;
  const tables = useMemo(
    () => buildPowerRanking({ newsEvents, rivals, rows, rowYear, myClub, myCountry, seed, lastYear }),
    [newsEvents, rivals, rows, myClub, myCountry, seed, lastYear],
  );
  const years = [...tables.keys()];
  const [picked, setPicked] = useState<number | null>(null);
  const year = picked !== null && tables.has(picked) ? picked : years.at(-1) ?? POWER_RANKING_START;
  const table = tables.get(year);
  if (!table) return null;

  return (
    <div className="grid gap-4">
      <label className="flex items-center gap-2 text-sm">
        Año
        <select
          value={year}
          onChange={(e) => setPicked(Number(e.target.value))}
          className="rounded-md border border-border bg-card px-3 py-1.5 text-sm"
        >
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </label>
      <div className="grid gap-6 lg:grid-cols-2">
        <Table title="Clubes" column="Equipo" entries={table.clubs} />
        <Table title="Selecciones" column="País" entries={table.countries} />
      </div>
      <p className="text-xs text-muted-foreground">
        Cada año se conserva el 80% de los puntos anteriores y se suman los títulos ganados y el rendimiento de la temporada.
      </p>
    </div>
  );
}
