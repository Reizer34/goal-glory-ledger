import { TROPHIES, type SeasonRow } from "./careers";
import { nationalTeamDisplayName, normalizeHistoricalName } from "./career-history-data";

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
  kind: "competition" | "award" | "scorer";
  text: string;
  winner?: string;
}

export interface RivalSummary {
  id: string;
  name: string;
  ballonDOr: number;
  ballonYears: number[];
  goldenShoes: number;
  goldenShoeYears: number[];
  worldCups: number;
  worldCupYears: number[];
  champions: number;
  championsYears: number[];
  clubs: string[];
  note: string | null;
  honours: { label: string; years: number[] }[];
}

export interface CareerSimulation {
  rivalEvents: Map<number, RivalEvent[]>;
  newsEvents: Map<number, WorldEvent[]>;
  rivals: RivalSummary[];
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
  stints: { start: number; club: string }[];
  fallbackClubs: string[];
}

const MESSI_BIRTH_YEAR = 1987;
const MESSI_LAST_BALLON_YEAR = MESSI_BIRTH_YEAR + 41;
const MESSI_BALLONS_BEFORE_2019 = [2009, 2010, 2011, 2012, 2015];
const MESSI_REAL_BALLON_YEARS = [2019, 2021, 2023];
const MESSI_GOLDEN_SHOES_BEFORE_2019 = [2010, 2012, 2013, 2017, 2018];
const MESSI_REAL_GOLDEN_SHOE_YEARS = [2019];

const OTHER_REAL_BALLON_WINNERS: Record<number, string> = {
  2022: "Karim Benzema",
  2024: "Rodri",
  2025: "Ousmane Dembélé",
};

const OTHER_REAL_GOLDEN_SHOE_WINNERS: Record<number, string> = {
  2020: "Ciro Immobile",
  2021: "Robert Lewandowski",
  2022: "Robert Lewandowski",
  2023: "Erling Haaland",
  2024: "Harry Kane",
  2025: "Kylian Mbappé",
};

const REAL_CHAMPIONS: Record<number, string> = {
  2019: "Liverpool",
  2020: "Bayern Múnich",
  2021: "Chelsea",
  2022: "Real Madrid",
  2023: "Manchester City",
  2024: "Real Madrid",
  2025: "Paris Saint-Germain",
};

const REAL_LIBERTADORES: Record<number, string> = {
  2019: "Flamengo",
  2020: "Palmeiras",
  2021: "Palmeiras",
  2022: "Flamengo",
  2023: "Fluminense",
  2024: "Botafogo",
  2025: "Flamengo",
};

const CHAMPIONS_CLUBS = ["Real Madrid", "Manchester City", "Barcelona", "Bayern Múnich", "Paris Saint-Germain", "Liverpool"];
const LIBERTADORES_CLUBS = ["Flamengo", "Palmeiras", "River Plate", "Boca Juniors", "Colo Colo", "Nacional"];
const WORLD_CUP_WINNERS = ["Francia", "España", "Brasil", "Argentina", "Alemania", "Inglaterra"];
const FUTURE_STARS = ["mbappe", "haaland", "lamine", "bellingham", "pedri", "rodri", "vinicius", "wirtz", "cr7junior", "messijunior", "tashi", "amani"] as const;

function youngRival(id: string, name: string, nationality: string, birthYear: number, debutYear: number, club: string): RivalProfile {
  return {
    id, name, nationality, birthYear, debutYear, lastYear: birthYear + 40,
    futureStart: Math.max(2030, debutYear + 3), transferOffset: birthYear % 3,
    baseBallons: [], baseGoldenShoes: [], baseWorldCups: [], baseChampions: [],
    stints: [{ start: debutYear, club }], fallbackClubs: [club, "Real Madrid", "Manchester City", "Barcelona"],
  };
}

