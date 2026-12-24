// Retirement rules and the frozen final numbers of a retired player.
import { buildSeasonRows, summarizeCareer, type CareerSeason } from "./careers";
import { canonicalClubKey } from "./career-history-data";
import { seasonStartYear } from "./career-history";
import { SIMULATION_END_YEAR } from "./career-simulation";

export { SIMULATION_END_YEAR };

/** Year of the last saved season, or null when no season has a usable year. */
export function retirementYear(seasons: CareerSeason[]): number | null {
  const years = seasons
    .map((season) => seasonStartYear(season.label))
    .filter((year): year is number => year !== null && year >= 2019 && year <= SIMULATION_END_YEAR);
  return years.length > 0 ? Math.max(...years) : null;
}

/** Why the player cannot retire yet, or null if he can. */
export function retirementBlocker(seasons: CareerSeason[]): string | null {
  if (seasons.length === 0) return "Carga al menos una temporada antes de retirar al jugador.";
  const unlabelled = seasons.filter((season) => seasonStartYear(season.label) === null).length;
  if (unlabelled > 0) return `Hay ${unlabelled} temporada(s) sin año válido (ej. 2030 o 2030/31). Complétalas antes del retiro.`;
  if (retirementYear(seasons) === null) return "El retiro debe ser en 2019 o después.";
  return null;
}

export interface ClubSpell {
  club: string;
  from: number;
  to: number;
  matches: number;
  goals: number;
  assists: number;
  titles: number;
}

/** Consecutive spells: a return to a former club is a new row. */
export function clubSpells(seasons: CareerSeason[]): ClubSpell[] {
  const spells: ClubSpell[] = [];
  for (const row of buildSeasonRows(seasons)) {
    const club = row.club?.trim() || "Sin club";
    const year = seasonStartYear(row.label) ?? 2018 + row.season_number;
    const last = spells.at(-1);
    const titles = Object.values(row.trophyCounts).reduce((a, b) => a + b, 0);
    if (last && canonicalClubKey(last.club) === canonicalClubKey(club)) {
      last.to = year;
      last.matches += row.matches;
      last.goals += row.goals;
      last.assists += row.assists;
      last.titles += titles;
    } else {
      spells.push({ club, from: year, to: year, matches: row.matches, goals: row.goals, assists: row.assists, titles });
    }
  }
  return spells;
}

export function finalNumbers(seasons: CareerSeason[]) {
  const sum = summarizeCareer(seasons);
  return {
    matches: sum.matches + sum.nt_matches,
    goals: sum.goals + sum.nt_goals,
    assists: sum.assists + sum.nt_assists,
    palmares: sum.palmares,
    individual: sum.individual,
  };
}
