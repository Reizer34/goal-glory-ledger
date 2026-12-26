// Pure helpers for the career comparator: trophy catalogue, running totals and head-to-head.

export const MAX_SEASONS = 35;

export type TrophyGroup = "club" | "seleccion" | "individual";

/**
 * Section the trophy is shown under. Club trophies are split by country /
 * confederation so the forms and the comparison table read like a league table.
 */
export type TrophyCountry =
  | "inglaterra"
  | "italia"
  | "espana"
  | "alemania"
  | "francia"
  | "chile"
  | "brasil"
  | "argentina"
  | "europa"
  | "sudamerica"
  | "mundo"
  | "seleccion"
  | "juveniles"
  | "individual";

export type TrophyKind = "liga" | "copa" | "supercopa" | "internacional" | "individual";

export interface Trophy {
  key: string;
  label: string;
  short: string;
  /** Drives the math: club + selección count in Palmarés, individual only in Total trofeos. */
  group: TrophyGroup;
  /** Drives the grouping shown to the user. */
  country: TrophyCountry;
  /** Supplies a default score when a future trophy has no explicit points. */
  kind: TrophyKind;
  points?: number;
  /** Legacy keys remain readable and scoreable, but no longer get their own card. */
  hidden?: boolean;
}

export const LEAGUE_SCORER_TROPHY_KEYS = [
  "goleador_premier",
  "goleador_serie_a",
  "goleador_laliga",
  "goleador_bundesliga",
  "goleador_ligue_1",
  "goleador_primera_chile",
  "goleador_brasileirao",
  "goleador_liga_argentina",
] as const;

const LEAGUE_SCORER_KEY_SET = new Set<string>(LEAGUE_SCORER_TROPHY_KEYS);

/** Defaults requested for competitions added to the catalogue later. */
export const DEFAULT_TROPHY_POINTS: Record<TrophyKind, number> = {
  liga: 35,
  copa: 15,
  supercopa: 10,
  internacional: 40,
  individual: 30,
};

export function trophyPoints(trophy: Trophy): number {
  return trophy.points ?? DEFAULT_TROPHY_POINTS[trophy.kind];
}

