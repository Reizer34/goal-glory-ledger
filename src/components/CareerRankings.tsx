import { useMemo, useState } from "react";

import { CareerPowerRanking } from "@/components/CareerPowerRanking";
import { buildCareerHistory } from "@/lib/career-history";
import { nationalTeamDisplayName, normalizeHistoricalName } from "@/lib/career-history-data";
import {
  CLUB_RANKING_OPTIONS, allTeamHonours, clubRanking, topTen, type RankEntry, type RankedEntry,
} from "@/lib/career-rankings";
import { POWER_RANKING_START } from "@/lib/career-power-ranking";
import { rivalsAsOf } from "@/lib/career-records";
import type { RivalSummary } from "@/lib/career-simulation";
import { buildSeasonRows, type SeasonRow } from "@/lib/careers";
import type { CareerRow } from "@/lib/queries";

const total = <T,>(items: T[], pick: (item: T) => number) => items.reduce((sum, item) => sum + pick(item), 0);
const values = (byYear: Record<number, number>) => Object.values(byYear).reduce((a, b) => a + b, 0);
const trophy = (rows: SeasonRow[], key: string) => total(rows, (r) => r.trophyCounts[key] ?? 0);

interface PlayerMetric {
  key: string;
  label: string;
  mine: (rows: SeasonRow[]) => number;
  rival: (rival: RivalSummary) => number | null;
  /** All-time mark held by someone who is not in this career. */
  historic?: RankEntry;
}

const PLAYER_METRICS: PlayerMetric[] = [
  {
    key: "goals_total", label: "Goles de carrera (club + selección)",
    mine: (rows) => total(rows, (r) => r.goals + r.nt_goals), rival: (r) => r.totalGoals,
    historic: { name: "Josef Bican", value: 805, tag: "histórico" },
  },
  {
    key: "goals_since", label: "Goles desde 2019",
    mine: (rows) => total(rows, (r) => r.goals + r.nt_goals),
    rival: (r) => total(r.seasons, (s) => s.goals) + values(r.worldCupGoalsByYear)
      + values(r.copaAmericaGoalsByYear) + values(r.otherNationalGoalsByYear),
  },
  {
    key: "assists", label: "Asistencias de club desde 2019",
    mine: (rows) => total(rows, (r) => r.assists), rival: (r) => total(r.seasons, (s) => s.assists),
  },
  {
    key: "goals_season", label: "Más goles de club en un año",
    mine: (rows) => Math.max(0, ...rows.map((r) => r.goals)), rival: (r) => Math.max(0, ...r.seasons.map((s) => s.goals)),
    historic: { name: "Lionel Messi (2012)", value: 73, tag: "histórico" },
  },
  { key: "balon_oro", label: "Balones de Oro", mine: (rows) => trophy(rows, "balon_oro"), rival: (r) => r.ballonDOr },
  { key: "botin", label: "Botines de Oro europeos", mine: (rows) => trophy(rows, "botin_oro_europeo"), rival: (r) => r.goldenShoes },
  {
    key: "champions", label: "Champions League", mine: (rows) => trophy(rows, "champions"), rival: (r) => r.champions,
    historic: { name: "Paco Gento", value: 6, tag: "histórico" },
  },
  {
    key: "mundial", label: "Mundiales ganados", mine: (rows) => trophy(rows, "mundial"), rival: (r) => r.worldCups,
    historic: { name: "Pelé", value: 3, tag: "histórico" },
  },
  {
    key: "wc_goals", label: "Goles en Mundiales",
    mine: (rows) => total(rows, (r) => r.world_cup_goals ?? 0), rival: (r) => r.worldCupGoals,
    historic: { name: "Miroslav Klose", value: 16, tag: "histórico" },
  },
  {
    key: "copa_goals", label: "Goles en Copa América",
    mine: (rows) => total(rows, (r) => r.copa_america_goals ?? 0), rival: (r) => r.copaAmericaGoals,
    historic: { name: "Norberto Méndez / Zizinho", value: 17, tag: "histórico" },
  },
];

const FAMILY_IDS = ["cr7junior", "messijunior", "mateomessi", "ciromessi"];
const COUNTRY_OPTIONS = [
  { key: "mundial", label: "Mundiales" },
  { key: "copa_america", label: "Copa América" },
  { key: "eurocopa", label: "Eurocopa" },
];

type Scope = "general" | "clubes" | "selecciones" | "jugadores";
const SCOPE_LABELS: Record<Scope, string> = {
  general: "Ranking general", clubes: "Clubes", selecciones: "Selecciones", jugadores: "Jugadores",
};

