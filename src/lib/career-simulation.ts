import { continentalOf } from "./confederation";
import { VETERAN_DEBUTS, VETERAN_HONOURS } from "./career-veteran-honours";
import { TROPHIES, type SeasonRow } from "./careers";
import { canonicalClubKey, nationalTeamDisplayName, normalizeHistoricalName } from "./career-history-data";
import {
  COPA_AMERICA_GOALS_2018, COPA_AMERICA_GOALS_BY_YEAR, EURO_GOALS_2018, EURO_GOALS_BY_YEAR, INTERNATIONAL_LAST_YEAR, REAL_DATA_END_YEAR, REAL_NATIONAL_GOALS, USE_CUSTOM_2026_RESULTS,
  VERIFIED_2026_AWARDS, VERIFIED_2026_COMPETITIONS, VERIFIED_2026_SCORERS,
  WORLD_CUP_GOALS_2018, WORLD_CUP_GOALS_BY_YEAR,
} from "./career-real-history";
import {
  REGENS, formRating, seeded, simulateSeason, talentOf, tournamentGoalsFor, type PlayerSeason,
} from "./career-players";
import { buildLegendPlan, finalWorldCup, levelBoost, VETERAN_STINTS } from "./career-legends";
import { buildPath, type PathSpell } from "./career-path";

export const SIMULATION_END_YEAR = 2062;

export interface SimulationSeason {
  row: SeasonRow;
  year: number | null;
}

export interface RivalEvent {
  id: string;
  rival: string;
  trophyKey: string;
  text: string;
}

export interface WorldEvent {
  id: string;
  trophyKey: string;
  kind: "competition" | "award" | "scorer" | "player" | "retirement";
  text: string;
  winner?: string;
  leagueKey?: string;
}

export interface RivalSummary {
  id: string;
  name: string;
  nationality: string;
  debutYear: number;
  ballonDOr: number;
  ballonYears: number[];
  goldenShoes: number;
  goldenShoeYears: number[];
  worldCups: number;
  worldCupYears: number[];
  worldCupGoals: number;
  copaAmericaGoals: number;
  euroGoals: number;
  euroGoalsByYear: Record<number, number>;
  totalGoals: number | null;
  champions: number;
  championsYears: number[];
  clubs: string[];
  note: string | null;
  birthYear: number;
  lastYear: number;
  fictional: boolean;
  /** Simulated club seasons since 2019. */
  seasons: PlayerSeason[];
  worldCupGoalsByYear: Record<number, number>;
  copaAmericaGoalsByYear: Record<number, number>;
  /** National-team goals outside the World Cup, Euro and Copa América (real data only). */
  otherNationalGoalsByYear: Record<number, number>;
  honours: { label: string; years: number[] }[];
  /** Club by club, with returns marked. */
  path: PathSpell[];
  retired: boolean;
}

export interface CareerSimulation {
  rivalEvents: Map<number, RivalEvent[]>;
  newsEvents: Map<number, WorldEvent[]>;
  rivals: RivalSummary[];
  /** Last simulated year: the player's last season or the spectator year, whichever is later. */
  horizonYear: number;
}

export interface SimulationOptions {
  /** Year reached in spectator mode. */
  worldYear?: number | null;
  /** Career id: makes the legends' numbers different in every career. */
  seed?: string;
  /** Year your player retired. */
  retiredYear?: number | null;
}

interface RivalProfile {
  id: string;
  name: string;
  nationality: string;
  birthYear: number;
  debutYear: number;
  lastYear: number;
  futureStart: number;
  transferOffset: number;
  baseBallons: number[];
  baseGoldenShoes: number[];
  baseWorldCups: number[];
  baseChampions: number[];
  baseTotalGoals?: number;
  stints: { start: number; club: string }[];
  fallbackClubs: string[];
}

const MESSI_BIRTH_YEAR = 1987;
const MESSI_LAST_BALLON_YEAR = 2025;
const MESSI_LAST_GOLDEN_SHOE_YEAR = MESSI_BIRTH_YEAR + 41;
const MESSI_BALLONS_BEFORE_2019 = [2009, 2010, 2011, 2012, 2015];
const MESSI_REAL_BALLON_YEARS = [2019, 2021, 2023];
const MESSI_GOLDEN_SHOES_BEFORE_2019 = [2010, 2012, 2013, 2017, 2018];
const MESSI_REAL_GOLDEN_SHOE_YEARS = [2019];

const OTHER_REAL_BALLON_WINNERS: Record<number, string> = {
  2020: "Robert Lewandowski",
  2022: "Karim Benzema",
  2024: "Rodri",
  2025: "Ousmane Dembélé", 2026: "Harry Kane",
};

const OTHER_REAL_GOLDEN_SHOE_WINNERS: Record<number, string> = {
  2020: "Ciro Immobile",
  2021: "Robert Lewandowski",
  2022: "Robert Lewandowski",
  2023: "Erling Haaland",
  2024: "Harry Kane",
  2025: "Kylian Mbappé", 2026: "Harry Kane",
};

/** Verified results plus the explicitly requested 2026 Libertadores override. */
const REAL_COMPETITION_WINNERS: Record<string, Record<number, string>> = {
  community_shield: { 2019: "Manchester City", 2020: "Arsenal", 2021: "Leicester City", 2022: "Liverpool", 2023: "Arsenal", 2024: "Manchester City", 2025: "Crystal Palace", 2026: "Arsenal" },
  efl_cup: { 2019: "Manchester City", 2020: "Manchester City", 2021: "Manchester City", 2022: "Liverpool", 2023: "Manchester United", 2024: "Liverpool", 2025: "Newcastle", 2026: "Manchester City" },
  supercopa_espana: { 2020: "Real Madrid", 2021: "Athletic Club", 2022: "Real Madrid", 2023: "Barcelona", 2024: "Real Madrid", 2025: "Barcelona", 2026: "Barcelona" },
  supercopa_italia: { 2019: "Lazio", 2020: "Juventus", 2021: "Inter", 2022: "Inter", 2023: "Inter", 2024: "Milan", 2025: "Napoli" },
  supercopa_alemania: { 2019: "Borussia Dortmund", 2020: "Bayern Múnich", 2021: "Bayern Múnich", 2022: "Bayern Múnich", 2023: "RB Leipzig", 2024: "Bayer Leverkusen", 2025: "Bayern Múnich" },
  trofeo_campeones_fracia: { 2019: "Paris Saint-Germain", 2020: "Paris Saint-Germain", 2021: "Lille", 2022: "Paris Saint-Germain", 2023: "Paris Saint-Germain", 2024: "Paris Saint-Germain", 2025: "Paris Saint-Germain", 2026: "Lens" },
  copa_chile: { 2019: "Colo Colo", 2021: "Colo Colo", 2022: "Magallanes", 2023: "Colo Colo", 2024: "Universidad de Chile", 2025: "Huachipato", 2026: "Universidad de Chile" },
  supercopa_chile: { 2019: "Universidad Católica", 2020: "Universidad Católica", 2021: "Universidad Católica", 2022: "Colo Colo", 2023: "Magallanes", 2024: "Colo Colo", 2025: "Universidad de Chile", 2026: "Coquimbo Unido" },
  copa_brasil: { 2019: "Athletico Paranaense", 2020: "Palmeiras", 2021: "Atlético Mineiro", 2022: "Flamengo", 2023: "São Paulo", 2024: "Flamengo", 2025: "Corinthians" },
  supercopa_brasil: { 2020: "Flamengo", 2021: "Flamengo", 2022: "Atlético Mineiro", 2023: "Palmeiras", 2024: "São Paulo", 2025: "Flamengo", 2026: "Corinthians" },
  copa_argentina: { 2025: "Independiente Rivadavia", 2026: "Boca Juniors" },
  champions: {
    2019: "Liverpool", 2020: "Bayern Múnich", 2021: "Chelsea", 2022: "Real Madrid",
    2023: "Manchester City", 2024: "Real Madrid", 2025: "Paris Saint-Germain",
  },
  libertadores: {
    2019: "Flamengo", 2020: "Palmeiras", 2021: "Palmeiras", 2022: "Flamengo",
    2023: "Fluminense", 2024: "Botafogo", 2025: "Flamengo", 2026: "Palmeiras",
  },
  europa_league: {
    2019: "Chelsea", 2020: "Sevilla", 2021: "Villarreal", 2022: "Eintracht Frankfurt",
    2023: "Sevilla", 2024: "Atalanta", 2025: "Tottenham",
  },
  conference_league: { 2022: "Roma", 2023: "West Ham", 2024: "Olympiacos", 2025: "Chelsea" },
  sudamericana: {
    2019: "Independiente del Valle", 2020: "Defensa y Justicia", 2021: "Athletico Paranaense",
    2022: "Independiente del Valle", 2023: "LDU Quito", 2024: "Racing", 2025: "Lanús",
  },
  supercopa_uefa: {
    2019: "Liverpool", 2020: "Bayern Múnich", 2021: "Chelsea", 2022: "Real Madrid",
    2023: "Manchester City", 2024: "Real Madrid", 2025: "Paris Saint-Germain",
  },
  intercontinental: {
    2019: "Liverpool", 2020: "Bayern Múnich", 2021: "Chelsea", 2022: "Real Madrid",
    2023: "Manchester City", 2024: "Real Madrid",
  },
  mundial_clubes: { 2025: "Chelsea" },
  premier: {
    2019: "Manchester City", 2020: "Liverpool", 2021: "Manchester City", 2022: "Manchester City",
    2023: "Manchester City", 2024: "Manchester City", 2025: "Liverpool",
  },
  serie_a: {
    2019: "Juventus", 2020: "Juventus", 2021: "Inter", 2022: "Milan", 2023: "Napoli",
    2024: "Inter", 2025: "Napoli",
  },
  laliga: {
    2019: "Barcelona", 2020: "Real Madrid", 2021: "Atlético de Madrid", 2022: "Real Madrid",
    2023: "Barcelona", 2024: "Real Madrid", 2025: "Barcelona",
  },
  bundesliga: {
    2019: "Bayern Múnich", 2020: "Bayern Múnich", 2021: "Bayern Múnich", 2022: "Bayern Múnich",
    2023: "Bayern Múnich", 2024: "Bayer Leverkusen", 2025: "Bayern Múnich",
  },
  ligue_1: {
    2019: "Paris Saint-Germain", 2020: "Paris Saint-Germain", 2021: "Lille",
    2022: "Paris Saint-Germain", 2023: "Paris Saint-Germain", 2024: "Paris Saint-Germain",
    2025: "Paris Saint-Germain",
  },
  primera_chile: {
    2019: "Universidad Católica", 2020: "Universidad Católica", 2021: "Universidad Católica",
    2022: "Colo Colo", 2023: "Huachipato", 2024: "Colo Colo", 2025: "Coquimbo Unido",
  },
  brasileirao: {
    2019: "Flamengo", 2020: "Flamengo", 2021: "Atlético Mineiro", 2022: "Palmeiras",
    2023: "Palmeiras", 2024: "Botafogo", 2025: "Flamengo",
  },
  liga_argentina: { 2019: "Racing", 2021: "River Plate", 2022: "Boca Juniors", 2023: "River Plate", 2024: "Vélez" },
  fa_cup: {
    2019: "Manchester City", 2020: "Arsenal", 2021: "Leicester City", 2022: "Liverpool",
    2023: "Manchester City", 2024: "Manchester United", 2025: "Crystal Palace",
  },
  copa_italia: { 2019: "Lazio", 2020: "Napoli", 2021: "Juventus", 2022: "Inter", 2023: "Inter", 2024: "Juventus", 2025: "Bologna" },
  copa_rey: {
    2019: "Valencia", 2020: "Real Sociedad", 2021: "Barcelona", 2022: "Real Betis",
    2023: "Real Madrid", 2024: "Athletic Club", 2025: "Barcelona",
  },
  dfb_pokal: {
    2019: "Bayern Múnich", 2020: "Bayern Múnich", 2021: "Borussia Dortmund",
    2022: "RB Leipzig", 2023: "RB Leipzig", 2024: "Bayer Leverkusen", 2025: "Stuttgart",
  },
  copa_fracia: {
    2019: "Rennes", 2020: "Paris Saint-Germain", 2021: "Paris Saint-Germain", 2022: "Nantes",
    2023: "Toulouse", 2024: "Paris Saint-Germain", 2025: "Paris Saint-Germain",
  },
};