/** Order follows the user's spreadsheet columns, grouped by country. */
export const TROPHIES: Trophy[] = [
  // Inglaterra — liga más difícil del mundo según la escalera acordada
  { key: "premier", label: "Premier League", short: "Premier", group: "club", country: "inglaterra", kind: "liga", points: 60 },
  { key: "goleador_premier", label: "Goleador de la Premier League", short: "Goleador PL", group: "individual", country: "inglaterra", kind: "individual", points: 25, hidden: true },
  { key: "fa_cup", label: "FA Cup", short: "FA Cup", group: "club", country: "inglaterra", kind: "copa", points: 30 },
  { key: "community_shield", label: "Community Shield", short: "C. Shield", group: "club", country: "inglaterra", kind: "supercopa", points: 12 },
  { key: "efl_cup", label: "EFL Cup", short: "EFL", group: "club", country: "inglaterra", kind: "copa", points: 18 },

  // Italia
  { key: "serie_a", label: "Serie A", short: "Serie A", group: "club", country: "italia", kind: "liga", points: 50 },
  { key: "goleador_serie_a", label: "Goleador de la Serie A", short: "Goleador SA", group: "individual", country: "italia", kind: "individual", points: 22, hidden: true },
  { key: "copa_italia", label: "Copa de Italia", short: "Copa Italia", group: "club", country: "italia", kind: "copa", points: 25 },
  { key: "supercopa_italia", label: "Supercopa Italiana", short: "Superc. Italia", group: "club", country: "italia", kind: "supercopa", points: 10 },

  // España
  { key: "laliga", label: "LaLiga (Liga de España)", short: "LaLiga", group: "club", country: "espana", kind: "liga", points: 50 },
  { key: "goleador_laliga", label: "Goleador de LaLiga", short: "Goleador LL", group: "individual", country: "espana", kind: "individual", points: 22, hidden: true },
  { key: "copa_rey", label: "Copa del Rey", short: "Copa Rey", group: "club", country: "espana", kind: "copa", points: 25 },
  { key: "supercopa_espana", label: "Supercopa de España", short: "Superc. España", group: "club", country: "espana", kind: "supercopa", points: 10 },

  // Alemania
  { key: "bundesliga", label: "Bundesliga", short: "Bundesliga", group: "club", country: "alemania", kind: "liga", points: 45 },
  { key: "goleador_bundesliga", label: "Goleador de la Bundesliga", short: "Goleador BL", group: "individual", country: "alemania", kind: "individual", points: 20, hidden: true },
  { key: "dfb_pokal", label: "Copa de Alemania (DFB-Pokal)", short: "DFB-Pokal", group: "club", country: "alemania", kind: "copa", points: 22 },
  { key: "supercopa_alemania", label: "DFL Supercup (Supercopa de Alemania)", short: "DFL Supercup", group: "club", country: "alemania", kind: "supercopa", points: 9 },

  // Francia
  { key: "ligue_1", label: "Ligue 1", short: "Ligue 1", group: "club", country: "francia", kind: "liga", points: 35 },
  { key: "goleador_ligue_1", label: "Goleador de la Ligue 1", short: "Goleador L1", group: "individual", country: "francia", kind: "individual", points: 18, hidden: true },
  { key: "copa_fracia", label: "Copa de Francia", short: "Copa Francia", group: "club", country: "francia", kind: "copa", points: 18 },
  { key: "trofeo_campeones_fracia", label: "Trophée des Champions (Supercopa de Francia)", short: "Trophée Ch.", group: "club", country: "francia", kind: "supercopa", points: 9 },

  // Chile
  { key: "primera_chile", label: "Primera División de Chile", short: "Liga Chile", group: "club", country: "chile", kind: "liga", points: 20 },
  { key: "goleador_primera_chile", label: "Goleador de la Primera División de Chile", short: "Goleador CHI", group: "individual", country: "chile", kind: "individual", points: 10, hidden: true },
  { key: "copa_chile", label: "Copa de Chile", short: "Copa Chile", group: "club", country: "chile", kind: "copa", points: 10 },
  { key: "supercopa_chile", label: "Supercopa de Chile", short: "Superc. Chile", group: "club", country: "chile", kind: "supercopa", points: 5 },
  { key: "copa_liga_chile", label: "Copa de la Liga de Chile", short: "Copa Liga Chile", group: "club", country: "chile", kind: "copa", points: 7 },

  // Brasil
  { key: "brasileirao", label: "Brasileirão (Liga de Brasil)", short: "Brasileirão", group: "club", country: "brasil", kind: "liga", points: 30 },
  { key: "goleador_brasileirao", label: "Goleador del Brasileirão", short: "Goleador BRA", group: "individual", country: "brasil", kind: "individual", points: 15, hidden: true },
  { key: "copa_brasil", label: "Copa de Brasil", short: "Copa Brasil", group: "club", country: "brasil", kind: "copa", points: 15 },
  { key: "supercopa_brasil", label: "Supercopa de Brasil", short: "Superc. Brasil", group: "club", country: "brasil", kind: "supercopa", points: 8 },

  // Argentina
  { key: "liga_argentina", label: "Liga de Argentina", short: "Liga Arg.", group: "club", country: "argentina", kind: "liga", points: 25 },
  { key: "goleador_liga_argentina", label: "Goleador de la Liga de Argentina", short: "Goleador ARG", group: "individual", country: "argentina", kind: "individual", points: 12, hidden: true },
  { key: "copa_argentina", label: "Copa Argentina", short: "Copa Arg.", group: "club", country: "argentina", kind: "copa", points: 12 },
  { key: "supercopa_argentina", label: "Supercopa Argentina", short: "Superc. Arg.", group: "club", country: "argentina", kind: "supercopa", points: 6 },

  // Europa (clubes)
  { key: "champions", label: "Champions League", short: "UCL", group: "club", country: "europa", kind: "internacional", points: 100 },
  { key: "europa_league", label: "Europa League", short: "UEL", group: "club", country: "europa", kind: "internacional", points: 40 },
  { key: "conference_league", label: "Conference League", short: "UECL", group: "club", country: "europa", kind: "internacional", points: 20 },
  { key: "recopa_europa", label: "Recopa de Europa", short: "Recopa Eur.", group: "club", country: "europa", kind: "internacional", points: 30 },
  { key: "supercopa_uefa", label: "Supercopa de la UEFA", short: "Supercopa UEFA", group: "club", country: "europa", kind: "internacional", points: 15 },
  { key: "intertoto", label: "Copa Intertoto", short: "Intertoto", group: "club", country: "europa", kind: "internacional", points: 8 },

  // Sudamérica (clubes)
  { key: "libertadores", label: "Copa Libertadores", short: "Libertad.", group: "club", country: "sudamerica", kind: "internacional", points: 75 },
  { key: "sudamericana", label: "Copa Sudamericana", short: "Sudamer.", group: "club", country: "sudamerica", kind: "internacional", points: 35 },
  { key: "recopa_sudamericana", label: "Recopa Sudamericana", short: "Recopa Sud.", group: "club", country: "sudamerica", kind: "internacional", points: 15 },
  { key: "supercopa_libertadores", label: "Supercopa Libertadores", short: "Superc. Lib.", group: "club", country: "sudamerica", kind: "internacional", points: 25 },
  { key: "copa_mercosur", label: "Copa Mercosur", short: "Mercosur", group: "club", country: "sudamerica", kind: "internacional", points: 15 },
  { key: "copa_conmebol", label: "Copa Conmebol", short: "Conmebol", group: "club", country: "sudamerica", kind: "internacional", points: 10 },

  // Mundial de clubes
  { key: "intercontinental", label: "Copa Intercontinental", short: "Interc.", group: "club", country: "mundo", kind: "internacional", points: 50 },
  { key: "mundial_clubes", label: "Mundial de Clubes", short: "M. Clubes", group: "club", country: "mundo", kind: "internacional", points: 55 },

  // Selección
  { key: "mundial", label: "Mundial", short: "Mundial", group: "seleccion", country: "seleccion", kind: "internacional", points: 150 },
  { key: "copa_america", label: "Copa América", short: "C. Amér.", group: "seleccion", country: "seleccion", kind: "internacional", points: 80 },
  { key: "eurocopa", label: "Eurocopa", short: "Eurocopa", group: "seleccion", country: "seleccion", kind: "internacional", points: 80 },
  { key: "finalissima", label: "Finalissima", short: "Finaliss.", group: "seleccion", country: "seleccion", kind: "internacional", points: 25 },
  { key: "oro_olimpico", label: "Oro olímpico", short: "Oro olímp.", group: "seleccion", country: "seleccion", kind: "internacional", points: 30 },
  { key: "copa_confederaciones", label: "Copa Confederaciones", short: "Confed.", group: "seleccion", country: "seleccion", kind: "internacional", points: 25 },

  // Selecciones juveniles (separadas de la selección mayor)
  { key: "mundial_sub17", label: "Mundial Sub-17", short: "Mund. S17", group: "seleccion", country: "juveniles", kind: "internacional", points: 15 },
  { key: "mundial_sub20", label: "Mundial Sub-20", short: "Mund. S20", group: "seleccion", country: "juveniles", kind: "internacional", points: 20 },
  { key: "sudamericano_sub20", label: "Sudamericano Sub-20", short: "Sudam. 20", group: "seleccion", country: "juveniles", kind: "internacional", points: 8 },

  // Premios individuales
  { key: "balon_oro", label: "Balón de Oro", short: "B. Oro", group: "individual", country: "individual", kind: "individual", points: 100 },
  { key: "bota_oro", label: "Bota de Oro de Liga", short: "Bota liga", group: "individual", country: "individual", kind: "individual", points: 45 },
  { key: "botin_oro_europeo", label: "Botín de Oro europeo", short: "Botín Eur.", group: "individual", country: "individual", kind: "individual", points: 45 },
  { key: "the_best", label: "The Best FIFA", short: "The Best", group: "individual", country: "individual", kind: "individual", points: 70 },
  { key: "mejor_jugador_champions", label: "Mejor jugador Champions", short: "MVP UCL", group: "individual", country: "individual", kind: "individual", points: 40 },
  { key: "balon_oro_mundial", label: "Balón de Oro del Mundial", short: "B. Oro Mund.", group: "individual", country: "individual", kind: "individual", points: 70 },
  { key: "bota_oro_mundial", label: "Bota de Oro del Mundial", short: "Bota Mund.", group: "individual", country: "individual", kind: "individual", points: 40 },
  { key: "puskas", label: "Premio Puskás", short: "Puskás", group: "individual", country: "individual", kind: "individual", points: 15 },
  { key: "golden_boy", label: "Golden Boy", short: "Golden Boy", group: "individual", country: "individual", kind: "individual", points: 25 },
  { key: "gerd_muller", label: "Trofeo Gerd Müller", short: "G. Müller", group: "individual", country: "individual", kind: "individual", points: 30 },
  { key: "balon_oro_mundial_clubes", label: "Balón de Oro del Mundial de Clubes", short: "B. Oro M. Clubes", group: "individual", country: "individual", kind: "individual", points: 20 },
  { key: "super_balon_oro", label: "Super Balón de Oro", short: "Súper B. Oro", group: "individual", country: "individual", kind: "individual", points: 200 },
  { key: "mejor_jugador_libertadores", label: "Mejor jugador de la Libertadores", short: "MVP Libertad.", group: "individual", country: "individual", kind: "individual", points: 25 },
];