export function CareerRankings({ career, worldYear }: { career: CareerRow; worldYear: number | null }) {
  const playerName = career.player_name ?? career.name;
  const [scope, setScope] = useState<Scope>("general");
  const [picked, setPicked] = useState<Record<Scope, string>>({
    general: "", clubes: "champions", selecciones: "mundial", jugadores: "goals_total",
  });
  const history = useMemo(
    () => buildCareerHistory(career.career_seasons, career.nationality, playerName, worldYear, { seed: career.id, retiredYear: career.retired_year }),
    [career.career_seasons, career.nationality, career.id, career.retired_year, playerName, worldYear],
  );
  // The general ranking starts in 2026, even if the career has not reached that year yet.
  const generalYear = Math.max(POWER_RANKING_START, worldYear ?? POWER_RANKING_START);
  const generalHistory = useMemo(
    () => buildCareerHistory(career.career_seasons, career.nationality, playerName, generalYear, { seed: career.id, retiredYear: career.retired_year }),
    [career.career_seasons, career.nationality, career.id, career.retired_year, playerName, generalYear],
  );
  const rows = useMemo(() => buildSeasonRows(career.career_seasons), [career.career_seasons]);
  const myClub = [...rows].reverse().find((r) => r.club?.trim())?.club?.trim() ?? null;
  const myCountry = career.nationality ? nationalTeamDisplayName(career.nationality) : null;
  const honours = allTeamHonours(history.newsEvents, myClub ? [myClub] : [], myCountry ? [myCountry] : []);

  let options: { key: string; label: string }[] = CLUB_RANKING_OPTIONS;
  let table: RankedEntry[] = [];
  const key = picked[scope];

  if (scope === "clubes") {
    table = clubRanking(honours.clubs, key, myClub);
  } else if (scope === "selecciones") {
    options = COUNTRY_OPTIONS;
    table = topTen(honours.countries.map((team) => ({
      name: team.name,
      value: team.honours.find((h) => h.trophyKey === key)?.total ?? 0,
      mine: !!myCountry && normalizeHistoricalName(team.name) === normalizeHistoricalName(myCountry),
    })));
  } else {
    options = PLAYER_METRICS;
    const metric = PLAYER_METRICS.find((m) => m.key === key) ?? PLAYER_METRICS[0]!;
    const entries: RankEntry[] = rivalsAsOf(history.rivals, history.horizonYear).flatMap((rival) => {
      const value = metric.rival(rival);
      return value === null ? [] : [{ name: rival.name, value, family: FAMILY_IDS.includes(rival.id) }];
    });
    entries.push({ name: playerName, value: metric.mine(rows), mine: true });
    if (metric.historic) entries.push(metric.historic);
    table = topTen(entries);
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center gap-3">
        {(["general", "clubes", "selecciones", "jugadores"] as const).map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={scope === item}
            onClick={() => setScope(item)}
            className={`rounded-md border px-3 py-1.5 text-sm ${scope === item ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}
          >
            {SCOPE_LABELS[item]}
          </button>
        ))}
        {scope !== "general" && <select
          value={key}
          onChange={(e) => setPicked({ ...picked, [scope]: e.target.value })}
          aria-label="Categoría del ranking"
          className="rounded-md border border-border bg-card px-3 py-1.5 text-sm"
        >
          {options.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
        </select>}
      </div>

      {scope === "general" ? (
        <CareerPowerRanking
          newsEvents={generalHistory.newsEvents}
          rivals={generalHistory.rivals}
          rows={rows}
          myClub={myClub}
          myCountry={myCountry}
          seed={career.id}
          lastYear={generalHistory.horizonYear}
        />
      ) : (<>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead className="bg-secondary/60">
            <tr className="eyebrow text-[0.62rem] text-muted-foreground">
              <th className="w-16 px-3 py-3 text-left">Puesto</th>
              <th className="px-3 py-3 text-left">{scope === "jugadores" ? "Jugador" : "Equipo"}</th>
              <th className="px-3 py-3 text-right">Marca</th>
            </tr>
          </thead>
          <tbody>
            {table.map((entry) => (
              <tr key={entry.name} className={`border-t border-border/70 ${entry.mine ? "bg-primary/10" : ""}`}>
                <td className="stat-num px-3 py-2">{entry.value > 0 ? entry.position : "—"}</td>
                <td className="px-3 py-2">
                  {entry.name}
                  {entry.mine && <span className="ml-2 text-xs text-primary">tú</span>}
                  {entry.tag && <span className="ml-2 text-xs text-muted-foreground">{entry.tag}</span>}
                </td>
                <td className="stat-num px-3 py-2 text-right text-gold">{entry.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {table.length === 0 && <p className="p-4 text-sm text-muted-foreground">Todavía no hay datos para este ranking.</p>}
      </div>
      <p className="text-xs text-muted-foreground">
        {scope === "clubes"
          ? "Campeones reales hasta 2018 más lo ganado desde 2019."
          : scope === "selecciones"
            ? "Base real hasta 2018 más lo ganado desde 2019."
            : "Compara tu jugador con los jugadores de esta carrera y algunas marcas históricas. Tu jugador suma solo sus temporadas guardadas."}
      </p>
      </>)}

      {scope === "jugadores" && (
        <section aria-labelledby="records-title">
          <h3 id="records-title" className="font-display text-2xl">Récords</h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead><tr className="border-b border-border"><th className="p-2">Récord</th><th className="p-2">Marca</th><th className="p-2">Poseedor</th><th className="p-2">Año</th></tr></thead>
              <tbody>{history.records.map((record) => <tr key={record.key} className="border-b border-border"><td className="p-2">{record.label}</td><td className="p-2 stat-num text-gold">{record.value}</td><td className="p-2">{record.holder}</td><td className="p-2">{record.year ?? "—"}</td></tr>)}</tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