/** Known runners-up preserve the real tournament context when the player's club won but did not save the title. */
const REAL_COMPETITION_RUNNER_UPS: Record<string, Record<number, string>> = {
  copa_chile: { 2019: "Universidad de Chile" },
  champions: {
    2019: "Tottenham", 2020: "Paris Saint-Germain", 2021: "Manchester City", 2022: "Liverpool",
    2023: "Inter", 2024: "Borussia Dortmund", 2025: "Inter",
  },
  libertadores: {
    2019: "River Plate", 2020: "Santos", 2021: "Flamengo", 2022: "Athletico Paranaense",
    2023: "Boca Juniors", 2024: "Atlético Mineiro", 2025: "Palmeiras",
  },
};

const REAL_INDIVIDUAL_WINNERS: Record<string, Record<number, string>> = {
  the_best: {
    2019: "Lionel Messi", 2020: "Robert Lewandowski", 2021: "Robert Lewandowski",
    2022: "Lionel Messi", 2023: "Lionel Messi", 2024: "Vinícius Júnior", 2025: "Ousmane Dembélé",
  },
  golden_boy: {
    2019: "João Félix", 2020: "Erling Haaland", 2021: "Pedri", 2022: "Gavi",
    2023: "Jude Bellingham", 2024: "Lamine Yamal", 2025: "Désiré Doué",
  },
  puskas: {
    2019: "Dániel Zsóri", 2020: "Son Heung-min", 2021: "Erik Lamela", 2022: "Marcin Oleksy",
    2023: "Guilherme Madruga", 2024: "Alejandro Garnacho", 2025: "Santiago Montiel",
  },
  gerd_muller: {
    2021: "Robert Lewandowski", 2022: "Robert Lewandowski", 2023: "Erling Haaland", 2024: "Harry Kane",
  },
  balon_oro_mundial: { 2022: "Lionel Messi" },
  bota_oro_mundial: { 2022: "Kylian Mbappé" },
  mejor_jugador_champions: {
    2019: "Virgil van Dijk", 2020: "Robert Lewandowski", 2021: "Jorginho", 2022: "Karim Benzema",
    2023: "Rodri", 2024: "Vinícius Júnior", 2025: "Ousmane Dembélé",
  },
  mejor_jugador_libertadores: { 2019: "Gabriel Barbosa", 2020: "Marinho", 2021: "Gustavo Gómez", 2022: "Pedro", 2023: "Germán Cano", 2024: "Luiz Henrique" },
  balon_oro_mundial_clubes: { 2025: "Cole Palmer" },
};

const REAL_LEAGUE_SCORERS: Record<string, Record<number, string>> = {
  goleador_premier: {
    2019: "Mohamed Salah", 2020: "Jamie Vardy", 2021: "Harry Kane", 2022: "Son Heung-min",
    2023: "Erling Haaland", 2024: "Erling Haaland", 2025: "Mohamed Salah",
  },
  goleador_serie_a: {
    2019: "Fabio Quagliarella", 2020: "Ciro Immobile", 2021: "Cristiano Ronaldo", 2022: "Ciro Immobile",
    2023: "Victor Osimhen", 2024: "Lautaro Martínez", 2025: "Mateo Retegui",
  },
  goleador_laliga: {
    2019: "Lionel Messi", 2020: "Lionel Messi", 2021: "Lionel Messi", 2022: "Karim Benzema",
    2023: "Robert Lewandowski", 2024: "Artem Dovbyk", 2025: "Kylian Mbappé",
  },
  goleador_bundesliga: {
    2019: "Robert Lewandowski", 2020: "Robert Lewandowski", 2021: "Robert Lewandowski",
    2022: "Robert Lewandowski", 2023: "Niclas Füllkrug", 2024: "Harry Kane", 2025: "Harry Kane",
  },
  goleador_ligue_1: {
    2019: "Kylian Mbappé", 2020: "Kylian Mbappé", 2021: "Kylian Mbappé", 2022: "Kylian Mbappé",
    2023: "Kylian Mbappé", 2024: "Kylian Mbappé", 2025: "Ousmane Dembélé",
  },
};

/** Real domestic cups and Argentine leagues: the supercups are played with these winners. */
const REAL_CUPS: Record<string, Record<number, string>> = {
  fa_cup: { 2019: "Manchester City", 2020: "Arsenal", 2021: "Leicester City", 2022: "Liverpool", 2023: "Manchester City", 2024: "Manchester United", 2025: "Crystal Palace" },
  copa_rey: { 2019: "Valencia", 2020: "Real Sociedad", 2021: "Barcelona", 2022: "Real Betis", 2023: "Real Madrid", 2024: "Athletic Club", 2025: "Barcelona" },
  copa_italia: { 2019: "Lazio", 2020: "Napoli", 2021: "Juventus", 2022: "Inter", 2023: "Inter", 2024: "Juventus", 2025: "Bologna" },
  dfb_pokal: { 2019: "Bayern Múnich", 2020: "Bayern Múnich", 2021: "Borussia Dortmund", 2022: "RB Leipzig", 2023: "RB Leipzig", 2024: "Bayer Leverkusen", 2025: "Stuttgart", 2026: "Bayern Múnich" },
  copa_fracia: { 2019: "Rennes", 2020: "Paris Saint-Germain", 2021: "Paris Saint-Germain", 2022: "Nantes", 2023: "Toulouse", 2024: "Paris Saint-Germain", 2025: "Paris Saint-Germain", 2026: "Lens" },
  liga_argentina: { 2019: "Racing", 2020: "Boca Juniors", 2021: "River Plate", 2022: "Boca Juniors", 2023: "River Plate", 2024: "Vélez" },
  copa_argentina: { 2019: "River Plate", 2021: "Boca Juniors", 2022: "Patronato", 2023: "Estudiantes", 2024: "Central Córdoba" },
};
for (const [key, winners] of Object.entries(REAL_CUPS)) {
  REAL_COMPETITION_WINNERS[key] = { ...winners, ...REAL_COMPETITION_WINNERS[key] };
}

/** Earlier hand-picked 2026 choices; see USE_CUSTOM_2026_RESULTS. */
const CUSTOM_2026_COMPETITIONS: Record<string, string> = {
  champions: "Manchester City", europa_league: "Tottenham Hotspur", conference_league: "Chelsea",
  supercopa_uefa: "Real Madrid", intercontinental: "Barcelona", libertadores: "Palmeiras",
  sudamericana: "Lanús", recopa_sudamericana: "Nacional", premier: "Liverpool",
  fa_cup: "Crystal Palace", community_shield: "Crystal Palace", efl_cup: "Newcastle United",
};
const CUSTOM_2026_AWARDS: Record<string, string> = {
  balon_oro_mundial: "Lamine Yamal", bota_oro_mundial: "Kylian Mbappé", mejor_jugador_champions: "Rodri",
  mejor_jugador_libertadores: "Estêvão", the_best: "Harry Kane", golden_boy: "Endrick",
  puskas: "Bukayo Saka", gerd_muller: "Harry Kane",
};
const CUSTOM_2026_SCORERS: Record<string, string> = {
  goleador_premier: "Erling Haaland", goleador_laliga: "Kylian Mbappé", goleador_serie_a: "Mateo Retegui",
  goleador_bundesliga: "Harry Kane", goleador_ligue_1: "Ousmane Dembélé",
  goleador_primera_chile: "Fernando Zampedri", goleador_brasileirao: "Yuri Alberto", goleador_liga_argentina: "Miguel Borja",
};

function merge2026(custom: Record<string, string>, verified: Record<string, string>): Record<string, string> {
  return USE_CUSTOM_2026_RESULTS ? { ...verified, ...custom } : { ...custom, ...verified };
}
const FIXED_2026_COMPETITIONS = merge2026(CUSTOM_2026_COMPETITIONS, VERIFIED_2026_COMPETITIONS);
const FIXED_2026_AWARDS = merge2026(CUSTOM_2026_AWARDS, VERIFIED_2026_AWARDS);
const FIXED_2026_SCORERS = merge2026(CUSTOM_2026_SCORERS, VERIFIED_2026_SCORERS);

const CHAMPIONS_CLUBS = ["Real Madrid", "Manchester City", "Barcelona", "Bayern Múnich", "Paris Saint-Germain", "Liverpool"];
const LIBERTADORES_CLUBS = ["Flamengo", "Palmeiras", "River Plate", "Boca Juniors", "Nacional"];
const WORLD_CUP_WINNERS = ["Francia", "España", "Brasil", "Argentina", "Alemania", "Inglaterra"];
const FUTURE_STARS = [
  "mbappe", "haaland", "lamine", "bellingham", "pedri", "rodri", "vinicius", "wirtz",
  "endrick", "estevao", "arda", "cubarsi", "musiala", "palmer", "saka",
  "cr7junior", "messijunior", "mateomessi", "ciromessi", "tashi", "amani",
] as const;

function youngRival(id: string, name: string, nationality: string, birthYear: number, debutYear: number, club: string): RivalProfile {
  return {
    id, name, nationality, birthYear, debutYear, lastYear: birthYear + 40,
    futureStart: Math.max(2030, debutYear + 3), transferOffset: birthYear % 3,
    baseBallons: [], baseGoldenShoes: [], baseWorldCups: [], baseChampions: [],
    stints: [{ start: debutYear, club }], fallbackClubs: [club, "Real Madrid", "Manchester City", "Barcelona"],
  };
}