export const TROPHY_GROUP_LABELS: Record<TrophyGroup, string> = {
  club: "Títulos de club",
  seleccion: "Títulos con la selección",
  individual: "Premios individuales",
};

/** Display order of the trophy sections, top to bottom. */
export const TROPHY_COUNTRY_ORDER: TrophyCountry[] = [
  "inglaterra",
  "italia",
  "espana",
  "alemania",
  "francia",
  "chile",
  "brasil",
  "argentina",
  "europa",
  "sudamerica",
  "mundo",
  "seleccion",
  "juveniles",
  "individual",
];

export const TROPHY_COUNTRY_LABELS: Record<TrophyCountry, string> = {
  inglaterra: "Inglaterra",
  italia: "Italia",
  espana: "España",
  alemania: "Alemania",
  francia: "Francia",
  chile: "Chile",
  brasil: "Brasil",
  argentina: "Argentina",
  europa: "Europa · Clubes",
  sudamerica: "Sudamérica · Clubes",
  mundo: "Mundial de Clubes",
  seleccion: "Títulos con la selección",
  juveniles: "Selecciones juveniles",
  individual: "Premios individuales",
};

const TROPHY_BY_KEY = new Map(TROPHIES.map((t) => [t.key, t]));
const GROUP_OF = new Map(TROPHIES.map((t) => [t.key, t.group]));

