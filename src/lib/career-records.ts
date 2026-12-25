import type { SeasonRow } from "./careers";
import type { RivalSummary } from "./career-simulation";
import type { Continental } from "./confederation";

export interface CareerRecord {
  key: string;
  label: string;
  value: number;
  holder: string;
  year: number | null;
  baseline: number;
  baselineHolder: string;
}

export function initialCareerRecords(): CareerRecord[] {
  return [
    { key: "goals_season", label: "Goles en una temporada (club)", value: 73, holder: "Lionel Messi", year: 2012 },
    { key: "assists_season", label: "Asistencias en una temporada (club)", value: 30, holder: "Lionel Messi", year: 2012 },
    { key: "goals_total", label: "Goles totales (club + selección)", value: 805, holder: "Josef Bican", year: 1955 },
    { key: "balon_oro", label: "Balones de Oro", value: 5, holder: "Lionel Messi", year: 2017 },
    { key: "botin_oro_europeo", label: "Botines de Oro europeos", value: 5, holder: "Lionel Messi", year: 2018 },
    { key: "champions", label: "Champions League", value: 6, holder: "Paco Gento", year: 1966 },
    { key: "mundial", label: "Mundiales", value: 3, holder: "Pelé", year: 1970 },
    { key: "world_cup_goals", label: "Goles en Mundiales", value: 16, holder: "Miroslav Klose", year: 2014 },
    { key: "euro_goals", label: "Goles en Eurocopa", value: 9, holder: "Michel Platini / Cristiano Ronaldo", year: 2016 },
    { key: "copa_america_goals", label: "Goles en Copa América", value: 17, holder: "Norberto Méndez / Zizinho", year: 1957 },
  ].map((record) => ({ ...record, baseline: record.value, baselineHolder: record.holder }));
}

/** Updates absolute historical benchmarks from saved player data and simulated rival totals. */
export function advanceCareerRecords(
  records: CareerRecord[], rows: SeasonRow[], rivals: RivalSummary[], year: number, playerName: string,
  /** false in spectator years, so "igualó el récord" is not repeated every year. */
  playerPlayed = true,
  /** Your player's continental tournament: the saved column counts only there. */
  continental: Continental | null = "copa_america",
): string[] {
  const news: string[] = [];
  for (const record of records) {
    const valueForRows = (items: SeasonRow[]) => record.key === "goals_season"
      ? Math.max(0, ...items.map((row) => row.goals))
      : record.key === "assists_season"
        ? Math.max(0, ...items.map((row) => row.assists))
        : record.key === "goals_total"
          ? items.reduce((sum, row) => sum + row.goals + row.nt_goals, 0)
          : record.key === "world_cup_goals"
            ? items.reduce((sum, row) => sum + (row.world_cup_goals ?? 0), 0)
            : record.key === "copa_america_goals" || record.key === "euro_goals"
              ? (continental === (record.key === "euro_goals" ? "eurocopa" : "copa_america")
                ? items.reduce((sum, row) => sum + (row.copa_america_goals ?? 0), 0) : 0)
              : items.reduce((sum, row) => sum + (row.trophyCounts[record.key] ?? 0), 0);
    const playerValue = valueForRows(rows);
    if (playerPlayed && playerValue === record.value && valueForRows(rows.slice(0, -1)) < record.value && record.holder !== playerName) {
      news.push(`${playerName} igualó el récord de ${record.label}: ${record.value}, de ${record.holder}.`);
    }
    const candidates = [{ name: playerName, value: playerValue }];
    for (const rival of rivals) {
      const value = record.key === "balon_oro" ? rival.ballonDOr
        : record.key === "botin_oro_europeo" ? rival.goldenShoes
        : record.key === "champions" ? rival.champions
        : record.key === "mundial" ? rival.worldCups
        : record.key === "goals_total" ? rival.totalGoals
        : record.key === "world_cup_goals" ? rival.worldCupGoals
        : record.key === "copa_america_goals" ? rival.copaAmericaGoals
        : record.key === "euro_goals" ? rival.euroGoals
        : record.key === "goals_season" ? Math.max(0, ...rival.seasons.map((season) => season.goals))
        : record.key === "assists_season" ? Math.max(0, ...rival.seasons.map((season) => season.assists))
        : 0;
      if (value !== null) candidates.push({ name: rival.name, value });
    }
    const best = candidates.sort((a, b) => b.value - a.value || (a.name === record.holder ? -1 : b.name === record.holder ? 1 : a.name.localeCompare(b.name)))[0];
    if (!best || best.value <= record.value) continue;
    news.push(best.name === record.holder
      ? `${best.name} amplió su propio récord de ${record.label} a ${best.value}.`
      : `${best.name} rompió el récord de ${record.label}: ${best.value}; superó a ${record.holder} (${record.value}).`);
    record.value = best.value;
    record.holder = best.name;
    record.year = year;
  }
  return news;
}