const RIVAL_PROFILES: RivalProfile[] = [
  { ...youngRival("neymar", "Neymar", "Brasil", 1992, 2009, "Paris Saint-Germain"), baseChampions: [2015], lastYear: 2032, stints: [{ start: 2017, club: "Paris Saint-Germain" }, { start: 2023, club: "Al Hilal" }, { start: 2025, club: "Santos" }] },
  { ...youngRival("modric", "Luka Modrić", "Croacia", 1985, 2003, "Real Madrid"), baseBallons: [2018], baseChampions: [2014, 2016, 2017, 2018], lastYear: 2027, stints: [{ start: 2012, club: "Real Madrid" }, { start: 2025, club: "Milan" }] },
  { ...youngRival("benzema", "Karim Benzema", "Francia", 1987, 2004, "Real Madrid"), baseChampions: [2014, 2016, 2017, 2018], lastYear: 2028, stints: [{ start: 2009, club: "Real Madrid" }, { start: 2023, club: "Al Ittihad" }, { start: 2026, club: "Al Hilal" }] },
  { ...youngRival("kane", "Harry Kane", "Inglaterra", 1993, 2009, "Tottenham"), stints: [{ start: 2009, club: "Tottenham" }, { start: 2023, club: "Bayern Múnich" }] },
  {
    id: "messi", name: "Lionel Messi", nationality: "Argentina", birthYear: 1987,
    debutYear: 2019, lastYear: 2028, futureStart: 2030, transferOffset: 0,
    baseBallons: MESSI_BALLONS_BEFORE_2019,
    baseGoldenShoes: MESSI_GOLDEN_SHOES_BEFORE_2019,
    baseWorldCups: [], baseChampions: [2006, 2009, 2011, 2015], baseTotalGoals: 638,
    stints: [{ start: 2018, club: "Barcelona" }, { start: 2021, club: "Paris Saint-Germain" }, { start: 2023, club: "Inter Miami" }],
    fallbackClubs: ["Inter Miami", "Barcelona"],
  },
  {
    id: "cristiano", name: "Cristiano Ronaldo", nationality: "Portugal", birthYear: 1985,
    debutYear: 2019, lastYear: 2028, futureStart: 2030, transferOffset: 1,
    baseBallons: [2008, 2013, 2014, 2016, 2017],
    baseGoldenShoes: [2008, 2011, 2014, 2015],
    baseWorldCups: [], baseChampions: [2008, 2014, 2016, 2017, 2018], baseTotalGoals: 672,
    stints: [{ start: 2018, club: "Juventus" }, { start: 2021, club: "Manchester United" }, { start: 2023, club: "Al Nassr" }],
    fallbackClubs: ["Al Nassr", "Sporting CP"],
  },
  {
    id: "mbappe", name: "Kylian Mbappé", nationality: "Francia", birthYear: 1998,
    debutYear: 2019, lastYear: 2039, futureStart: 2031, transferOffset: 0,
    baseBallons: [], baseGoldenShoes: [], baseWorldCups: [2018], baseChampions: [],
    stints: [{ start: 2018, club: "Paris Saint-Germain" }, { start: 2024, club: "Real Madrid" }],
    fallbackClubs: ["Real Madrid", "Manchester City", "Bayern Múnich"],
  },
  {
    id: "haaland", name: "Erling Haaland", nationality: "Noruega", birthYear: 2000,
    debutYear: 2019, lastYear: 2041, futureStart: 2030, transferOffset: 1,
    baseBallons: [], baseGoldenShoes: [], baseWorldCups: [], baseChampions: [],
    stints: [{ start: 2018, club: "Molde" }, { start: 2019, club: "Red Bull Salzburgo" }, { start: 2020, club: "Borussia Dortmund" }, { start: 2022, club: "Manchester City" }],
    fallbackClubs: ["Manchester City", "Real Madrid", "Bayern Múnich"],
  },
  {
    id: "lamine", name: "Lamine Yamal", nationality: "España", birthYear: 2007,
    debutYear: 2023, lastYear: 2048, futureStart: 2033, transferOffset: 2,
    baseBallons: [], baseGoldenShoes: [], baseWorldCups: [], baseChampions: [],
    stints: [{ start: 2023, club: "Barcelona" }],
    fallbackClubs: ["Barcelona", "Paris Saint-Germain", "Arsenal"],
  },
  { ...youngRival("bellingham", "Jude Bellingham", "Inglaterra", 2003, 2019, "Birmingham City"), stints: [{ start: 2018, club: "Birmingham City" }, { start: 2019, club: "Birmingham City" }, { start: 2020, club: "Borussia Dortmund" }, { start: 2023, club: "Real Madrid" }] },
  { ...youngRival("pedri", "Pedri", "España", 2002, 2020, "Barcelona"), stints: [{ start: 2019, club: "Las Palmas" }, { start: 2020, club: "Barcelona" }] },
  { ...youngRival("rodri", "Rodri", "España", 1996, 2019, "Manchester City"), stints: [{ start: 2018, club: "Atlético de Madrid" }, { start: 2019, club: "Manchester City" }] },
  youngRival("vinicius", "Vinícius Júnior", "Brasil", 2000, 2019, "Real Madrid"),
  { ...youngRival("wirtz", "Florian Wirtz", "Alemania", 2003, 2020, "Bayer Leverkusen"), stints: [{ start: 2020, club: "Bayer Leverkusen" }, { start: 2025, club: "Liverpool" }] },
  { ...youngRival("endrick", "Endrick", "Brasil", 2006, 2022, "Palmeiras"), stints: [{ start: 2022, club: "Palmeiras" }, { start: 2024, club: "Real Madrid" }] },
  { ...youngRival("estevao", "Estevão", "Brasil", 2007, 2024, "Palmeiras"), stints: [{ start: 2024, club: "Palmeiras" }, { start: 2025, club: "Chelsea" }] },
  { ...youngRival("arda", "Arda Güler", "Turquía", 2005, 2021, "Fenerbahçe"), stints: [{ start: 2021, club: "Fenerbahçe" }, { start: 2023, club: "Real Madrid" }] },
  youngRival("cubarsi", "Pau Cubarsí", "España", 2007, 2024, "Barcelona"),
  youngRival("musiala", "Jamal Musiala", "Alemania", 2003, 2020, "Bayern Múnich"),
  { ...youngRival("palmer", "Cole Palmer", "Inglaterra", 2002, 2019, "Manchester City"), stints: [{ start: 2018, club: "Manchester City" }, { start: 2023, club: "Chelsea" }] },
  youngRival("saka", "Bukayo Saka", "Inglaterra", 2001, 2019, "Arsenal"),
  {
    ...youngRival("lewandowski", "Robert Lewandowski", "Polonia", 1988, 2019, "Bayern Múnich"),
    lastYear: 2028,
    stints: [{ start: 2018, club: "Bayern Múnich" }, { start: 2022, club: "Barcelona" }, { start: 2026, club: "Chicago Fire" }],
    fallbackClubs: ["Barcelona", "Bayern Múnich"],
  },
  youngRival("cr7junior", "Cristiano Ronaldo Jr.", "Portugal", 2010, 2027, "Sporting CP"),
  youngRival("messijunior", "Thiago Messi", "Argentina", 2012, 2029, "Barcelona"),
  youngRival("mateomessi", "Mateo Messi", "Argentina", 2015, 2032, "Barcelona"),
  youngRival("ciromessi", "Ciro Messi", "Argentina", 2018, 2035, "Barcelona"),
  youngRival("tashi", "Tashi Dorji", "Bután", 2014, 2032, "Arsenal"),
  youngRival("amani", "Amani Niyonzima", "Ruanda", 2016, 2034, "Paris Saint-Germain"),
  ...REGENS.map((regen) => ({
    ...youngRival(regen.id, regen.name, regen.nationality, regen.birthYear, regen.debutYear, regen.club),
    lastYear: regen.lastYear,
    futureStart: regen.debutYear + 4,
    fallbackClubs: [regen.club, "Real Madrid", "Manchester City", "Barcelona", "Bayern Múnich"],
  })),
].map((profile) => ({
  ...profile,
  debutYear: VETERAN_DEBUTS[profile.id] ?? profile.debutYear,
  // Players who only had the generic "40th birthday" retire at a realistic 34–38 instead.
  lastYear: profile.lastYear === profile.birthYear + 40
    ? profile.birthYear + 34 + Math.floor(seeded(`${profile.id}-end`) * 5)
    : profile.lastYear,
}));

const LEAGUES = [
  { key: "goleador_premier", label: "la Premier League", clubs: ["Arsenal", "Chelsea", "Liverpool", "Manchester City", "Manchester United", "Tottenham", "Newcastle", "Crystal Palace", "Leicester City"], fallbacks: ["Mohamed Salah", "Alexander Isak", "Cole Palmer", "Bukayo Saka"] },
  { key: "goleador_serie_a", label: "la Serie A", clubs: ["Juventus", "Milan", "Napoli", "Roma", "Inter", "Lazio", "Atalanta", "Bologna"], fallbacks: ["Lautaro Martínez", "Victor Osimhen", "Dušan Vlahović", "Mateo Retegui"] },
  { key: "goleador_laliga", label: "LaLiga", clubs: ["Real Madrid", "Barcelona", "Atlético de Madrid", "Sevilla", "Villarreal", "Valencia", "Real Sociedad", "Real Betis", "Athletic Club"], fallbacks: ["Karim Benzema", "Vinícius Júnior", "Antoine Griezmann", "Artem Dovbyk"] },
  { key: "goleador_bundesliga", label: "la Bundesliga", clubs: ["Bayern Múnich", "Bayern Munich", "Borussia Dortmund", "Bayer Leverkusen", "Eintracht Frankfurt", "RB Leipzig", "Stuttgart"], fallbacks: ["Harry Kane", "Serhou Guirassy", "Patrik Schick", "Nick Woltemade"] },
  { key: "goleador_ligue_1", label: "la Ligue 1", clubs: ["Paris Saint-Germain", "PSG", "Olympique de Marsella", "Mónaco", "Lille", "Rennes", "Nantes", "Toulouse"], fallbacks: ["Ousmane Dembélé", "Jonathan David", "Mason Greenwood", "Bradley Barcola"] },
  { key: "goleador_primera_chile", label: "la Primera División de Chile", clubs: ["Colo Colo", "Colo-Colo", "Universidad de Chile", "Universidad Católica", "Cobreloa", "Huachipato"], fallbacks: ["Fernando Zampedri", "Gonzalo Sosa", "Lucas Di Yorio", "Maximiliano Salas"] },
  { key: "goleador_brasileirao", label: "el Brasileirão", clubs: ["Flamengo", "Palmeiras", "Botafogo", "Fluminense", "Atlético Mineiro", "Athletico Paranaense", "São Paulo"], fallbacks: ["Pedro", "Kaio Jorge", "Yuri Alberto", "Flaco López"] },
  { key: "goleador_liga_argentina", label: "la Liga de Argentina", clubs: ["River Plate", "Boca Juniors", "Racing", "Independiente", "Vélez"], fallbacks: ["Adrián Martínez", "Miguel Borja", "Franco Jara", "Gonzalo Montiel"] },
] as const;