export type TrophyCounts = Record<string, number>;

/** All saved league-scorer variants feed the single visible Bota de Oro de Liga card. */
export function displayTrophyCount(trophies: TrophyCounts, key: string): number {
  if (key !== "bota_oro") return trophies[key] ?? 0;
  return (trophies["bota_oro"] ?? 0) + LEAGUE_SCORER_TROPHY_KEYS.reduce(
    (total, legacyKey) => total + (trophies[legacyKey] ?? 0),
    0,
  );
}

/** Editing the unified count replaces its legacy variants; other trophies remain unchanged. */
export function setDisplayTrophyCount(trophies: TrophyCounts, key: string, value: number): TrophyCounts {
  const next = { ...trophies };
  if (key === "bota_oro") for (const legacyKey of LEAGUE_SCORER_TROPHY_KEYS) delete next[legacyKey];
  if (value <= 0) delete next[key];
  else next[key] = value;
  return next;
}

export function isLegacyLeagueScorerKey(key: string): boolean {
  return LEAGUE_SCORER_KEY_SET.has(key);
}

export interface CareerSeason {
  id: string;
  season_number: number;
  label: string | null;
  club: string | null;
  age?: number | null;
  matches: number;
  goals: number;
  assists: number;
  nt_matches: number;
  nt_goals: number;
  nt_assists: number;
  /** Tournament-specific totals used by scoring records; older saved rows default to zero. */
  world_cup_goals?: number;
  copa_america_goals?: number;
  trophies: unknown;
}

