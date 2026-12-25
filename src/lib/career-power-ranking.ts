// PES-style general ranking: points carry over from year to year and fade,
// so teams rise with titles and good seasons and fall when they stop winning.
import { DEFUNCT_NATIONAL_TEAMS, canonicalClubKey, normalizeHistoricalName } from "./career-history-data";
import { seeded } from "./career-players";
import { allTeamHonours } from "./career-rankings";
import { ACTIVE_CLUBS, type RivalSummary, type WorldEvent } from "./career-simulation";
import type { TeamHonours } from "./career-team-honours";
import { TROPHIES, trophyPoints, type SeasonRow } from "./careers";

export const POWER_RANKING_START = 2026;
const FIRST_SIMULATED_YEAR = 2019;
/** Share of last year's points that a team keeps. */
const CARRY = 0.8;
/** Weight of the titles won before 2019 in the starting points. */
const HISTORY_WEIGHT = 0.1;

const NATIONAL_TEAMS = [
  "Argentina", "Brasil", "Uruguay", "Colombia", "Chile", "España", "Francia", "Alemania", "Inglaterra",
  "Italia", "Portugal", "Paraguay", "Perú", "Bolivia", "Países Bajos", "Dinamarca", "Grecia", "Croacia",
  "Ecuador", "Noruega",
];

export interface PowerEntry {
  key: string;
  name: string;
  points: number;
  titles: number;
  position: number;
  /** Places gained (positive) or lost against the previous year. */
  movement: number;
  mine: boolean;
}

export interface PowerRankingInput {
  newsEvents: Map<number, WorldEvent[]>;
  rivals: RivalSummary[];
  rows: SeasonRow[];
  rowYear: (row: SeasonRow) => number;
  myClub: string | null;
  myCountry: string | null;
  /** Seed of the career, so two careers do not share the same form swings. */
  seed: string;
  lastYear: number;
}

export type PowerTables = Map<number, { clubs: PowerEntry[]; countries: PowerEntry[] }>;

const POINTS = new Map(TROPHIES.map((t) => [t.key, trophyPoints(t)]));

function add(map: Map<string, number>, key: string, value: number) {
  if (value) map.set(key, (map.get(key) ?? 0) + value);
}

function rank(
  teams: TeamHonours[],
  year: number,
  points: Map<string, number>,
  previous: Map<string, number>,
  myKey: string | null,
): PowerEntry[] {
  return teams
    .map((team) => ({
      key: team.id,
      name: team.name,
      points: Math.round(points.get(team.id) ?? 0),
      titles: team.honours.reduce(
        (sum, h) => sum + h.historicalCount + h.careerYears.filter((y) => y <= year).length, 0,
      ),
    }))
    .filter((team) => team.points > 0 || team.key === myKey)
    .sort((a, b) => b.points - a.points || b.titles - a.titles || a.name.localeCompare(b.name))
    .map((team, index) => {
      const before = previous.get(team.key);
      return {
        ...team,
        position: index + 1,
        movement: before === undefined ? 0 : before - (index + 1),
        mine: team.key === myKey,
      };
    });
}

export function buildPowerRanking(input: PowerRankingInput): PowerTables {
  const { newsEvents, rivals, rows, rowYear, myClub, myCountry, seed, lastYear } = input;
  const myClubKey = myClub ? canonicalClubKey(myClub) : null;
  const myCountryKey = myCountry ? normalizeHistoricalName(myCountry) : null;
  const honours = allTeamHonours(
    newsEvents,
    rows.map((row) => row.club?.trim() ?? "").filter(Boolean),
    [...NATIONAL_TEAMS, ...(myCountry ? [myCountry] : [])],
  );
  const activeClubs = new Set(ACTIVE_CLUBS.map(canonicalClubKey));

  const starting = (team: TeamHonours) =>
    team.honours.reduce((sum, h) => sum + h.historicalCount * (POINTS.get(h.trophyKey) ?? 0), 0) * HISTORY_WEIGHT;
  const clubPoints = new Map(honours.clubs.map((team) => [team.id, starting(team)]));
  const countryPoints = new Map(honours.countries.map((team) => [team.id, starting(team)]));

  const countryTeams = honours.countries.filter((team) => !DEFUNCT_NATIONAL_TEAMS.has(team.id));
  const tables: PowerTables = new Map();
  let previousClubs = new Map<string, number>();
  let previousCountries = new Map<string, number>();

  for (let year = FIRST_SIMULATED_YEAR; year <= Math.max(lastYear, POWER_RANKING_START); year += 1) {
    const clubForm = new Map<string, number>();
    const countryForm = new Map<string, number>();

    for (const rival of rivals) {
      for (const season of rival.seasons) {
        if (season.year === year && season.club) {
          add(clubForm, canonicalClubKey(season.club), (season.goals + season.assists) * 0.3);
        }
      }
      const national = (rival.worldCupGoalsByYear[year] ?? 0) + (rival.copaAmericaGoalsByYear[year] ?? 0)
        + (rival.euroGoalsByYear[year] ?? 0) + (rival.otherNationalGoalsByYear[year] ?? 0);
      add(countryForm, normalizeHistoricalName(rival.nationality), national * 1.5);
    }
    for (const row of rows) {
      if (rowYear(row) !== year) continue;
      if (row.club?.trim()) add(clubForm, canonicalClubKey(row.club), (row.goals + row.assists) * 0.3);
      if (myCountryKey) add(countryForm, myCountryKey, (row.nt_goals + row.nt_assists) * 1.5);
    }

    const advance = (
      teams: TeamHonours[], points: Map<string, number>, form: Map<string, number>,
      isActive: (id: string) => boolean, swing: number,
    ) => {
      for (const team of teams) {
        const titles = team.honours.reduce(
          (sum, h) => sum + (h.careerYears.includes(year) ? POINTS.get(h.trophyKey) ?? 0 : 0), 0,
        );
        // Campaign of the year: only teams still competing get one.
        const campaign = isActive(team.id) ? seeded(`${seed}-${team.id}-${year}`) * swing : 0;
        points.set(team.id, (points.get(team.id) ?? 0) * CARRY + titles + (form.get(team.id) ?? 0) + campaign);
      }
    };
    advance(honours.clubs, clubPoints, clubForm, (id) => activeClubs.has(id) || id === myClubKey, 60);
    advance(countryTeams, countryPoints, countryForm, () => true, 40);

    const clubs = rank(honours.clubs, year, clubPoints, previousClubs, myClubKey);
    const countries = rank(countryTeams, year, countryPoints, previousCountries, myCountryKey);
    previousClubs = new Map(clubs.map((e) => [e.key, e.position]));
    previousCountries = new Map(countries.map((e) => [e.key, e.position]));
    if (year >= POWER_RANKING_START) tables.set(year, { clubs, countries });
  }
  return tables;
}