/** Clubs that are still competing in this simulation. */
export const ACTIVE_CLUBS: string[] = [...LEAGUES.flatMap((league) => [...league.clubs]), ...CHAMPIONS_CLUBS, ...LIBERTADORES_CLUBS];

const LEGEND_EXTERNAL_HONOURS = [
  { profileId: "messi", year: 2023, club: "Inter Miami", label: "Leagues Cup" },
  { profileId: "messi", year: 2024, club: "Inter Miami", label: "Supporters' Shield" },
  { profileId: "cristiano", year: 2023, club: "Al Nassr", label: "Campeonato de Clubes Árabes" },
] as const;

function addToMap<T>(map: Map<number, T[]>, year: number, value: T) {
  map.set(year, [...(map.get(year) ?? []), value]);
}

function yearsWinning(rows: { row: SeasonRow; year: number }[], trophyKey: string): Set<number> {
  return new Set(rows.filter(({ row }) => (row.trophyCounts[trophyKey] ?? 0) > 0).map(({ year }) => year));
}

/**
 * A real award the player took moves to the next year he leaves free.
 * It walks forward one year at a time, so simulating further never rewrites the past.
 */
function assignMovedAwardYears(
  realYears: number[],
  playerYears: Set<number>,
  currentYear: number,
  finalCompensationYear: number,
): { years: number[]; movedFrom: Map<number, number> } {
  const years: number[] = [];
  const movedFrom = new Map<number, number>();
  const owed: number[] = [];
  for (let year = 2019; year <= Math.min(currentYear, finalCompensationYear); year += 1) {
    const real = realYears.includes(year);
    if (playerYears.has(year)) {
      if (real) owed.push(year);
      continue;
    }
    if (real) years.push(year);
    else if (owed.length > 0) {
      years.push(year);
      movedFrom.set(year, owed.shift()!);
    }
  }
  return { years, movedFrom };
}

function profileClub(profile: RivalProfile, year: number): string | null {
  if (year < profile.debutYear || year > profile.lastYear) return null;
  const base = [...profile.stints].reverse().find((stint) => stint.start <= year)?.club ?? null;
  if (year < profile.futureStart) return base;
  const period = Math.floor((year - profile.futureStart) / 5);
  return profile.fallbackClubs[(period + profile.transferOffset) % profile.fallbackClubs.length] ?? base;
}

const STAR_PROFILE_IDS = new Set<string>([
  ...FUTURE_STARS, ...REGENS.map((regen) => regen.id), "neymar", "kane", "messi", "cristiano", "lewandowski", "benzema",
]);

function clubStarPower(club: string, year: number): number {
  const normalized = normalizeHistoricalName(club);
  // Stars count according to their level that year, so ageing squads lose weight.
  return RIVAL_PROFILES.filter((profile) =>
    STAR_PROFILE_IDS.has(profile.id) && normalizeHistoricalName(profileClub(profile, year) ?? "") === normalized,
  ).reduce((sum, profile) => sum + (year <= REAL_DATA_END_YEAR ? 1 : Math.max(0, formRating(profile.id, profile.birthYear, year) - 60) / 30), 0);
}

function playsForCountry(id: string, year: number): boolean {
  return year <= (INTERNATIONAL_LAST_YEAR[id] ?? Infinity);
}

function countryStarPower(country: string, year: number): number {
  return RIVAL_PROFILES.filter((profile) =>
    STAR_PROFILE_IDS.has(profile.id) && profile.nationality === country && profileClub(profile, year) && playsForCountry(profile.id, year),
  ).reduce((sum, profile) => sum + (year <= REAL_DATA_END_YEAR ? 1 : Math.max(0, formRating(profile.id, profile.birthYear, year) - 60) / 30), 0);
}

/** Stable weighted draws make star-stacked teams strong without making them unbeatable. */
function weightedClubChoice(pool: string[], year: number, trophyKey: string): string | null {
  if (pool.length === 0) return null;
  const weights = pool.map((club) => {
    const stars = clubStarPower(club, year);
    // In simulated years stars help, but no club is allowed to monopolise a competition.
    return year > REAL_DATA_END_YEAR ? 1 + Math.min(stars, 3) * 0.9 : 1 + stars * stars * 4;
  });
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let draw = seeded(`${trophyKey}-${year}`) * total;
  for (let index = 0; index < pool.length; index += 1) {
    draw -= weights[index] ?? 0;
    if (draw < 0) return pool[index] ?? null;
  }
  return pool[0] ?? null;
}

function weightedCountryChoice(pool: string[], year: number, trophyKey: string): string | null {
  if (pool.length === 0) return null;
  const weights = pool.map((country) => {
    const stars = countryStarPower(country, year);
    return 1 + stars * stars * 3;
  });
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let draw = year <= REAL_DATA_END_YEAR ? (year * 29 + trophyKey.length * 13) % total : seeded(`${trophyKey}-${year}`) * total;
  for (let index = 0; index < pool.length; index += 1) {
    draw -= weights[index] ?? 0;
    if (draw < 0) return pool[index] ?? null;
  }
  return pool[0] ?? null;
}

function clubBelongsToLeague(club: string | null, league: (typeof LEAGUES)[number]): boolean {
  if (!club) return false;
  const normalized = normalizeHistoricalName(club);
  return league.clubs.some((name) => normalizeHistoricalName(name) === normalized);
}

function isClubWorldCupYear(year: number): boolean {
  return year >= 2025 && (year - 2025) % 4 === 0;
}

/**
 * Tournaments played between the winners of the previous year. `realOffset` points to the
 * real edition contested by those same winners (-1: it was played the summer before).
 */
const DERIVED_TITLES: Record<string, { from: [string, string]; realOffset: number }> = {
  supercopa_uefa: { from: ["champions", "europa_league"], realOffset: -1 },
  recopa_sudamericana: { from: ["libertadores", "sudamericana"], realOffset: 0 },
  intercontinental: { from: ["champions", "libertadores"], realOffset: -1 },
  community_shield: { from: ["premier", "fa_cup"], realOffset: -1 },
  supercopa_italia: { from: ["serie_a", "copa_italia"], realOffset: -1 },
  supercopa_espana: { from: ["laliga", "copa_rey"], realOffset: 0 },
  supercopa_alemania: { from: ["bundesliga", "dfb_pokal"], realOffset: -1 },
  trofeo_campeones_fracia: { from: ["ligue_1", "copa_fracia"], realOffset: -1 },
  supercopa_chile: { from: ["primera_chile", "copa_chile"], realOffset: 0 },
  supercopa_brasil: { from: ["brasileirao", "copa_brasil"], realOffset: 0 },
  supercopa_argentina: { from: ["liga_argentina", "copa_argentina"], realOffset: 0 },
};

/** Real winners of 2018, needed by the tournaments of 2019. */
const WINNERS_2018: Record<string, string> = {
  champions: "Real Madrid", europa_league: "Atlético de Madrid", libertadores: "River Plate",
  sudamericana: "Athletico Paranaense", premier: "Manchester City", fa_cup: "Chelsea",
  serie_a: "Juventus", copa_italia: "Juventus", laliga: "Barcelona", copa_rey: "Barcelona",
  bundesliga: "Bayern Múnich", dfb_pokal: "Eintracht Frankfurt", ligue_1: "Paris Saint-Germain",
  copa_fracia: "Paris Saint-Germain", primera_chile: "Universidad Católica", copa_chile: "Palestino",
  brasileirao: "Palmeiras", copa_brasil: "Cruzeiro", liga_argentina: "Boca Juniors", copa_argentina: "Rosario Central",
  // Supercups played in 2018.
  supercopa_uefa: "Atlético de Madrid", community_shield: "Manchester City", supercopa_italia: "Juventus",
  supercopa_alemania: "Bayern Múnich", trofeo_campeones_fracia: "Paris Saint-Germain", intercontinental: "Real Madrid",
};

function realResult(trophyKey: string, year: number): string | undefined {
  if (year === 2018) return WINNERS_2018[trophyKey];
  const fixed = year === 2026 ? FIXED_2026_COMPETITIONS[trophyKey] : undefined;
  return fixed ?? REAL_COMPETITION_WINNERS[trophyKey]?.[year];
}

const sameClubName = (a: string, b: string) => canonicalClubKey(a) === canonicalClubKey(b);

function defaultPool(trophyKey: string): readonly string[] {
  const country = TROPHIES.find((trophy) => trophy.key === trophyKey)?.country;
  const domesticIndex = ["inglaterra", "italia", "espana", "alemania", "francia", "chile", "brasil", "argentina"].indexOf(country ?? "");
  return domesticIndex >= 0
    ? LEAGUES[domesticIndex]?.clubs ?? CHAMPIONS_CLUBS
    : country === "sudamerica"
      ? LIBERTADORES_CLUBS
      : country === "mundo"
        ? [...CHAMPIONS_CLUBS, ...LIBERTADORES_CLUBS]
        : CHAMPIONS_CLUBS;
}

/**
 * Winner of a supercup or similar: always one of the two champions of this career's
 * previous year (a double winner faces the runner-up), unless your player saved it.
 */
function derivedWinner(
  year: number,
  trophyKey: string,
  rows: { row: SeasonRow; year: number }[],
  won: Map<string, Map<number, string>>,
): { winner: string; rival: string | null } {
  const rule = DERIVED_TITLES[trophyKey]!;
  const previous = (key: string) => (year - 1 === 2018 ? WINNERS_2018[key] : won.get(key)?.get(year - 1));
  const [first, second] = rule.from.map(previous);
  const real = realResult(trophyKey, year + rule.realOffset);
  const one = first ?? second ?? defaultPool(trophyKey)[0]!;
  let two = first ? second : undefined;
  if (!two || sameClubName(one, two)) {
    const realChampion = realResult(rule.from[0], year - 1);
    const unchanged = realChampion !== undefined && sameClubName(realChampion, one);
    two = unchanged && real && !sameClubName(real, one)
      ? real
      : weightedClubChoice(defaultPool(trophyKey).filter((club) => !sameClubName(club, one)), year, `${trophyKey}-rival`) ?? "Otro club";
  }
  const pair = [one, two];
  const other = (club: string) => pair.find((item) => !sameClubName(item, club)) ?? null;

  const mine = rows.find(({ row }) => (row.trophyCounts[trophyKey] ?? 0) > 0 && row.club?.trim())?.row.club?.trim();
  if (mine) return { winner: mine, rival: pair.some((club) => sameClubName(club, mine)) ? other(mine) : null };

  // A club your player belonged to cannot win what he did not register.
  const myClubs = rows.map(({ row }) => row.club?.trim() ?? "").filter(Boolean);
  const free = pair.filter((club) => !myClubs.some((mineClub) => sameClubName(mineClub, club)));
  const eligible = free.length > 0 ? free : pair;
  const winner = eligible.find((club) => real !== undefined && sameClubName(club, real))
    ?? weightedClubChoice(eligible, year, trophyKey) ?? one;
  return { winner, rival: other(winner) };
}