/** Rivals as they stood at the end of `year`, taken from a single simulation run. */
export function rivalsAsOf(rivals: RivalSummary[], year: number): RivalSummary[] {
  return rivals.filter((rival) => rival.debutYear <= year).map((rival) => {
    const upTo = (years: number[]) => years.filter((y) => y <= year);
    const later = (values: Record<number, number>) =>
      Object.entries(values).reduce((sum, [y, goals]) => sum + (Number(y) > year ? goals : 0), 0);
    const seasons = rival.seasons.filter((season) => season.year <= year);
    const laterSeasonGoals = rival.seasons.reduce((sum, season) => sum + (season.year > year ? season.goals : 0), 0);
    return {
      ...rival,
      seasons,
      ballonDOr: upTo(rival.ballonYears).length,
      goldenShoes: upTo(rival.goldenShoeYears).length,
      champions: upTo(rival.championsYears).length,
      worldCups: upTo(rival.worldCupYears).length,
      worldCupGoals: rival.worldCupGoals - later(rival.worldCupGoalsByYear),
      copaAmericaGoals: rival.copaAmericaGoals - later(rival.copaAmericaGoalsByYear),
      euroGoals: rival.euroGoals - later(rival.euroGoalsByYear),
      totalGoals: rival.totalGoals === null
        ? null
        : rival.totalGoals - laterSeasonGoals - later(rival.worldCupGoalsByYear) - later(rival.copaAmericaGoalsByYear) - later(rival.euroGoalsByYear) - later(rival.otherNationalGoalsByYear),
    };
  });
}

export interface RecordWatch {
  key: string;
  label: string;
  playerValue: number;
  rival: string;
  rivalValue: number;
  status: "superado" | "igualado" | "cerca";
  /** Debuted from 2019 on. */
  newcomer: boolean;
}

/** Who is approaching (80 %+), matching or beating the marks your player left. */
export function watchPlayerRecords(
  rows: SeasonRow[], rivals: RivalSummary[], continental: Continental | null = "copa_america",
): RecordWatch[] {
  const sum = (pick: (row: SeasonRow) => number) => rows.reduce((total, row) => total + pick(row), 0);
  const trophy = (key: string) => sum((row) => row.trophyCounts[key] ?? 0);
  const best = (values: number[]) => Math.max(0, ...values);
  const marks: [string, string, number, (rival: RivalSummary) => number | null][] = [
    ["goals_total", "Goles totales", sum((r) => r.goals + r.nt_goals), (r) => r.totalGoals],
    ["goals_season", "Goles en una temporada (club)", best(rows.map((r) => r.goals)), (r) => best(r.seasons.map((s) => s.goals))],
    ["assists_season", "Asistencias en una temporada (club)", best(rows.map((r) => r.assists)), (r) => best(r.seasons.map((s) => s.assists))],
    ["balon_oro", "Balones de Oro", trophy("balon_oro"), (r) => r.ballonDOr],
    ["botin_oro_europeo", "Botines de Oro europeos", trophy("botin_oro_europeo"), (r) => r.goldenShoes],
    ["champions", "Champions League", trophy("champions"), (r) => r.champions],
    ["mundial", "Mundiales", trophy("mundial"), (r) => r.worldCups],
    ["world_cup_goals", "Goles en Mundiales", sum((r) => r.world_cup_goals ?? 0), (r) => r.worldCupGoals],
    continental === "eurocopa"
      ? ["euro_goals", "Goles en Eurocopa", sum((r) => r.copa_america_goals ?? 0), (r) => r.euroGoals]
      : ["copa_america_goals", "Goles en Copa América", continental ? sum((r) => r.copa_america_goals ?? 0) : 0, (r) => r.copaAmericaGoals],
  ];
  return marks.flatMap(([key, label, playerValue, valueOf]) => {
    if (playerValue <= 0) return [];
    return rivals.flatMap((rival): RecordWatch[] => {
      const rivalValue = valueOf(rival) ?? 0;
      if (rivalValue < Math.max(1, Math.ceil(playerValue * 0.8))) return [];
      return [{
        key, label, playerValue, rival: rival.name, rivalValue,
        status: rivalValue > playerValue ? "superado" : rivalValue === playerValue ? "igualado" : "cerca",
        newcomer: rival.debutYear >= 2019,
      }];
    }).sort((a, b) => Number(b.newcomer) - Number(a.newcomer) || b.rivalValue - a.rivalValue).slice(0, 4);
  });
}
