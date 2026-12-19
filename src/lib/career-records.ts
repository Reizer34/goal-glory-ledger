import type { SeasonRow } from "./careers";
import type { RivalSummary } from "./career-simulation";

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
    { key: "copa_america_goals", label: "Goles en Copa América", value: 17, holder: "Norberto Méndez / Zizinho", year: 1957 },
  ].map((record) => ({ ...record, baseline: record.value, baselineHolder: record.holder }));
}

/** Updates absolute historical benchmarks from saved player data and simulated rival totals. */
export function advanceCareerRecords(
  records: CareerRecord[], rows: SeasonRow[], rivals: RivalSummary[], year: number, playerName: string,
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
            : record.key === "copa_america_goals"
              ? items.reduce((sum, row) => sum + (row.copa_america_goals ?? 0), 0)
              : items.reduce((sum, row) => sum + (row.trophyCounts[record.key] ?? 0), 0);
    const playerValue = valueForRows(rows);
    if (playerValue === record.value && valueForRows(rows.slice(0, -1)) < record.value && record.holder !== playerName) {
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
        : record.key === "copa_america_goals" ? rival.copaAmericaGoals : 0;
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