/**
 * Normalises the stored trophies object to known keys with positive whole counts.
 * Old seasons saved "mundial_juvenil" (both youth World Cups together): the age of that
 * season decides which one it was (17 or younger: Sub-17; otherwise Sub-20).
 */
export function parseTrophies(raw: unknown, age?: number | null): TrophyCounts {
  const out: TrophyCounts = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const n = Math.floor(Number(v));
    const key = k === "mundial_juvenil" ? (age != null && age <= 17 ? "mundial_sub17" : "mundial_sub20") : k;
    if (GROUP_OF.has(key) && Number.isFinite(n) && n > 0) out[key] = (out[key] ?? 0) + n;
  }
  return out;
}

/** Trophies won in a single season, split into team (club + selección) and individual. */
export function seasonTrophyCounts(trophies: TrophyCounts) {
  let team = 0;
  let individual = 0;
  for (const [k, n] of Object.entries(trophies)) {
    if (GROUP_OF.get(k) === "individual") individual += n;
    else if (GROUP_OF.has(k)) team += n;
  }
  return { team, individual, total: team + individual };
}

/** The catalogue split into the country / scope sections shown in forms and tables. */
export interface TrophySection {
  country: TrophyCountry;
  label: string;
  trophies: Trophy[];
}

export function trophiesByCountry(): TrophySection[] {
  return TROPHY_COUNTRY_ORDER.map((country) => ({
    country,
    label: TROPHY_COUNTRY_LABELS[country],
    trophies: TROPHIES.filter((t) => t.country === country && !t.hidden),
  })).filter((section) => section.trophies.length > 0);
}

export interface SeasonRow extends CareerSeason {
  trophyCounts: TrophyCounts;
  /** Trofeo temporada: team trophies (the ones that count in Palmarés) won that season. */
  seasonTrophies: number;
  goalsTotal: number;
  assistsTotal: number;
  ntGoalsTotal: number;
  ntAssistsTotal: number;
  /** Palmarés: running count of team trophies (club + selección). */
  palmares: number;
  /** Total trofeos: running count of palmarés plus individual awards. */
  totalTrophies: number;
}

export function buildSeasonRows(seasons: CareerSeason[]): SeasonRow[] {
  const sorted = [...seasons].sort((a, b) => a.season_number - b.season_number);
  let g = 0, a = 0, ng = 0, na = 0, pal = 0, tot = 0;
  return sorted.map((s) => {
    const trophyCounts = parseTrophies(s.trophies, s.age);
    const c = seasonTrophyCounts(trophyCounts);
    g += s.goals; a += s.assists; ng += s.nt_goals; na += s.nt_assists;
    pal += c.team; tot += c.total;
    return {
      ...s,
      trophyCounts,
      seasonTrophies: c.team,
      goalsTotal: g,
      assistsTotal: a,
      ntGoalsTotal: ng,
      ntAssistsTotal: na,
      palmares: pal,
      totalTrophies: tot,
    };
  });
}

export interface CareerSummary {
  seasons: number;
  performance: SeasonPerformance;
  matches: number;
  goals: number;
  assists: number;
  nt_matches: number;
  nt_goals: number;
  nt_assists: number;
  trophies: TrophyCounts;
  palmares: number;
  individual: number;
  totalTrophies: number;
}

export interface SeasonPerformance {
  playedSeasons: number;
  goalsPerSeason: number;
  assistsPerSeason: number;
  titlesPerSeason: number;
  awardsPerSeason: number;
  contributionsPerMatch: number;
  peakContributions: number;
  titleSeasonRatio: number;
}

