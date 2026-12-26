import { useMemo, useState } from "react";

import { CareerPowerRanking } from "@/components/CareerPowerRanking";
import { buildCareerHistory } from "@/lib/career-history";
import { nationalTeamDisplayName, normalizeHistoricalName } from "@/lib/career-history-data";
import {
  CLUB_RANKING_OPTIONS, allTeamHonours, clubRanking, topTen, type RankEntry, type RankedEntry,
} from "@/lib/career-rankings";
import {
  AWARD_HISTORY_2018, CAREER_GOALS_HISTORY, CHAMPIONS_HISTORY, CHAMPIONS_LATER, SEASON_GOALS_HISTORY,
  WORLD_CUP_TITLES_HISTORY, scorersAsOf,
} from "@/lib/career-award-history";
import { POWER_RANKING_START } from "@/lib/career-power-ranking";
import { rivalsAsOf } from "@/lib/career-records";
import type { RivalSummary } from "@/lib/career-simulation";
import { TROPHIES, buildSeasonRows, type SeasonRow } from "@/lib/careers";
import { continentalOf, type Continental } from "@/lib/confederation";
import type { CareerRow } from "@/lib/queries";

const total = <T,>(items: T[], pick: (item: T) => number) => items.reduce((sum, item) => sum + pick(item), 0);
const values = (byYear: Record<number, number>) => Object.values(byYear).reduce((a, b) => a + b, 0);
const trophy = (rows: SeasonRow[], key: string) => total(rows, (r) => r.trophyCounts[key] ?? 0);

interface PlayerMetric {
  key: string;
  label: string;
  mine: (rows: SeasonRow[]) => number;
  rival: (rival: RivalSummary) => number | null;
  /** All-time marks up to 2018, merged with the players of this career by name. */
  historic?: RankEntry[];
  /** Tournament whose real scorers are added to the table. */
  scorers?: "mundial" | "eurocopa" | "copa_america";
  /** Only players of that confederation play it. */
  continental?: Continental;
}

const fromTally = (tally: Record<string, number>): RankEntry[] =>
  Object.entries(tally).map(([name, value]) => ({ name, value, tag: "histórico" }));

const PLAYER_METRICS: PlayerMetric[] = [
  {
    key: "goals_total", label: "Goles de carrera (club + selección)",
    mine: (rows) => total(rows, (r) => r.goals + r.nt_goals), rival: (r) => r.totalGoals,
    historic: fromTally(CAREER_GOALS_HISTORY),
  },
  {
    key: "goals_since", label: "Goles desde 2019",
    mine: (rows) => total(rows, (r) => r.goals + r.nt_goals),
    rival: (r) => total(r.seasons, (s) => s.goals) + values(r.worldCupGoalsByYear)
      + values(r.copaAmericaGoalsByYear) + values(r.euroGoalsByYear) + values(r.otherNationalGoalsByYear),
  },
  {
    key: "assists", label: "Asistencias de club desde 2019",
    mine: (rows) => total(rows, (r) => r.assists), rival: (r) => total(r.seasons, (s) => s.assists),
  },
  {
    key: "goals_season", label: "Más goles de club en un año",
    mine: (rows) => Math.max(0, ...rows.map((r) => r.goals)), rival: (r) => Math.max(0, ...r.seasons.map((s) => s.goals)),
    historic: SEASON_GOALS_HISTORY.map((e) => ({ name: e.name, value: e.value, tag: e.season })),
  },
  {
    key: "champions", label: "Champions League", mine: (rows) => trophy(rows, "champions"), rival: (r) => r.champions,
    historic: fromTally(CHAMPIONS_HISTORY),
  },
  {
    key: "mundial", label: "Mundiales ganados", mine: (rows) => trophy(rows, "mundial"), rival: (r) => r.worldCups,
    historic: fromTally(WORLD_CUP_TITLES_HISTORY),
  },
  {
    key: "wc_goals", label: "Goles en Mundiales", scorers: "mundial",
    mine: (rows) => total(rows, (r) => r.world_cup_goals ?? 0), rival: (r) => r.worldCupGoals,
  },
  {
    key: "euro_goals", label: "Goles en Eurocopa", scorers: "eurocopa", continental: "eurocopa",
    mine: (rows) => total(rows, (r) => r.copa_america_goals ?? 0), rival: (r) => r.euroGoals,
  },
  {
    key: "copa_goals", label: "Goles en Copa América", scorers: "copa_america", continental: "copa_america",
    mine: (rows) => total(rows, (r) => r.copa_america_goals ?? 0), rival: (r) => r.copaAmericaGoals,
  },
];