const RIVAL_PROFILES: RivalProfile[] = [
  {
    id: "messi", name: "Lionel Messi", nationality: "Argentina", birthYear: 1987,
    debutYear: 2019, lastYear: 2028, futureStart: 2030, transferOffset: 0,
    baseBallons: MESSI_BALLONS_BEFORE_2019,
    baseGoldenShoes: MESSI_GOLDEN_SHOES_BEFORE_2019,
    baseWorldCups: [], baseChampions: [2006, 2009, 2011, 2015],
    stints: [{ start: 2018, club: "Barcelona" }, { start: 2021, club: "Paris Saint-Germain" }, { start: 2023, club: "Inter Miami" }],
    fallbackClubs: ["Inter Miami", "Barcelona"],
  },
  {
    id: "cristiano", name: "Cristiano Ronaldo", nationality: "Portugal", birthYear: 1985,
    debutYear: 2019, lastYear: 2026, futureStart: 2030, transferOffset: 1,
    baseBallons: [2008, 2013, 2014, 2016, 2017],
    baseGoldenShoes: [2008, 2011, 2014, 2015],
    baseWorldCups: [], baseChampions: [2008, 2014, 2016, 2017, 2018],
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
  { ...youngRival("bellingham", "Jude Bellingham", "Inglaterra", 2003, 2019, "Birmingham City"), stints: [{ start: 2019, club: "Birmingham City" }, { start: 2020, club: "Borussia Dortmund" }, { start: 2023, club: "Real Madrid" }] },
  youngRival("pedri", "Pedri", "España", 2002, 2020, "Barcelona"),
  youngRival("rodri", "Rodri", "España", 1996, 2019, "Manchester City"),
  youngRival("vinicius", "Vinícius Júnior", "Brasil", 2000, 2019, "Real Madrid"),
  youngRival("wirtz", "Florian Wirtz", "Alemania", 2003, 2020, "Bayer Leverkusen"),
  youngRival("cr7junior", "Cristiano Ronaldo Jr. (proyección ficticia)", "Portugal", 2010, 2028, "Sporting CP"),
  youngRival("messijunior", "Thiago Messi (proyección ficticia)", "Argentina", 2012, 2030, "Barcelona"),
  youngRival("tashi", "Tashi Dorji (personaje ficticio)", "Bután", 2014, 2032, "Arsenal"),
  youngRival("amani", "Amani Niyonzima (personaje ficticio)", "Ruanda", 2016, 2034, "Paris Saint-Germain"),

];

const LEAGUES = [
  { key: "goleador_premier", label: "la Premier League", clubs: ["Arsenal", "Chelsea", "Liverpool", "Manchester City", "Manchester United"], fallbacks: ["Mohamed Salah", "Alexander Isak", "Cole Palmer", "Bukayo Saka"] },
  { key: "goleador_serie_a", label: "la Serie A", clubs: ["Juventus", "Milan", "Napoli", "Roma", "Inter"], fallbacks: ["Lautaro Martínez", "Victor Osimhen", "Dušan Vlahović", "Mateo Retegui"] },
  { key: "goleador_laliga", label: "LaLiga", clubs: ["Real Madrid", "Barcelona", "Atlético de Madrid"], fallbacks: ["Karim Benzema", "Vinícius Júnior", "Antoine Griezmann", "Artem Dovbyk"] },
  { key: "goleador_bundesliga", label: "la Bundesliga", clubs: ["Bayern Múnich", "Bayern Munich", "Borussia Dortmund", "Bayer Leverkusen"], fallbacks: ["Harry Kane", "Serhou Guirassy", "Patrik Schick", "Nick Woltemade"] },
  { key: "goleador_ligue_1", label: "la Ligue 1", clubs: ["Paris Saint-Germain", "PSG", "Olympique de Marsella", "Mónaco"], fallbacks: ["Ousmane Dembélé", "Jonathan David", "Mason Greenwood", "Bradley Barcola"] },
  { key: "goleador_primera_chile", label: "la Primera División de Chile", clubs: ["Colo Colo", "Colo-Colo", "Universidad de Chile", "U. de Concepción"], fallbacks: ["Fernando Zampedri", "Gonzalo Sosa", "Lucas Di Yorio", "Maximiliano Salas"] },
  { key: "goleador_brasileirao", label: "el Brasileirão", clubs: ["Flamengo", "Palmeiras", "Botafogo", "Fluminense"], fallbacks: ["Pedro", "Kaio Jorge", "Yuri Alberto", "Flaco López"] },
  { key: "goleador_liga_argentina", label: "la Liga de Argentina", clubs: ["River Plate", "Boca Juniors", "Racing", "Independiente"], fallbacks: ["Adrián Martínez", "Miguel Borja", "Franco Jara", "Gonzalo Montiel"] },
] as const;

function addToMap<T>(map: Map<number, T[]>, year: number, value: T) {
  map.set(year, [...(map.get(year) ?? []), value]);
}

function yearsWinning(rows: { row: SeasonRow; year: number }[], trophyKey: string): Set<number> {
  return new Set(rows.filter(({ row }) => (row.trophyCounts[trophyKey] ?? 0) > 0).map(({ year }) => year));
}

function assignMovedAwardYears(
  realYears: number[],
  playerYears: Set<number>,
  lastYear: number,
  protectedWinners: Record<number, string>,
): { years: number[]; movedFrom: Map<number, number> } {
  const assigned = new Set<number>();
  const movedFrom = new Map<number, number>();
  const allYears = Array.from({ length: lastYear - 2019 + 1 }, (_, index) => 2019 + index);

  for (const realYear of realYears) {
    if (!playerYears.has(realYear) && !assigned.has(realYear)) {
      assigned.add(realYear);
      continue;
    }
    const available = allYears.filter((year) => !playerYears.has(year) && !assigned.has(year));
    const candidate =
      available.find((year) => year > realYear && !protectedWinners[year]) ??
      available.find((year) => year > realYear) ??
      available.find((year) => !protectedWinners[year]) ??
      available[0];
    if (candidate !== undefined) {
      assigned.add(candidate);
      movedFrom.set(candidate, realYear);
    }
  }
  return { years: [...assigned].sort((a, b) => a - b), movedFrom };
}

function profileClub(profile: RivalProfile, year: number, transferClubs: string[]): string | null {
  if (year < profile.debutYear || year > profile.lastYear) return null;
  const base = [...profile.stints].reverse().find((stint) => stint.start <= year)?.club ?? null;
  if (year < profile.futureStart) return base;
  const options = transferClubs.length > 0 ? transferClubs : profile.fallbackClubs;
  const period = Math.floor((year - profile.futureStart) / 5);
  return options[(period + profile.transferOffset) % options.length] ?? base;
}

function clubBelongsToLeague(club: string | null, league: (typeof LEAGUES)[number]): boolean {
  if (!club) return false;
  const normalized = normalizeHistoricalName(club);
  return league.clubs.some((name) => normalizeHistoricalName(name) === normalized);
}

function competitionWinner(
  year: number,
  trophyKey: string,
  rows: { row: SeasonRow; year: number }[],
  participatedClubs: string[],
): string {
  const playerRow = rows.find(({ row }) => (row.trophyCounts[trophyKey] ?? 0) > 0);
  const currentClubs = rows.map(({ row }) => normalizeHistoricalName(row.club?.trim() ?? ""));
  if (playerRow?.row.club?.trim()) return playerRow.row.club.trim();

  const real = trophyKey === "champions" ? REAL_CHAMPIONS[year] : trophyKey === "libertadores" ? REAL_LIBERTADORES[year] : undefined;
  if (real && !currentClubs.includes(normalizeHistoricalName(real))) return real;

  const country = TROPHIES.find((trophy) => trophy.key === trophyKey)?.country;
  const domesticIndex = ["inglaterra", "italia", "espana", "alemania", "francia", "chile", "brasil", "argentina"].indexOf(country ?? "");
  const defaults: readonly string[] = domesticIndex >= 0 ? LEAGUES[domesticIndex]?.clubs ?? CHAMPIONS_CLUBS : country === "sudamerica" ? LIBERTADORES_CLUBS : country === "mundo" ? [...CHAMPIONS_CLUBS, ...LIBERTADORES_CLUBS] : CHAMPIONS_CLUBS;
  const participated = participatedClubs.filter((club) => {
    const inRegion = domesticIndex >= 0 ? Boolean(LEAGUES[domesticIndex] && clubBelongsToLeague(club, LEAGUES[domesticIndex])) : country === "mundo" ? true : country !== "sudamerica"
      ? LEAGUES.slice(0, 5).some((league) => clubBelongsToLeague(club, league))
      : LEAGUES.slice(5).some((league) => clubBelongsToLeague(club, league));
    return inRegion && !currentClubs.includes(normalizeHistoricalName(club));
  });
  const pool = [...new Set([...participated, ...defaults])].filter(
    (club) => !currentClubs.includes(normalizeHistoricalName(club)),
  );
  return pool[(year * 7 + trophyKey.length) % pool.length] ?? "Otro club (simulado)";
}

/** Builds deterministic news and rival honours; saved seasons always take priority. */
export function buildCareerSimulation(
  seasons: SimulationSeason[],
  nationality: string | null,
  playerName = "Tu jugador",
): CareerSimulation {
  const rows = seasons.flatMap(({ row, year }) => year !== null && year >= 2019 ? [{ row, year }] : []);
  const lastSavedYear = Math.max(2019, ...rows.map(({ year }) => year));
  const maxYear = Math.max(MESSI_LAST_BALLON_YEAR, lastSavedYear);
  const rivalEvents = new Map<number, RivalEvent[]>();
  const newsEvents = new Map<number, WorldEvent[]>();
  const participatedClubs = [...new Set(rows.map(({ row }) => row.club?.trim()).filter((club): club is string => Boolean(club)))];
  const transferClubs = participatedClubs.filter((club) => LEAGUES.slice(0, 5).some((league) => clubBelongsToLeague(club, league)));
  const playerBallonYears = yearsWinning(rows, "balon_oro");
  const playerGoldenShoeYears = yearsWinning(rows, "botin_oro_europeo");
  const playerWorldCupYears = yearsWinning(rows, "mundial");

  const messiBallons = assignMovedAwardYears(MESSI_REAL_BALLON_YEARS, playerBallonYears, MESSI_LAST_BALLON_YEAR, OTHER_REAL_BALLON_WINNERS);
  const messiGoldenShoes = assignMovedAwardYears(MESSI_REAL_GOLDEN_SHOE_YEARS, playerGoldenShoeYears, MESSI_LAST_BALLON_YEAR, OTHER_REAL_GOLDEN_SHOE_WINNERS);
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
    if (playerBallonYears.has(year) || messiBallons.years.includes(year)) continue;
    ballonWinners.set(year, winner);
    addToMap(rivalEvents, year, {
      id: `real-balon-${year}`, rival: winner, trophyKey: "balon_oro",
      text: `${winner} ganó el Balón de Oro de ${year}, como en la historia real.`,
    });
  }

  for (let year = 2026; year <= maxYear; year += 1) {
    if (playerBallonYears.has(year) || ballonWinners.has(year)) continue;
    const available = FUTURE_STARS.map((id) => RIVAL_PROFILES.find((profile) => profile.id === id)).filter(
      (profile): profile is RivalProfile => Boolean(profile && year >= profile.debutYear && year <= profile.lastYear),
    );
    const winner = available[(year - 2026) % available.length];
    if (!winner) continue;
    ballonWinners.set(year, winner.name);
    addToMap(rivalEvents, year, {
      id: `${winner.id}-balon-${year}`, rival: winner.name, trophyKey: "balon_oro",
      text: `${winner.name} ganó el Balón de Oro de ${year} en esta simulación.`,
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
    if (playerGoldenShoeYears.has(year) || messiGoldenShoes.years.includes(year)) continue;
    goldenShoeWinners.set(year, winner);
    addToMap(rivalEvents, year, {
      id: `real-botin-${year}`, rival: winner, trophyKey: "botin_oro_europeo",
      text: `${winner} ganó el Botín de Oro europeo de ${year}, como en la historia real.`,
    });
  }

  for (let year = 2026; year <= maxYear; year += 1) {
    if (playerGoldenShoeYears.has(year) || goldenShoeWinners.has(year)) continue;
    const available = FUTURE_STARS.map((id) => RIVAL_PROFILES.find((profile) => profile.id === id)).filter(
      (profile): profile is RivalProfile => Boolean(profile && year >= profile.debutYear && year <= profile.lastYear),
    );
    const winner = available[(year - 2025) % available.length];
    if (!winner) continue;
    goldenShoeWinners.set(year, winner.name);
    addToMap(rivalEvents, year, {
      id: `${winner.id}-botin-${year}`, rival: winner.name, trophyKey: "botin_oro_europeo",
      text: `${winner.name} ganó el Botín de Oro europeo de ${year} en esta simulación.`,
    });
  }

  for (const year of playerBallonYears) {
    addToMap(newsEvents, year, {
      id: `player-balon-${year}`, trophyKey: "balon_oro", kind: "award",
      text: `${playerName} ganó el Balón de Oro de ${year}.`,
    });
  }
  for (const year of playerGoldenShoeYears) {
    addToMap(newsEvents, year, {
      id: `player-botin-${year}`, trophyKey: "botin_oro_europeo", kind: "award",
      text: `${playerName} ganó el Botín de Oro europeo de ${year}.`,
    });
  }

  const championsWinners = new Map<number, string>();
    const competitionWinners = new Map<string, Map<number, string>>();
  for (let year = 2019; year <= lastSavedYear; year += 1) {
    const yearRows = rows.filter((row) => row.year === year);
    const champions = competitionWinner(year, "champions", yearRows, participatedClubs);
    const libertadores = competitionWinner(year, "libertadores", yearRows, participatedClubs);
    championsWinners.set(year, champions);
    for (const trophy of TROPHIES.filter((trophy) => trophy.group === "club")) {
      const countryIndex = ["inglaterra", "italia", "espana", "alemania", "francia", "chile", "brasil", "argentina"].indexOf(trophy.country);
      const league = LEAGUES[countryIndex];
      const relevant = countryIndex < 0 || yearRows.some(({ row }) => clubBelongsToLeague(row.club, league ?? LEAGUES[0]));
      const saved = yearRows.some(({ row }) => (row.trophyCounts[trophy.key] ?? 0) > 0);
      const discontinued = ["recopa_europa", "intertoto", "supercopa_libertadores", "copa_mercosur", "copa_conmebol"].includes(trophy.key);
      if ((!relevant && !saved) || (discontinued && !saved) || (!saved && ((trophy.key === "conference_league" && year < 2022) || (trophy.key === "copa_liga_chile" && year < 2026)))) continue;
      const winner = trophy.key === "champions" ? champions : trophy.key === "libertadores" ? libertadores : competitionWinner(year, trophy.key, yearRows, participatedClubs);
      const winners = competitionWinners.get(trophy.key) ?? new Map<number, string>();
      winners.set(year, winner);
      competitionWinners.set(trophy.key, winners);
      if (trophy.key === "champions" || trophy.key === "libertadores") continue;
      addToMap(newsEvents, year, { id: `${trophy.key}-${year}`, trophyKey: trophy.key, kind: "competition", winner,
        text: `${winner} ganó ${trophy.label} de ${year}${saved ? ` con ${playerName}` : " en esta simulación"}.` });
    }
    const playerChampions = yearRows.some(({ row }) => (row.trophyCounts["champions"] ?? 0) > 0);
    const playerLibertadores = yearRows.some(({ row }) => (row.trophyCounts["libertadores"] ?? 0) > 0);
    addToMap(newsEvents, year, {
      id: `champions-${year}`, trophyKey: "champions", kind: "competition",
      winner: champions,
      text: `${champions} ganó la Champions League de ${year}${playerChampions ? ` con ${playerName}` : " en esta simulación"}.`,
    });
    addToMap(newsEvents, year, {
      id: `libertadores-${year}`, trophyKey: "libertadores", kind: "competition",
      winner: libertadores,
      text: `${libertadores} ganó la Copa Libertadores de ${year}${playerLibertadores ? ` con ${playerName}` : " en esta simulación"}.`,
    });
  }

  const messiWorldCupYear = !playerWorldCupYears.has(2022) ? 2022 : !playerWorldCupYears.has(2026) ? 2026 : null;
  if (messiWorldCupYear !== null) {
    addToMap(rivalEvents, messiWorldCupYear, {
      id: `messi-mundial-${messiWorldCupYear}`, rival: "Lionel Messi", trophyKey: "mundial",
      text: `Lionel Messi ganó el Mundial con Argentina a los ${messiWorldCupYear - MESSI_BIRTH_YEAR} años.${messiWorldCupYear === 2026 ? " Como tu jugador ganó el Mundial de 2022, Argentina lo ganó en la siguiente cita disponible." : ""}`,
    });
  }

  const worldCupWinners = new Map<number, string>();
  for (let year = 2022; year <= lastSavedYear; year += 4) {
    const playerWon = playerWorldCupYears.has(year);
    const winner = playerWon
      ? nationalTeamDisplayName(nationality?.trim() || "Tu selección")
      : year === messiWorldCupYear
        ? "Argentina"
        : WORLD_CUP_WINNERS.filter((team) => normalizeHistoricalName(team) !== normalizeHistoricalName(nationalTeamDisplayName(nationality ?? "")))[((year - 2022) / 4) % Math.max(1, WORLD_CUP_WINNERS.length - 1)] ?? "Francia";
    worldCupWinners.set(year, winner);
    {
      addToMap(newsEvents, year, {
        id: `mundial-${year}`, trophyKey: "mundial", kind: "competition",
        winner,
        text: `${winner} ganó el Mundial de ${year}${playerWon ? ` con ${playerName}` : " en esta simulación"}.`,
      });
    }
  }

  // Every post-2018 result is a simulated branch; saved player awards always win.
  const nationalWinners = new Map<string, Map<number, string>>([["mundial", worldCupWinners]]);
  for (let year = 2019; year <= lastSavedYear; year += 1) {
    const yearRows = rows.filter((row) => row.year === year);
    const active = RIVAL_PROFILES.filter((profile) => profileClub(profile, year, transferClubs));
    const choosePlayer = (key: string, candidates = active) => {
      if (yearRows.some(({ row }) => (row.trophyCounts[key] ?? 0) > 0)) return playerName;
      return candidates[(year + key.length) % candidates.length]?.name ?? "Álex Vega (personaje ficticio)";
    };
    for (const key of ["copa_america", "eurocopa", "finalissima"]) {
      const saved = yearRows.some(({ row }) => (row.trophyCounts[key] ?? 0) > 0);
      const scheduled = key === "copa_america" ? year === 2019 || year === 2021 || (year >= 2024 && year % 4 === 0) : key === "eurocopa" ? year === 2021 || (year >= 2024 && year % 4 === 0) : year === 2022 || (year >= 2025 && year % 4 === 1);
      if (!saved && !scheduled) continue;
      const pool = key === "copa_america" ? ["Argentina", "Brasil", "Uruguay", "Colombia"] : key === "eurocopa" ? ["España", "Francia", "Alemania", "Inglaterra", "Portugal", "Italia"] : [nationalWinners.get("copa_america")?.get(year - 1) ?? "Argentina", nationalWinners.get("eurocopa")?.get(year - 1) ?? "España"];
      const playerNation = nationalTeamDisplayName(nationality ?? "Tu selección");
      const eligible = pool.filter((nation) => normalizeHistoricalName(nation) !== normalizeHistoricalName(playerNation));
      const winner = saved ? playerNation : eligible[year % eligible.length] ?? "Otra selección (simulada)";
      const winners = nationalWinners.get(key) ?? new Map<number, string>();
      winners.set(year, winner); nationalWinners.set(key, winners);
      addToMap(newsEvents, year, { id: `${key}-${year}`, trophyKey: key, kind: "competition", winner,
        text: `${winner} ganó ${TROPHIES.find((trophy) => trophy.key === key)?.label ?? key} de ${year}${saved ? ` con ${playerName}` : " en esta simulación"}.` });
    }
    for (const trophy of TROPHIES.filter((trophy) => trophy.group === "individual" && trophy.country === "individual")) {
      const key = trophy.key;
      if (["balon_oro", "botin_oro_europeo", "bota_oro"].includes(key)) continue;
      const saved = yearRows.some(({ row }) => (row.trophyCounts[key] ?? 0) > 0);
      if (!saved && ((["balon_oro_mundial", "bota_oro_mundial"].includes(key) && !worldCupWinners.has(year)) || (key === "gerd_muller" && year < 2021) || key === "super_balon_oro")) continue;
      const competition = key.includes("mundial_clubes") ? "mundial_clubes" : key.includes("mundial") ? "mundial" : key.includes("champions") ? "champions" : key.includes("libertadores") ? "libertadores" : null;
      const team = competition ? competitionWinners.get(competition)?.get(year) ?? nationalWinners.get(competition)?.get(year) : null;
      const eligible = active.filter((profile) => (!team || normalizeHistoricalName(profileClub(profile, year, transferClubs) ?? "") === normalizeHistoricalName(team) || profile.nationality === team) && (key !== "golden_boy" || year - profile.birthYear <= 21));
      const winner = !saved && team && !eligible.length ? `Jugador de ${team} (personaje ficticio)` : choosePlayer(key, eligible.length ? eligible : key === "golden_boy" ? active.filter((profile) => year - profile.birthYear <= 21) : active);
      addToMap(newsEvents, year, { id: `${key}-${year}`, trophyKey: key, kind: "award", winner,
        text: `${winner} ganó ${trophy.label} de ${year}${saved ? "." : " en esta simulación."}` });
    }
  }

  for (const [year, winner] of ballonWinners) {
    addToMap(newsEvents, year, { id: `balon-${year}`, trophyKey: "balon_oro", kind: "award", winner,
      text: `${winner} ganó el Balón de Oro de ${year} en esta simulación.` });
  }
  for (const [year, winner] of goldenShoeWinners) {
    addToMap(newsEvents, year, { id: `botin-${year}`, trophyKey: "botin_oro_europeo", kind: "award", winner,
      text: `${winner} ganó el Botín de Oro europeo de ${year} en esta simulación.` });
  }

  for (let year = 2019; year <= lastSavedYear; year += 1) {
    const yearRows = rows.filter((row) => row.year === year);
    for (const league of LEAGUES) {
      const playerWon = yearRows.some(({ row }) => (row.trophyCounts[league.key] ?? 0) > 0);
      const activeCandidates = RIVAL_PROFILES.filter((profile) =>
        clubBelongsToLeague(profileClub(profile, year, transferClubs), league),
      );
      const candidate = activeCandidates[(year + league.key.length) % activeCandidates.length];
      const fallback = league.fallbacks[(year + league.key.length) % league.fallbacks.length] ?? "Goleador simulado";
      const winner = playerWon ? playerName : candidate?.name ?? fallback;
      addToMap(newsEvents, year, {
        id: `${league.key}-${year}`, trophyKey: league.key, kind: "scorer",
        winner,
        text: `${winner} fue el máximo goleador ${league.label.startsWith("el ") ? `del ${league.label.slice(3)}` : `de ${league.label}`} en ${year}${playerWon ? "" : " en esta simulación"}.`,
      });
    }
  }

  const rivals: RivalSummary[] = RIVAL_PROFILES.map((profile) => {
    const clubs: string[] = [];
    for (let year = 2019; year <= Math.min(maxYear, profile.lastYear); year += 1) {
      const club = profileClub(profile, year, transferClubs);
      const previous = year > 2019 ? profileClub(profile, year - 1, transferClubs) : null;
      if (club && !clubs.includes(club)) clubs.push(club);
      if (club && previous && club !== previous && year >= 2019) {
        addToMap(rivalEvents, year, {
          id: `${profile.id}-fichaje-${year}`, rival: profile.name, trophyKey: "fichaje",
          text: `Fichaje simulado: ${profile.name} dejó ${previous} y se trasladó a ${club}.`,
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
      ...[...championsWinners].filter(([year, club]) =>
        normalizeHistoricalName(profileClub(profile, year, transferClubs) ?? "") === normalizeHistoricalName(club),
      ).map(([year]) => year),
    ];
    const worldCupYears = profile.id === "messi"
      ? messiWorldCupYear === null ? [] : [messiWorldCupYear]
      : [...profile.baseWorldCups, ...[...worldCupWinners].filter(([year, winner]) => winner === profile.nationality && profileClub(profile, year, transferClubs)).map(([year]) => year)];

    return {
      id: profile.id,
      name: profile.name,
      ballonDOr: ballonYears.length,
      ballonYears: [...new Set(ballonYears)].sort((a, b) => a - b),
      goldenShoes: new Set(goldenShoeYears).size,
      goldenShoeYears: [...new Set(goldenShoeYears)].sort((a, b) => a - b),
      worldCups: new Set(worldCupYears).size,
      worldCupYears: [...new Set(worldCupYears)].sort((a, b) => a - b),
      champions: new Set(championsYears).size,
      championsYears: [...new Set(championsYears)].sort((a, b) => a - b),
      clubs,
      honours: TROPHIES.filter((trophy) => !["balon_oro", "botin_oro_europeo", "mundial", "champions"].includes(trophy.key)).flatMap((trophy) => {
        const years = [...newsEvents].filter(([year, events]) => events.some((event) => event.trophyKey === trophy.key && (event.winner === profile.name || (trophy.group === "club" && normalizeHistoricalName(event.winner ?? "") === normalizeHistoricalName(profileClub(profile, year, transferClubs) ?? "")) || (trophy.group === "seleccion" && event.winner === profile.nationality && profileClub(profile, year, transferClubs))))).map(([year]) => year);
        return years.length ? [{ label: trophy.label, years }] : [];
      }),
      note: profile.id === "messi" || profile.id === "cristiano" ? null : "Premios y fichajes desde 2019 simulados. Los hijos y personajes ficticios son proyecciones, no hechos ni predicciones.",
    };
  });

  const messi = rivals.find((rival) => rival.id === "messi");
  const messiNotes: string[] = [];
  if ((messi?.ballonDOr ?? 0) < 8) messiNotes.push("No quedaron suficientes años disponibles para completar sus ocho Balones de Oro antes de los 41.");
  if ((messi?.goldenShoes ?? 0) < 6) messiNotes.push("No quedaron suficientes años disponibles para completar sus seis Botines de Oro antes de los 41.");
  if (messiWorldCupYear === null) messiNotes.push("Tu jugador ganó 2022 y 2026; no queda otro Mundial antes de que Messi cumpla 41 años.");
  if (messi) messi.note = messiNotes.length > 0 ? messiNotes.join(" ") : null;
  const cristiano = rivals.find((rival) => rival.id === "cristiano");
  if (cristiano) cristiano.note = "Sus cinco Balones de Oro, cuatro Botines europeos y cinco Champions pertenecen a la historia real anterior a 2019.";


  return { rivalEvents, newsEvents, rivals };
}