/** Empty future seasons are not treated as seasons played. */
export function seasonPerformance(seasons: CareerSeason[]): SeasonPerformance {
  const played = seasons.filter((s) =>
    s.matches + s.goals + s.assists + s.nt_matches + s.nt_goals + s.nt_assists > 0 ||
    seasonTrophyCounts(parseTrophies(s.trophies, s.age)).total > 0,
  );
  let goals = 0, assists = 0, matches = 0, titles = 0, awards = 0, peak = 0, titleSeasons = 0;
  for (const s of played) {
    const g = s.goals + s.nt_goals;
    const a = s.assists + s.nt_assists;
    const trophies = seasonTrophyCounts(parseTrophies(s.trophies, s.age));
    goals += g; assists += a; matches += s.matches + s.nt_matches;
    titles += trophies.team; awards += trophies.individual;
    peak = Math.max(peak, g + a);
    if (trophies.team > 0) titleSeasons += 1;
  }
  const count = played.length;
  return {
    playedSeasons: count,
    goalsPerSeason: count ? goals / count : 0,
    assistsPerSeason: count ? assists / count : 0,
    titlesPerSeason: count ? titles / count : 0,
    awardsPerSeason: count ? awards / count : 0,
    contributionsPerMatch: matches ? (goals + assists) / matches : 0,
    peakContributions: peak,
    titleSeasonRatio: count ? titleSeasons / count : 0,
  };
}

export function summarizeCareer(seasons: CareerSeason[]): CareerSummary {
  const s: CareerSummary = {
    seasons: seasons.length,
    performance: seasonPerformance(seasons),
    matches: 0, goals: 0, assists: 0, nt_matches: 0, nt_goals: 0, nt_assists: 0,
    trophies: {}, palmares: 0, individual: 0, totalTrophies: 0,
  };
  for (const row of seasons) {
    s.matches += row.matches; s.goals += row.goals; s.assists += row.assists;
    s.nt_matches += row.nt_matches; s.nt_goals += row.nt_goals; s.nt_assists += row.nt_assists;
    const t = parseTrophies(row.trophies, row.age);
    for (const [k, n] of Object.entries(t)) s.trophies[k] = (s.trophies[k] ?? 0) + n;
    const c = seasonTrophyCounts(t);
    s.palmares += c.team; s.individual += c.individual; s.totalTrophies += c.total;
  }
  return s;
}

export interface CareerScore {
  /** Pillar 1: national-team titles and individual performance. */
  nationalTeam: number;
  /** Pillar 2: continental and world club trophies. */
  internationalClubs: number;
  /** Pillar 3: domestic leagues, cups and supercups. */
  local: number;
  /** Pillar 4: individual awards, club statistics and the efficiency bonus. */
  individualAndStats: number;
  awards: number;
  clubStats: number;
  efficiency: number;
  contributionsPerMatch: number;
  total: number;
}

/**
 * Automatic weighted score for any career. It only uses that career's stored
 * totals, so adding or editing another career cannot rescale existing scores.
 */
export function calculateCareerScore(career: CareerSummary): CareerScore {
  let nationalTeam = career.nt_goals * 3 + career.nt_assists * 2 + career.nt_matches * 0.5;
  let internationalClubs = 0;
  let local = 0;
  let awards = 0;

  for (const [key, count] of Object.entries(career.trophies)) {
    const trophy = TROPHY_BY_KEY.get(key);
    if (!trophy) continue;
    const points = trophyPoints(trophy) * count;
    if (trophy.group === "seleccion") nationalTeam += points;
    else if (trophy.group === "individual") awards += points;
    else if (trophy.country === "europa" || trophy.country === "sudamerica" || trophy.country === "mundo") {
      internationalClubs += points;
    } else local += points;
  }

  const clubStats = career.goals * 2 + career.assists * 1.5 + career.matches * 0.25;
  const totalMatches = career.matches + career.nt_matches;
  const totalContributions = career.goals + career.nt_goals + career.assists + career.nt_assists;
  const contributionsPerMatch = totalMatches > 0 ? totalContributions / totalMatches : 0;
  const efficiency = contributionsPerMatch * 500;
  const individualAndStats = awards + clubStats + efficiency;

  return {
    nationalTeam,
    internationalClubs,
    local,
    individualAndStats,
    awards,
    clubStats,
    efficiency,
    contributionsPerMatch,
    total: nationalTeam + internationalClubs + local + individualAndStats,
  };
}

export interface Metric {
  key: string;
  label: string;
  section: string;
  get: (s: CareerSummary) => number;
}