/** Every individual award gets its own all-time table. */
const AWARD_METRICS = TROPHIES.filter((t) => t.group === "individual" && !t.hidden && t.key !== "bota_oro")
  .map((t) => ({ key: `award:${t.key}`, label: t.label, award: t.key }));

const FAMILY_IDS = ["cr7junior", "messijunior", "mateomessi", "ciromessi"];
const COUNTRY_OPTIONS = [
  { key: "mundial", label: "Mundiales" },
  { key: "copa_america", label: "Copa América" },
  { key: "eurocopa", label: "Eurocopa" },
  { key: "copa_confederaciones", label: "Copa Confederaciones" },
  { key: "finalissima", label: "Finalissima" },
  { key: "oro_olimpico", label: "Oro olímpico" },
  { key: "sudamericano_sub20", label: "Sudamericano Sub-20" },
  { key: "mundial_sub17", label: "Mundial Sub-17" },
  { key: "mundial_sub20", label: "Mundial Sub-20" },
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
    options = [...PLAYER_METRICS, ...AWARD_METRICS];
    const award = AWARD_METRICS.find((m) => m.key === key);
    if (award) {
      // Real winners up to 2018 plus one per award won from 2019, by anyone.
      const tally = new Map(Object.entries(AWARD_HISTORY_2018[award.award] ?? {}));
      const recent = new Map<string, number>();
      for (const [year, events] of history.newsEvents) {
        if (year < 2019 || year > history.horizonYear) continue;
        for (const event of events) {
          if (event.trophyKey !== award.award || !event.winner || event.winner === playerName) continue;
          tally.set(event.winner, (tally.get(event.winner) ?? 0) + 1);
          recent.set(event.winner, Math.max(year, recent.get(event.winner) ?? 0));
        }
      }
      const entries: RankEntry[] = [...tally].filter(([name]) => name !== playerName).map(([name, value]) => ({ name, value, recent: recent.get(name) }));
      entries.push({ name: playerName, value: trophy(rows, award.award), mine: true });
      table = topTen(entries);
    } else {
      const metric = PLAYER_METRICS.find((m) => m.key === key) ?? PLAYER_METRICS[0]!;
      const entries: RankEntry[] = rivalsAsOf(history.rivals, history.horizonYear).flatMap((rival) => {
        if (metric.continental && continentalOf(rival.nationality) !== metric.continental) return [];
        const value = metric.rival(rival);
        return value === null ? [] : [{ name: rival.name, value, family: FAMILY_IDS.includes(rival.id) }];
      });
      if (metric.scorers) {
        for (const [name, value] of Object.entries(scorersAsOf(metric.scorers, history.horizonYear))) {
          entries.push({ name, value, tag: "histórico" });
        }
      }
      if (!metric.continental || continentalOf(career.nationality) === metric.continental) {
        entries.push({ name: playerName, value: metric.mine(rows), mine: true });
      }
      // One row per person: a real mark and a mark from this career never appear twice.
      for (const mark of metric.historic ?? []) {
        let value = mark.value;
        const existing = entries.find((e) => e.name === mark.name);
        if (metric.key === "champions") {
          for (const [year, names] of Object.entries(CHAMPIONS_LATER)) {
            const madridWon = history.newsEvents.get(Number(year))
              ?.some((e) => e.trophyKey === "champions" && e.winner === "Real Madrid");
            if (madridWon && names.includes(mark.name)) value += 1;
          }
        }
        if (!existing) entries.push({ ...mark, value });
        else if (metric.key === "goals_season") {
          // Single-season record: keep the better of the two seasons.
          if (value >= existing.value) Object.assign(existing, { value, tag: mark.tag });
        }
      }
      // Sons of the legends only stay outside the top 10 once they have scored.
      table = topTen(entries.map((e) => (e.value > 0 ? e : { ...e, family: false })));
    }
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
            : "Historial real hasta 2018 más lo ocurrido desde 2019. Tu jugador suma solo sus temporadas guardadas. The Best incluye el FIFA World Player (1991–2015) y el MVP de Champions parte de los premios de la UEFA desde 1998. Las cifras históricas de goles varían según la fuente."}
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
