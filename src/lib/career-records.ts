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
    { key: "goals_year", label: "Goles en un año (club + selección)", value: 91, holder: "Lionel Messi", year: 2012 },
    { key: "balon_oro", label: "Balones de Oro", value: 8, holder: "Lionel Messi", year: 2023 },
    { key: "botin_oro_europeo", label: "Botines de Oro europeos", value: 6, holder: "Lionel Messi", year: 2019 },
    { key: "champions", label: "Champions League", value: 6, holder: "Paco Gento / Carvajal / Modrić / Kroos / Nacho", year: 2024 },
    { key: "mundial", label: "Mundiales", value: 3, holder: "Pelé", year: 1970 },
  ].map((record) => ({ ...record, baseline: record.value, baselineHolder: record.holder }));
}

/** Updates absolute historical benchmarks; never invents rival goal statistics. */
export function advanceCareerRecords(
  records: CareerRecord[], rows: SeasonRow[], rivals: RivalSummary[], year: number, playerName: string,
): string[] {
  const news: string[] = [];
  for (const record of records) {
    const playerValue = record.key === "goals_year"
      ? rows.filter((row) => row.label?.match(/^\d{4}/)?.[0] === String(year)).reduce((sum, row) => sum + row.goals + row.nt_goals, 0)
      : rows.reduce((sum, row) => sum + (row.trophyCounts[record.key] ?? 0), 0);
    const candidates = [{ name: playerName, value: playerValue }];
    for (const rival of rivals) {
      const value = record.key === "balon_oro" ? rival.ballonDOr
        : record.key === "botin_oro_europeo" ? rival.goldenShoes
        : record.key === "champions" ? rival.champions
        : record.key === "mundial" ? rival.worldCups : 0;
      candidates.push({ name: rival.name, value });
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