/** The Club World Cup is won by a continental champion of the previous four years. */
function clubWorldCupWinner(
  year: number,
  rows: { row: SeasonRow; year: number }[],
  won: Map<string, Map<number, string>>,
): string {
  const mine = rows.find(({ row }) => (row.trophyCounts["mundial_clubes"] ?? 0) > 0 && row.club?.trim())?.row.club?.trim();
  if (mine) return mine;
  const myClubs = rows.map(({ row }) => row.club?.trim() ?? "").filter(Boolean);
  const qualified = ["champions", "libertadores"].flatMap((key) =>
    [1, 2, 3, 4].map((back) => won.get(key)?.get(year - back)).filter((club): club is string => !!club),
  );
  const unique = [...new Map(qualified.map((club) => [canonicalClubKey(club), club])).values()]
    .filter((club) => !myClubs.some((mineClub) => sameClubName(mineClub, club)));
  const real = realResult("mundial_clubes", year);
  return unique.find((club) => real !== undefined && sameClubName(club, real))
    ?? weightedClubChoice(unique, year, "mundial_clubes") ?? "Otro club";
}

const YOUTH_TOURNAMENTS: {
  key: string;
  maxAge: number;
  held: (year: number) => boolean;
  real: Record<number, string>;
  pool: string[];
}[] = [
  {
    key: "mundial_sub17", maxAge: 17,
    held: (year) => year === 2019 || year === 2023 || year >= 2025,
    real: { 2019: "Brasil", 2023: "Alemania", 2025: "Portugal", 2026: "Italia" },
    pool: ["Nigeria", "Brasil", "México", "Francia", "España", "Alemania", "Inglaterra", "Portugal", "Argentina", "Ghana", "Italia"],
  },
  {
    key: "mundial_sub20", maxAge: 20,
    held: (year) => year === 2019 || (year >= 2023 && year % 2 === 1),
    real: { 2019: "Ucrania", 2023: "Uruguay", 2025: "Marruecos" },
    pool: ["Argentina", "Brasil", "Francia", "España", "Inglaterra", "Portugal", "Uruguay", "Italia", "Colombia", "Ghana", "Nigeria", "Alemania"],
  },
  {
    key: "sudamericano_sub20", maxAge: 20,
    held: (year) => year === 2019 || (year >= 2023 && year % 2 === 1),
    real: { 2019: "Ecuador", 2023: "Brasil", 2025: "Brasil" },
    // Repeated names weigh more.
    pool: ["Brasil", "Brasil", "Brasil", "Argentina", "Argentina", "Uruguay", "Uruguay", "Colombia", "Ecuador", "Paraguay", "Chile"],
  },
];
const YOUTH_KEYS = new Set(YOUTH_TOURNAMENTS.map((item) => item.key));

function competitionWinner(
  year: number,
  trophyKey: string,
  rows: { row: SeasonRow; year: number }[],
): string {
  const playerRow = rows.find(({ row }) => (row.trophyCounts[trophyKey] ?? 0) > 0 && row.club?.trim());
  const currentClubs = rows.map(({ row }) => normalizeHistoricalName(row.club?.trim() ?? ""));
  if (playerRow?.row.club?.trim()) return playerRow.row.club.trim();

  const real = year === 2026 ? FIXED_2026_COMPETITIONS[trophyKey] ?? REAL_COMPETITION_WINNERS[trophyKey]?.[year] : REAL_COMPETITION_WINNERS[trophyKey]?.[year];
  const realBelongsToPlayer = real !== undefined && currentClubs.includes(normalizeHistoricalName(real));
  if (real && !realBelongsToPlayer) return real;
  if (realBelongsToPlayer) {
    const runnerUp = REAL_COMPETITION_RUNNER_UPS[trophyKey]?.[year];
    if (runnerUp && !currentClubs.includes(normalizeHistoricalName(runnerUp))) return runnerUp;
  }

  const defaults = defaultPool(trophyKey);
  const taken = new Set(currentClubs.filter(Boolean).map(canonicalClubKey));
  const unique = new Map(defaults.map((club) => [canonicalClubKey(club), club]));
  const pool = [...unique].filter(([key]) => !taken.has(key)).map(([, club]) => club);
  return weightedClubChoice(pool, year, trophyKey) ?? "Otro club";
}