export const COMPARE_METRICS: Metric[] = [
  { key: "matches", label: "Partidos", section: "Club", get: (s) => s.matches },
  { key: "goals", label: "Goles", section: "Club", get: (s) => s.goals },
  { key: "assists", label: "Asistencias", section: "Club", get: (s) => s.assists },
  { key: "nt_matches", label: "Partidos", section: "Selección", get: (s) => s.nt_matches },
  { key: "nt_goals", label: "Goles", section: "Selección", get: (s) => s.nt_goals },
  { key: "nt_assists", label: "Asistencias", section: "Selección", get: (s) => s.nt_assists },
  ...trophiesByCountry().flatMap((section) =>
    section.trophies.map((t) => ({
      key: t.key,
      label: t.label,
      section: section.label,
      get: (s: CareerSummary) => displayTrophyCount(s.trophies, t.key),
    })),
  ),
  { key: "palmares", label: "Palmarés", section: "Totales", get: (s) => s.palmares },
  { key: "individual", label: "Premios individuales", section: "Totales", get: (s) => s.individual },
  { key: "total", label: "Total trofeos", section: "Totales", get: (s) => s.totalTrophies },
];

export interface CompareResult {
  /** Per metric: ids of the careers with the highest value (empty when nobody has any). */
  leaders: Record<string, string[]>;
  /** Categories each career wins outright (ties don't count); informational, not part of the score. */
  wins: Record<string, number>;
  /** Best career id, or null when it's a tie or there is no data. */
  best: string | null;
  /** Absolute four-pillar scores; they do not depend on the other selected careers. */
  scores: Record<string, CareerScore>;
  /** All career ids ordered by weighted score, then trophies and goals. */
  ranking: string[];
}

export function compareCareers(careers: { id: string; summary: CareerSummary }[]): CompareResult {
  const leaders: Record<string, string[]> = {};
  const wins: Record<string, number> = Object.fromEntries(careers.map((c) => [c.id, 0]));
  for (const m of COMPARE_METRICS) {
    const max = Math.max(0, ...careers.map((c) => m.get(c.summary)));
    const top = max > 0 ? careers.filter((c) => m.get(c.summary) === max).map((c) => c.id) : [];
    leaders[m.key] = top;
    const solo = top.length === 1 ? top[0] : undefined;
    if (solo !== undefined) wins[solo] = (wins[solo] ?? 0) + 1;
  }
  const scores = Object.fromEntries(
    careers.map((c) => [c.id, calculateCareerScore(c.summary)]),
  );
  const score = (id: string) => scores[id]?.total ?? 0;
  const ranked = [...careers].sort(
    (a, b) =>
      score(b.id) - score(a.id) ||
      b.summary.totalTrophies - a.summary.totalTrophies ||
      b.summary.goals + b.summary.nt_goals - (a.summary.goals + a.summary.nt_goals),
  );
  const [first, second] = ranked;
  const same =
    first && second &&
    Math.abs(score(first.id) - score(second.id)) < 1e-9 &&
    first.summary.totalTrophies === second.summary.totalTrophies &&
    first.summary.goals + first.summary.nt_goals === second.summary.goals + second.summary.nt_goals;
  const best = first && careers.length > 1 && score(first.id) > 0 && !same ? first.id : null;
  return { leaders, wins, scores, best, ranking: ranked.map((c) => c.id) };
}

export function seasonTitle(s: Pick<CareerSeason, "season_number" | "label">): string {
  return s.label?.trim() ? s.label.trim() : `T${s.season_number}`;
}

/** Año y edad sugeridos para una temporada nueva, a partir de la temporada anterior cargada. */
export function suggestNextSeason(
  seasons: Pick<CareerSeason, "season_number" | "label" | "age">[],
  number: number,
): { label: string; age: string } {
  const prev = [...seasons].filter((s) => s.season_number < number).sort((a, b) => b.season_number - a.season_number)[0];
  if (!prev) return { label: "", age: "" };
  const gap = number - prev.season_number;
  let label = "";
  const m = prev.label?.trim().match(/^(\d{4})(?:\s*[/-]\s*(\d{2}|\d{4}))?$/);
  if (m) {
    const y = Number(m[1]) + gap;
    label = m[2] ? `${y}/${m[2].length === 4 ? y + 1 : String((y + 1) % 100).padStart(2, "0")}` : String(y);
  }
  const age = prev.age != null ? String(prev.age + gap) : "";
  return { label, age };
}