/** Builds deterministic news and rival honours through the last saved year only. */
export function buildCareerSimulation(
  seasons: SimulationSeason[],
  nationality: string | null,
  playerName = "Tu jugador",
  options: SimulationOptions = {},
): CareerSimulation {
  const rows = seasons
    .flatMap(({ row, year }) => year !== null && year >= 2019 && year <= SIMULATION_END_YEAR && row.season_number <= 35 ? [{ row, year }] : [])
    .sort((a, b) => a.year - b.year || a.row.season_number - b.row.season_number);
  const lastSavedYear = Math.min(
    SIMULATION_END_YEAR,
    Math.max(2018, options.worldYear ?? 2018, ...rows.map(({ year }) => year)),
  );
  const seed = options.seed ?? "";
  const plan = buildLegendPlan(seed);
  const extended = new Map<string, number>();
  const profiles = RIVAL_PROFILES.map((profile) => {
    const lastYear = plan.lastYears[profile.id] ?? profile.lastYear;
    const cup = finalWorldCup(seed, profile.id, profile.birthYear, lastYear);
    if (cup !== null) extended.set(profile.id, cup);
    return { ...profile, lastYear: cup ?? lastYear };
  });
  const season = (profile: RivalProfile, year: number, club: string): PlayerSeason => {
    const base = simulateSeason(profile.id, profile.birthYear, year, club);
    const fixed = plan.goals[profile.id]?.[year];
    return fixed === undefined ? base : { ...base, goals: fixed };
  };
  const form = (profile: RivalProfile, year: number) =>
    formRating(profile.id, profile.birthYear, year) * levelBoost(plan, profile.id);
  const rivalEvents = new Map<number, RivalEvent[]>();
  const newsEvents = new Map<number, WorldEvent[]>();
  const playerBallonYears = yearsWinning(rows, "balon_oro");
  const playerGoldenShoeYears = yearsWinning(rows, "botin_oro_europeo");
  const playerWorldCupYears = yearsWinning(rows, "mundial");

  const messiBallons = assignMovedAwardYears(
    MESSI_REAL_BALLON_YEARS,
    playerBallonYears,
    lastSavedYear,
    MESSI_LAST_BALLON_YEAR,
  );
  const messiGoldenShoes = assignMovedAwardYears(
    MESSI_REAL_GOLDEN_SHOE_YEARS,
    playerGoldenShoeYears,
    lastSavedYear,
    MESSI_LAST_GOLDEN_SHOE_YEAR,
  );
  const ballonWinners = new Map<number, string>();
  const goldenShoeWinners = new Map<number, string>();

  messiBallons.years.forEach((year, index) => {
    const total = MESSI_BALLONS_BEFORE_2019.length + index + 1;
    const movedFrom = messiBallons.movedFrom.get(year);
    ballonWinners.set(year, "Lionel Messi");
    addToMap(rivalEvents, year, {
      id: `messi-balon-${year}`, rival: "Lionel Messi", trophyKey: "balon_oro",
      text: `Lionel Messi ganó su ${total}.º Balón de Oro a los ${year - MESSI_BIRTH_YEAR} años.${movedFrom ? ` La edición de ${movedFrom} la ganó tu jugador, así que este premio pasó a ${year}.` : ""}`,
    });
  });

  for (const [yearText, winner] of Object.entries(OTHER_REAL_BALLON_WINNERS)) {
    const year = Number(yearText);
    if (year > lastSavedYear || playerBallonYears.has(year) || messiBallons.years.includes(year)) continue;
    ballonWinners.set(year, winner);
    addToMap(rivalEvents, year, {
      id: `real-balon-${year}`, rival: winner, trophyKey: "balon_oro",
      text: `${winner} ganó el Balón de Oro de ${year}, ${year === 2026 ? "según los resultados fijados para esta carrera" : "según la referencia histórica"}.`,
    });
  }

  messiGoldenShoes.years.forEach((year, index) => {
    const total = MESSI_GOLDEN_SHOES_BEFORE_2019.length + index + 1;
    const movedFrom = messiGoldenShoes.movedFrom.get(year);
    goldenShoeWinners.set(year, "Lionel Messi");
    addToMap(rivalEvents, year, {
      id: `messi-botin-${year}`, rival: "Lionel Messi", trophyKey: "botin_oro_europeo",
      text: `Lionel Messi ganó su ${total}.º Botín de Oro europeo.${movedFrom ? ` Como tu jugador ganó el de ${movedFrom}, este premio pasó a ${year}.` : ""}`,
    });
  });

  for (const [yearText, winner] of Object.entries(OTHER_REAL_GOLDEN_SHOE_WINNERS)) {
    const year = Number(yearText);
    if (year > lastSavedYear || playerGoldenShoeYears.has(year) || messiGoldenShoes.years.includes(year)) continue;
    goldenShoeWinners.set(year, winner);
    addToMap(rivalEvents, year, {
      id: `real-botin-${year}`, rival: winner, trophyKey: "botin_oro_europeo",
      text: `${winner} ganó el Botín de Oro europeo de ${year}, ${year === 2026 ? "según los resultados fijados para esta carrera" : "según la referencia histórica"}.`,
    });
  }

  for (const year of playerBallonYears) {
    addToMap(newsEvents, year, {
      id: `player-balon-${year}`, trophyKey: "balon_oro", kind: "award", winner: playerName,
      text: `${playerName} ganó el Balón de Oro de ${year}.`,
    });
  }
  for (const year of playerGoldenShoeYears) {
    addToMap(newsEvents, year, {
      id: `player-botin-${year}`, trophyKey: "botin_oro_europeo", kind: "award", winner: playerName,
      text: `${playerName} ganó el Botín de Oro europeo de ${year}.`,
    });
  }

  let previousPlayerClub: string | null = null;
  for (const { row, year } of rows) {
    const club = row.club?.trim() || null;
    if (club && previousPlayerClub) {
      const transferred = normalizeHistoricalName(club) !== normalizeHistoricalName(previousPlayerClub);
      addToMap(newsEvents, year, {
        id: `player-club-${row.id}`, trophyKey: "fichaje_jugador", kind: "player", winner: club,
        text: transferred
          ? `${playerName} se traspasó de ${previousPlayerClub} a ${club}.`
          : `${playerName} continúa en ${club}.`,
      });
    }
    if (club) previousPlayerClub = club;
  }

  const championsWinners = new Map<number, string>();
  const competitionWinners = new Map<string, Map<number, string>>();
  for (let year = 2019; year <= lastSavedYear; year += 1) {
    const yearRows = rows.filter((row) => row.year === year);
    const champions = competitionWinner(year, "champions", yearRows);
    const libertadores = competitionWinner(year, "libertadores", yearRows);
    championsWinners.set(year, champions);
    // Derived titles go last: they need the ordinary champions already decided.
    const clubTrophies = TROPHIES.filter((item) => item.group === "club")
      .sort((a, b) => Number(a.key in DERIVED_TITLES || a.key === "mundial_clubes") - Number(b.key in DERIVED_TITLES || b.key === "mundial_clubes"));
    for (const trophy of clubTrophies) {
      const countryIndex = ["inglaterra", "italia", "espana", "alemania", "francia", "chile", "brasil", "argentina"].indexOf(trophy.country);
      const league = LEAGUES[countryIndex];
      // Every active league keeps producing champions, even when the player moves elsewhere.
      const relevant = true;
      const saved = yearRows.some(({ row }) => (row.trophyCounts[trophy.key] ?? 0) > 0);
      const discontinued = ["recopa_europa", "intertoto", "supercopa_libertadores", "copa_mercosur", "copa_conmebol"].includes(trophy.key);
      const clubWorldCupYear = isClubWorldCupYear(year);
      const wrongCalendar =
        (trophy.key === "supercopa_espana" && year === 2019) ||
        (trophy.key === "copa_chile" && year === 2020) ||
        (trophy.key === "supercopa_brasil" && year === 2019) ||
        (trophy.key === "mundial_clubes" && !clubWorldCupYear) ||
        (trophy.key === "intercontinental" && clubWorldCupYear) ||
        (trophy.key === "conference_league" && year < 2022);
      if ((!relevant && !saved) || (discontinued && !saved) || (wrongCalendar && !saved)) continue;
      const derived = trophy.key in DERIVED_TITLES ? derivedWinner(year, trophy.key, yearRows, competitionWinners) : null;
      const winner = trophy.key === "champions"
        ? champions
        : trophy.key === "libertadores"
          ? libertadores
          : derived
            ? derived.winner
            : trophy.key === "mundial_clubes"
              ? clubWorldCupWinner(year, yearRows, competitionWinners)
              : competitionWinner(year, trophy.key, yearRows);
      const winners = competitionWinners.get(trophy.key) ?? new Map<number, string>();
      winners.set(year, winner);
      competitionWinners.set(trophy.key, winners);
      if (trophy.key === "champions" || trophy.key === "libertadores") continue;
      addToMap(newsEvents, year, {
        id: `${trophy.key}-${year}`, trophyKey: trophy.key, kind: "competition", winner,
        text: `${winner} ganó ${trophy.label} de ${year}${derived?.rival ? ` ante ${derived.rival}` : ""}${saved ? ` con ${playerName}` : ""}.`,
      });
    }
    const playerChampions = yearRows.some(({ row }) => (row.trophyCounts["champions"] ?? 0) > 0);
    const playerLibertadores = yearRows.some(({ row }) => (row.trophyCounts["libertadores"] ?? 0) > 0);
    addToMap(newsEvents, year, {
      id: `champions-${year}`, trophyKey: "champions", kind: "competition", winner: champions,
      text: `${champions} ganó la Champions League de ${year}${playerChampions ? ` con ${playerName}` : ""}.`,
    });
    addToMap(newsEvents, year, {
      id: `libertadores-${year}`, trophyKey: "libertadores", kind: "competition", winner: libertadores,
      text: `${libertadores} ganó la Copa Libertadores de ${year}${playerLibertadores ? ` con ${playerName}` : ""}.`,
    });
  }

  const messiWorldCupYear = !playerWorldCupYears.has(2022)
    ? 2022 <= lastSavedYear ? 2022 : null
    : null;
  if (messiWorldCupYear !== null) {
    addToMap(rivalEvents, messiWorldCupYear, {
      id: `messi-mundial-${messiWorldCupYear}`, rival: "Lionel Messi", trophyKey: "mundial",
      text: `Lionel Messi ganó el Mundial con Argentina a los ${messiWorldCupYear - MESSI_BIRTH_YEAR} años.`,
    });
  }

  const worldCupWinners = new Map<number, string>();
  for (let year = 2022; year <= lastSavedYear; year += 4) {
    const playerWon = playerWorldCupYears.has(year);
    const winner = playerWon
      ? nationalTeamDisplayName(nationality?.trim() || "Tu selección")
      : year === 2026
        ? "España"
      : year === messiWorldCupYear
        ? "Argentina"
        : weightedCountryChoice(WORLD_CUP_WINNERS.filter((team) => !rows.some((row) => row.year === year) || normalizeHistoricalName(team) !== normalizeHistoricalName(nationalTeamDisplayName(nationality ?? ""))), year, "mundial") ?? "Francia";
    worldCupWinners.set(year, winner);
    addToMap(newsEvents, year, {
      id: `mundial-${year}`, trophyKey: "mundial", kind: "competition", winner,
      text: `${winner} ganó el Mundial de ${year}${playerWon ? ` con ${playerName}` : ""}.`,
    });
  }

  const REAL_NATIONAL_WINNERS: Record<string, Record<number, string>> = {
    copa_america: { 2019: "Brasil", 2021: "Argentina", 2024: "Argentina" },
    eurocopa: { 2021: "Italia", 2024: "España" },
    finalissima: { 2022: "Argentina" },
  };
  const nationalWinners = new Map<string, Map<number, string>>([["mundial", worldCupWinners]]);
  /** Champion of the latest edition played before `year`. */
  const reigning = (key: string, year: number, before2019: string) => {
    const winners = nationalWinners.get(key);
    for (let back = year - 1; back >= 2019; back -= 1) {
      const winner = winners?.get(back);
      if (winner) return winner;
    }
    return before2019;
  };
  for (let year = 2019; year <= lastSavedYear; year += 1) {
    const yearRows = rows.filter((row) => row.year === year);
    const active = profiles.filter((profile) => profileClub(profile, year));
    const choosePlayer = (key: string, candidates = active) => {
      if (yearRows.some(({ row }) => (row.trophyCounts[key] ?? 0) > 0)) return playerName;
      if (year > REAL_DATA_END_YEAR) {
        const score = (p: RivalProfile) => form(p, year) + seeded(`${p.id}-${year}-${key}`) * (key === "puskas" ? 60 : 8);
        return [...candidates].sort((a, b) => score(b) - score(a))[0]?.name ?? "Álex Vega";
      }
      return candidates[(year + key.length) % candidates.length]?.name ?? "Álex Vega";
    };
    for (const key of ["copa_america", "eurocopa", "finalissima"]) {
      const saved = yearRows.some(({ row }) => (row.trophyCounts[key] ?? 0) > 0);
      const scheduled = key === "copa_america"
        ? year === 2019 || year === 2021 || (year >= 2024 && year % 4 === 0)
        : key === "eurocopa"
          ? year === 2021 || (year >= 2024 && year % 4 === 0)
          : year === 2022 || (year >= 2025 && year % 4 === 1);
      if (!saved && !scheduled) continue;
      const pool = key === "copa_america"
        ? ["Argentina", "Brasil", "Uruguay", "Colombia"]
        : key === "eurocopa"
          ? ["España", "Francia", "Alemania", "Inglaterra", "Portugal", "Italia"]
          : [reigning("copa_america", year, "Chile"), reigning("eurocopa", year, "Portugal")];
      const playerNation = nationalTeamDisplayName(nationality ?? "Tu selección");
      const eligible = pool.filter((nation) => yearRows.length === 0 || normalizeHistoricalName(nation) !== normalizeHistoricalName(playerNation));
      const listed = REAL_NATIONAL_WINNERS[key]?.[year];
      // A real Finalissima result only counts if that team is still a reigning champion here.
      const real = key === "finalissima" && listed && !pool.includes(listed) ? undefined : listed;
      const winner = saved
        ? playerNation
        : real
          ? real
          : weightedCountryChoice(eligible, year, key) ?? "Otra selección";
      const winners = nationalWinners.get(key) ?? new Map<number, string>();
      winners.set(year, winner);
      nationalWinners.set(key, winners);
      addToMap(newsEvents, year, {
        id: `${key}-${year}`, trophyKey: key, kind: "competition", winner,
        text: `${winner} ganó ${TROPHIES.find((trophy) => trophy.key === key)?.label ?? key} de ${year}${saved ? ` con ${playerName}` : ""}.`,
      });
    }
    for (const trophy of TROPHIES.filter((item) => item.group === "individual" && item.country === "individual")) {
      const key = trophy.key;
      if (["balon_oro", "botin_oro_europeo", "bota_oro"].includes(key)) continue;
      const saved = yearRows.some(({ row }) => (row.trophyCounts[key] ?? 0) > 0);
      if (!saved && (
        (["balon_oro_mundial", "bota_oro_mundial"].includes(key) && !worldCupWinners.has(year)) ||
        (key === "balon_oro_mundial_clubes" && !competitionWinners.get("mundial_clubes")?.has(year)) ||
        (key === "gerd_muller" && year < 2021) ||
        key === "super_balon_oro"
      )) continue;
      const competition = key.includes("mundial_clubes")
        ? "mundial_clubes"
        : key.includes("mundial")
          ? "mundial"
          : key.includes("champions")
            ? "champions"
            : key.includes("libertadores")
              ? "libertadores"
              : null;
      const team = competition ? competitionWinners.get(competition)?.get(year) ?? nationalWinners.get(competition)?.get(year) : null;
      const eligible = active.filter((profile) =>
        (!team || normalizeHistoricalName(profileClub(profile, year) ?? "") === normalizeHistoricalName(team) || profile.nationality === team) &&
        (key !== "golden_boy" || year - profile.birthYear <= 21),
      );
      const real = year === 2026 ? FIXED_2026_AWARDS[key] ?? REAL_INDIVIDUAL_WINNERS[key]?.[year] : REAL_INDIVIDUAL_WINNERS[key]?.[year];
      const winner = saved
        ? playerName
        : real ?? choosePlayer(key, eligible.length > 0
          ? eligible
          : key === "golden_boy"
            ? active.filter((profile) => year - profile.birthYear <= 21)
            : active);
      addToMap(newsEvents, year, {
        id: `${key}-${year}`, trophyKey: key, kind: "award", winner,
        text: `${winner} ganó ${trophy.label} de ${year}.`,
      });
    }
  }

  // Youth tournaments only feed the news and team honours, never adult awards.
  for (let year = 2019; year <= lastSavedYear; year += 1) {
    const yearRows = rows.filter((row) => row.year === year);
    for (const tournament of YOUTH_TOURNAMENTS) {
      const saved = yearRows.some(({ row }) => (row.trophyCounts[tournament.key] ?? 0) > 0);
      if (!saved && !tournament.held(year)) continue;
      const myNation = nationalTeamDisplayName(nationality ?? "Tu selección");
      const couldPlay = yearRows.some(({ row }) => row.age != null && row.age <= tournament.maxAge);
      const taken = (team: string) => couldPlay && normalizeHistoricalName(team) === normalizeHistoricalName(myNation);
      const real = tournament.real[year];
      const pool = tournament.pool.filter((team) => !taken(team));
      const winner = saved
        ? myNation
        : real && !taken(real)
          ? real
          : pool[Math.floor(seeded(`${seed}-${tournament.key}-${year}`) * pool.length)]!;
      const label = TROPHIES.find((trophy) => trophy.key === tournament.key)!.label;
      addToMap(newsEvents, year, {
        id: `${tournament.key}-${year}`, trophyKey: tournament.key, kind: "competition", winner,
        text: `${winner} ganó el ${label} de ${year}${saved ? ` con ${playerName}` : ""}.`,
      });
    }
  }

  const nonEuropean = new Set(["chicagofire", "alnassr", "intermiami", "santos", "alhilal", "alittihad", "palmeiras", "flamengo"]);
  for (let year = REAL_DATA_END_YEAR + 1; year <= lastSavedYear; year += 1) {
    const field = profiles.flatMap((profile) => {
      const club = profileClub(profile, year);
      return club ? [{ profile, club, stats: season(profile, year, club) }] : [];
    });
    if (!playerBallonYears.has(year)) {
      const score = ({ profile, club, stats }: (typeof field)[number]) => {
        const sameClub = (other: string | undefined) => !!other && canonicalClubKey(other) === canonicalClubKey(club);
        const nationWon = [...nationalWinners.values()].some((winners) => winners.get(year) === profile.nationality);
        const recentWins = [1, 2, 3].filter((back) => ballonWinners.get(year - back) === profile.name).length;
        return form(profile, year) * 1.2 + stats.goals * 0.8 + stats.assists * 0.6
          + (sameClub(championsWinners.get(year)) ? 20 : 0) + (nationWon ? 16 : 0) - recentWins * 7;
      };
      const winner = [...field].sort((a, b) => score(b) - score(a))[0]?.profile.name;
      if (winner) {
        ballonWinners.set(year, winner);
        addToMap(rivalEvents, year, { id: `balon-rival-${year}`, rival: winner, trophyKey: "balon_oro", text: `${winner} ganó el Balón de Oro de ${year}.` });
      }
    }
    if (!playerGoldenShoeYears.has(year)) {
      const winner = field
        .filter(({ club }) => !nonEuropean.has(canonicalClubKey(club)))
        .map((entry) => ({
          ...entry,
          score: entry.stats.goals - [1, 2, 3].filter((back) => goldenShoeWinners.get(year - back) === entry.profile.name).length * 5,
        }))
        .sort((a, b) => b.score - a.score || a.profile.name.localeCompare(b.profile.name))[0]?.profile.name;
      if (winner) {
        goldenShoeWinners.set(year, winner);
        addToMap(rivalEvents, year, { id: `botin-rival-${year}`, rival: winner, trophyKey: "botin_oro_europeo", text: `${winner} ganó el Botín de Oro europeo de ${year}.` });
      }
    }
  }

  for (const [year, winner] of ballonWinners) {
    addToMap(newsEvents, year, {
      id: `balon-${year}`, trophyKey: "balon_oro", kind: "award", winner,
      text: `${winner} ganó el Balón de Oro de ${year}.`,
    });
  }
  for (const [year, winner] of goldenShoeWinners) {
    addToMap(newsEvents, year, {
      id: `botin-${year}`, trophyKey: "botin_oro_europeo", kind: "award", winner,
      text: `${winner} ganó el Botín de Oro europeo de ${year}.`,
    });
  }

  for (let year = 2019; year <= lastSavedYear; year += 1) {
    const yearRows = rows.filter((row) => row.year === year);
    for (const league of LEAGUES) {
      const playerWon = yearRows.some(({ row }) =>
        (row.trophyCounts[league.key] ?? 0) > 0 ||
        ((row.trophyCounts["bota_oro"] ?? 0) > 0 && clubBelongsToLeague(row.club, league)),
      );
      const activeCandidates = profiles.filter((profile) => !["cubarsi", "rodri", "modric", "pedri"].includes(profile.id) && clubBelongsToLeague(profileClub(profile, year), league));
      const candidate = activeCandidates[(year + league.key.length) % activeCandidates.length];
      const fallback = league.fallbacks[(year + league.key.length) % league.fallbacks.length] ?? league.fallbacks[0];
      if (!fallback) continue;
      const simulatedTop = year > REAL_DATA_END_YEAR
        ? activeCandidates
          .map((p) => ({ name: p.name, goals: season(p, year, profileClub(p, year)!).goals }))
          .sort((a, b) => b.goals - a.goals || a.name.localeCompare(b.name))[0]?.name
        : undefined;
      const winner = playerWon ? playerName : simulatedTop ?? (year === 2026 ? FIXED_2026_SCORERS[league.key] : REAL_LEAGUE_SCORERS[league.key]?.[year]) ?? candidate?.name ?? fallback;
      addToMap(newsEvents, year, {
        id: `${league.key}-${year}`, trophyKey: "bota_oro", leagueKey: league.key, kind: "scorer", winner,
        text: `${winner} fue el máximo goleador ${league.label.startsWith("el ") ? `del ${league.label.slice(3)}` : `de ${league.label}`} en ${year}.`,
      });
    }
  }

  for (const honour of LEGEND_EXTERNAL_HONOURS) {
    if (honour.year > lastSavedYear) continue;
    const profile = profiles.find((item) => item.id === honour.profileId);
    if (!profile || profileClub(profile, honour.year) !== honour.club) continue;
    addToMap(newsEvents, honour.year, {
      id: `${honour.profileId}-externo-${honour.year}`, trophyKey: "leyenda_externa", kind: "competition", winner: honour.club,
      text: `${profile.name} ganó ${honour.label} con ${honour.club}.`,
    });
  }

  const worldCupGoals = new Map<string, Record<number, number>>();
  const copaGoals = new Map<string, Record<number, number>>();
  const euroGoals = new Map<string, Record<number, number>>();
  const nonScorers = new Set(["cubarsi", "rodri", "modric", "pedri"]);
  const worldCupNations = new Set([...WORLD_CUP_WINNERS, "Portugal", "Croacia", "Países Bajos", "Noruega"]);
  const copaAmericaNations = new Set(["Argentina", "Brasil", "Uruguay", "Colombia", "Chile", "Perú", "Ecuador", "Paraguay"]);
  for (const profile of profiles) {
    const worldCup: Record<number, number> = {};
    const copa: Record<number, number> = {};
    const euro: Record<number, number> = {};
    for (let year = 2019; year <= lastSavedYear; year += 1) {
      const active = !!profileClub(profile, year);
      if (year <= REAL_DATA_END_YEAR) {
        const realWorldCup = WORLD_CUP_GOALS_BY_YEAR[year]?.[profile.id];
        const realCopa = COPA_AMERICA_GOALS_BY_YEAR[year]?.[profile.id];
        if (realWorldCup) worldCup[year] = realWorldCup;
        if (realCopa) copa[year] = realCopa;
        const realEuro = EURO_GOALS_BY_YEAR[year]?.[profile.id];
        if (realEuro) euro[year] = realEuro;
        continue;
      }
      if (!active || nonScorers.has(profile.id) || !playsForCountry(profile.id, year)) continue;
      if (worldCupWinners.has(year) && worldCupNations.has(profile.nationality)) {
        worldCup[year] = tournamentGoalsFor(profile.id, profile.birthYear, year, 7, worldCupWinners.get(year) === profile.nationality);
      }
      const copaWinners = nationalWinners.get("copa_america");
      if (copaWinners?.has(year) && copaAmericaNations.has(profile.nationality)) {
        copa[year] = tournamentGoalsFor(profile.id, profile.birthYear, year, 6, copaWinners.get(year) === profile.nationality);
      }
      const euroWinners = nationalWinners.get("eurocopa");
      if (euroWinners?.has(year) && continentalOf(profile.nationality) === "eurocopa") {
        euro[year] = tournamentGoalsFor(profile.id, profile.birthYear, year, 6, euroWinners.get(year) === profile.nationality);
      }
    }
    // The World Cup Golden Boot must be the top scorer of that edition.
    worldCupGoals.set(profile.id, worldCup);
    copaGoals.set(profile.id, copa);
    euroGoals.set(profile.id, euro);
  }
  for (const year of worldCupWinners.keys()) {
    if (year <= REAL_DATA_END_YEAR) continue;
    const bootEvent = newsEvents.get(year)?.find((event) => event.trophyKey === "bota_oro_mundial");
    const top = profiles
      .map((profile) => ({ profile, goals: worldCupGoals.get(profile.id)?.[year] ?? 0 }))
      .sort((a, b) => b.goals - a.goals || a.profile.name.localeCompare(b.profile.name))[0];
    if (!bootEvent || !top || top.goals === 0 || bootEvent.winner === playerName) continue;
    bootEvent.winner = top.profile.name;
    bootEvent.text = `${top.profile.name} ganó la Bota de Oro del Mundial de ${year} con ${top.goals} goles.`;
  }
  const sumValues = (values: Record<number, number>) => Object.values(values).reduce((a, b) => a + b, 0);

  const rivals: RivalSummary[] = profiles.filter((profile) => profile.debutYear <= lastSavedYear).map((profile) => {
    const clubs: string[] = profile.debutYear <= 2018 ? [profile.stints.find((stint) => stint.start <= 2018)?.club ?? profile.fallbackClubs[0] ?? ""] .filter(Boolean) : [];
    for (let year = Math.max(2019, profile.debutYear); year <= Math.min(lastSavedYear, profile.lastYear); year += 1) {
      const club = profileClub(profile, year);
      const previous = profileClub(profile, year - 1);
      if (club && !clubs.includes(club)) clubs.push(club);
      if (year === profile.debutYear && club && profile.debutYear >= 2019) {
        addToMap(rivalEvents, year, {
          id: `${profile.id}-debut-${year}`, rival: profile.name, trophyKey: "debut",
          text: `Debut: ${profile.name} (${profile.nationality}) comenzó su carrera en ${club}.`,
        });
      }
      if (club && previous && club !== previous) {
        addToMap(rivalEvents, year, {
          id: `${profile.id}-fichaje-${year}`, rival: profile.name, trophyKey: "fichaje",
          text: `Fichaje: ${profile.name} dejó ${previous} y se trasladó a ${club}.`,
        });
      }
    }

    const seasons: PlayerSeason[] = [];
    for (let year = Math.max(2019, profile.debutYear); year <= Math.min(lastSavedYear, profile.lastYear); year += 1) {
      const club = profileClub(profile, year);
      if (club) seasons.push(season(profile, year, club));
    }
    const worldCupByYear = worldCupGoals.get(profile.id) ?? {};
    const copaByYear = copaGoals.get(profile.id) ?? {};
    const euroByYear = euroGoals.get(profile.id) ?? {};
    const otherByYear: Record<number, number> = {};
    for (const season of seasons) {
      const national = REAL_NATIONAL_GOALS[profile.id]?.[season.year];
      if (national !== undefined) {
        otherByYear[season.year] = national - (worldCupByYear[season.year] ?? 0) - (copaByYear[season.year] ?? 0) - (euroByYear[season.year] ?? 0);
      }
    }
    // Career totals only when the whole career is covered (known base, or debut from 2019).
    const goalBase = profile.baseTotalGoals ?? (profile.debutYear >= 2019 ? 0 : null);
    const totalGoals = goalBase === null
      ? null
      : goalBase + seasons.reduce((sum, season) => sum + season.goals, 0) + sumValues(worldCupByYear) + sumValues(copaByYear) + sumValues(euroByYear) + sumValues(otherByYear);

    let running = goalBase ?? 0;
    for (const season of seasons) {
      const before = running;
      running += season.goals + (worldCupByYear[season.year] ?? 0) + (copaByYear[season.year] ?? 0) + (euroByYear[season.year] ?? 0) + (otherByYear[season.year] ?? 0);
      if (goalBase !== null && before < 1000 && running >= 1000) {
        addToMap(rivalEvents, season.year, {
          id: `${profile.id}-mil-${season.year}`, rival: profile.name, trophyKey: "hito",
          text: `${profile.name} alcanzó los 1.000 goles oficiales en ${season.year}.`,
        });
      }
    }

    const ballonYears = profile.id === "messi"
      ? [...profile.baseBallons, ...messiBallons.years]
      : [...profile.baseBallons, ...[...ballonWinners].filter(([, winner]) => winner === profile.name).map(([year]) => year)];
    const goldenShoeYears = profile.id === "messi"
      ? [...profile.baseGoldenShoes, ...messiGoldenShoes.years]
      : [...profile.baseGoldenShoes, ...[...goldenShoeWinners].filter(([, winner]) => winner === profile.name).map(([year]) => year)];
    const championsYears = [
      ...profile.baseChampions,
      ...[...championsWinners].filter(([year, club]) => normalizeHistoricalName(profileClub(profile, year) ?? "") === normalizeHistoricalName(club)).map(([year]) => year),
    ];
    const worldCupYears = profile.id === "messi"
      ? messiWorldCupYear === null ? [] : [messiWorldCupYear]
      : [...profile.baseWorldCups, ...[...worldCupWinners].filter(([year, winner]) => winner === profile.nationality && profileClub(profile, year) && playsForCountry(profile.id, year)).map(([year]) => year)];

    const honours = TROPHIES.filter((trophy) => !trophy.hidden && !["balon_oro", "botin_oro_europeo", "mundial", "champions", "bota_oro"].includes(trophy.key) && !YOUTH_KEYS.has(trophy.key)).flatMap((trophy) => {
      const years = [...newsEvents].filter(([year, events]) => events.some((event) =>
        event.trophyKey === trophy.key && (
          event.winner === profile.name ||
          (trophy.group === "club" && normalizeHistoricalName(event.winner ?? "") === normalizeHistoricalName(profileClub(profile, year) ?? "")) ||
          (trophy.group === "seleccion" && event.winner === profile.nationality && profileClub(profile, year) && playsForCountry(profile.id, year))
        ),
      )).map(([year]) => year);
      return years.length > 0 ? [{ label: trophy.label, years }] : [];
    });
    for (const [key, years] of Object.entries(VETERAN_HONOURS[profile.id] ?? {})) {
      const label = TROPHIES.find((trophy) => trophy.key === key)?.label ?? key;
      const existing = honours.find((honour) => honour.label === label);
      if (existing) existing.years = [...new Set([...years, ...existing.years])].sort((a, b) => a - b);
      else honours.push({ label, years: [...years] });
    }
    for (const league of LEAGUES) {
      const years = [...newsEvents].filter(([, events]) => events.some((event) => event.kind === "scorer" && event.leagueKey === league.key && event.winner === profile.name)).map(([year]) => year);
      if (years.length === 0) continue;
      const label = TROPHIES.find((trophy) => trophy.key === league.key)?.label ?? league.label;
      const existing = honours.find((honour) => honour.label === label);
      if (existing) existing.years = [...new Set([...existing.years, ...years])].sort((a, b) => a - b);
      else honours.push({ label, years });
    }
    for (const honour of LEGEND_EXTERNAL_HONOURS.filter((item) => item.profileId === profile.id && item.year <= lastSavedYear)) {
      const existing = honours.find((item) => item.label === honour.label);
      if (existing && !existing.years.includes(honour.year)) existing.years.push(honour.year);
      else if (!existing) honours.push({ label: honour.label, years: [honour.year] });
    }

    const path = buildPath({
      id: profile.id, debutYear: profile.debutYear, lastYear: profile.lastYear, horizonYear: lastSavedYear,
      clubAt: (year) => year < 2019
        ? [...(VETERAN_STINTS[profile.id] ?? [])].reverse().find(([start]) => start <= year)?.[1] ?? null
        : profileClub(profile, year),
      seasons, honours, championsYears, baseChampions: profile.baseChampions,
    });

    return {
      path,
      retired: profile.lastYear <= lastSavedYear,
      id: profile.id,
      name: profile.name,
      nationality: profile.nationality,
      debutYear: profile.debutYear,
      ballonDOr: new Set(ballonYears).size,
      ballonYears: [...new Set(ballonYears)].sort((a, b) => a - b),
      goldenShoes: new Set(goldenShoeYears).size,
      goldenShoeYears: [...new Set(goldenShoeYears)].sort((a, b) => a - b),
      worldCups: new Set(worldCupYears).size,
      worldCupYears: [...new Set(worldCupYears)].sort((a, b) => a - b),
      worldCupGoals: (WORLD_CUP_GOALS_2018[profile.id] ?? 0) + sumValues(worldCupByYear),
      copaAmericaGoals: (COPA_AMERICA_GOALS_2018[profile.id] ?? 0) + sumValues(copaByYear),
      euroGoals: (EURO_GOALS_2018[profile.id] ?? 0) + sumValues(euroByYear),
      euroGoalsByYear: euroByYear,
      totalGoals,
      birthYear: profile.birthYear,
      lastYear: profile.lastYear,
      fictional: profile.id.startsWith("regen-") || ["tashi", "amani"].includes(profile.id),
      seasons,
      worldCupGoalsByYear: worldCupByYear,
      copaAmericaGoalsByYear: copaByYear,
      otherNationalGoalsByYear: otherByYear,
      champions: new Set(championsYears).size,
      championsYears: [...new Set(championsYears)].sort((a, b) => a - b),
      clubs,
      honours,
      note: null,
    };
  });

  const messi = rivals.find((rival) => rival.id === "messi");
  const messiNotes: string[] = [];
  if (lastSavedYear >= MESSI_LAST_BALLON_YEAR && (messi?.ballonDOr ?? 0) < 8) {
    messiNotes.push("No quedaron suficientes años disponibles para completar sus ocho Balones de Oro hasta 2025.");
  }
  if (lastSavedYear >= MESSI_LAST_GOLDEN_SHOE_YEAR && (messi?.goldenShoes ?? 0) < 6) {
    messiNotes.push("No quedaron suficientes años disponibles para completar sus seis Botines de Oro antes de los 41.");
  }
  if (lastSavedYear >= 2026 && playerWorldCupYears.has(2022) && playerWorldCupYears.has(2026)) {
    messiNotes.push("Tu jugador ganó 2022 y 2026; no queda otro Mundial antes de que Messi cumpla 41 años.");
  }
  if (messi) messi.note = messiNotes.length > 0 ? messiNotes.join(" ") : null;
  const cristiano = rivals.find((rival) => rival.id === "cristiano");
  if (cristiano) cristiano.note = "Sus cinco Balones de Oro, cuatro Botines europeos y cinco Champions pertenecen a la historia real anterior a 2019.";

  for (const profile of profiles) {
    const regen = profile.id.startsWith("regen-");
    // Every known name announces it; invented players only when they were elite.
    if (profile.lastYear < 2019 || profile.lastYear > lastSavedYear || (regen && talentOf(profile.id).level < 92)) continue;
    addToMap(newsEvents, profile.lastYear, {
      id: `retiro-${profile.id}`, trophyKey: "retiro", kind: "retirement",
      text: `${profile.name} anunció su retiro del fútbol a los ${profile.lastYear - profile.birthYear} años.`,
    });
  }
  for (const [id, cup] of extended) {
    const profile = profiles.find((item) => item.id === id)!;
    const announced = profile.birthYear + 41;
    if (announced > lastSavedYear) continue;
    addToMap(newsEvents, announced, {
      id: `ultimo-mundial-${id}`, trophyKey: "retiro", kind: "retirement",
      text: `${profile.name} extiende su carrera para jugar su último Mundial en ${cup}, con ${cup - profile.birthYear} años.`,
    });
  }

  const retiredYear = options.retiredYear ?? null;
  if (retiredYear !== null && retiredYear <= lastSavedYear) {
    const lastRow = rows.at(-1)?.row;
    const titles = rows.reduce((sum, { row }) => sum + row.seasonTrophies, 0);
    const total = rows.at(-1)?.row.totalTrophies ?? 0;
    addToMap(newsEvents, retiredYear, {
      id: "retiro-jugador", trophyKey: "retiro", kind: "retirement",
      text: `${playerName} anunció su retiro${lastRow?.age != null ? ` a los ${lastRow.age} años` : ""}. Su palmarés queda sellado: ${titles} ${titles === 1 ? "título" : "títulos"} y ${total - titles} ${total - titles === 1 ? "premio individual" : "premios individuales"}.`,
    });
    const club = lastRow?.club?.trim();
    for (let year = retiredYear + 1; year <= lastSavedYear; year += 1) {
      const after = year - retiredYear;
      const ballon = newsEvents.get(year)?.find((event) => event.trophyKey === "balon_oro")?.winner;
      const cupWinner = worldCupWinners.get(year);
      const text = after === 1 && ballon
        ? `${playerName} entregó el Balón de Oro a ${ballon} en la gala de ${year}.`
        : cupWinner
          ? `${playerName} llevó el trofeo al campo en la final del Mundial y lo entregó a ${cupWinner}.`
          : after === 2 && club
            ? `${club} homenajeó a ${playerName} en su estadio.`
            : after === 3
              ? `${playerName} ingresó al Salón de la Fama.`
              : after % 2 === 0
                ? `${playerName} participó como invitado de honor en el sorteo de la Champions League.`
                : ballon ? `${playerName} regresó a la gala del Balón de Oro y felicitó a ${ballon}.` : `${playerName} fue homenajeado por su trayectoria.`;
      addToMap(newsEvents, year, {
        id: `leyenda-${year}`, trophyKey: "leyenda", kind: "retirement",
        text: `Leyenda retirada: ${text}`,
      });
    }
  }

  for (const [year, events] of rivalEvents) {
    if (year > lastSavedYear) rivalEvents.delete(year);
    else events.sort((a, b) => a.id.localeCompare(b.id));
  }
  for (const [year, events] of newsEvents) {
    if (year > lastSavedYear) newsEvents.delete(year);
  }

  return { rivalEvents, newsEvents, rivals, horizonYear: lastSavedYear };
}
