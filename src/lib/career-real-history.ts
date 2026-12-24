// Real-world data, separated by year. Checked in December 2026.
// The 2018 baseline NEVER includes later goals: every later tournament is added by its own year.

/** Last calendar year with real results. From the next one on, everything is simulated. */
export const REAL_DATA_END_YEAR = 2026;

/**
 * false → verified real 2026 results win over the old hand-picked ones.
 * true  → restore your earlier 2026 choices (e.g. Manchester City as 2026 champion).
 */
export const USE_CUSTOM_2026_RESULTS: boolean = false;

/** Career World Cup goals up to and including 2018. */
export const WORLD_CUP_GOALS_2018: Record<string, number> = {
  messi: 6, cristiano: 7, mbappe: 4, neymar: 6, kane: 6, modric: 2, benzema: 3,
};

/** World Cup goals by edition after 2018. Players not listed count as 0. */
export const WORLD_CUP_GOALS_BY_YEAR: Record<number, Record<string, number>> = {
  2022: { mbappe: 8, messi: 7, bellingham: 1, cristiano: 1, kane: 2, neymar: 2, saka: 3, lewandowski: 2 },
  2026: {
    mbappe: 10, messi: 8, haaland: 7, bellingham: 7, kane: 6, vinicius: 4,
    cristiano: 3, saka: 3, neymar: 1, musiala: 1, lamine: 1,
  },
};

/** Career Copa América goals up to 2018. */
export const COPA_AMERICA_GOALS_2018: Record<string, number> = { messi: 8, neymar: 3 };

export const COPA_AMERICA_GOALS_BY_YEAR: Record<number, Record<string, number>> = {
  2019: { messi: 1 },
  2021: { messi: 4, neymar: 2 },
  2024: { messi: 1, vinicius: 2 },
};

export const VERIFIED_2026_COMPETITIONS: Record<string, string> = {
  champions: "Paris Saint-Germain", europa_league: "Aston Villa", conference_league: "Crystal Palace",
  supercopa_uefa: "Paris Saint-Germain", intercontinental: "Paris Saint-Germain", libertadores: "Palmeiras",
  premier: "Arsenal", laliga: "Barcelona", serie_a: "Inter", bundesliga: "Bayern Múnich",
  ligue_1: "Paris Saint-Germain", copa_italia: "Inter", copa_rey: "Real Sociedad",
  fa_cup: "Manchester City", efl_cup: "Manchester City",
};

export const VERIFIED_2026_AWARDS: Record<string, string> = {
  balon_oro_mundial: "Rodri", bota_oro_mundial: "Kylian Mbappé", gerd_muller: "Harry Kane",
};

export const VERIFIED_2026_SCORERS: Record<string, string> = {
  goleador_premier: "Erling Haaland", goleador_laliga: "Kylian Mbappé",
  goleador_bundesliga: "Harry Kane", goleador_ligue_1: "Esteban Lepaul",
};

/**
 * Real goals by calendar year for the two players chasing 1,000.
 * Totals at the end of 2018: Cristiano 672 (587 club + 85 selección), Messi 638 (573 + 65).
 * End of 2026: Cristiano 992 (846 + 146), Messi 937 (811 + 126).
 */
export const REAL_CLUB_GOALS: Record<string, Record<number, number>> = {
  cristiano: { 2019: 25, 2020: 41, 2021: 34, 2022: 13, 2023: 44, 2024: 36, 2025: 33, 2026: 33 },
  messi: { 2019: 45, 2020: 26, 2021: 34, 2022: 17, 2023: 20, 2024: 23, 2025: 43, 2026: 30 },
};

/** Every national-team goal of the year (World Cup and Copa América included). */
export const REAL_NATIONAL_GOALS: Record<string, Record<number, number>> = {
  cristiano: { 2019: 14, 2020: 3, 2021: 13, 2022: 3, 2023: 10, 2024: 7, 2025: 8, 2026: 3 },
  messi: { 2019: 5, 2020: 1, 2021: 9, 2022: 18, 2023: 8, 2024: 6, 2025: 3, 2026: 11 },
};

/** Projection (not real data): club goals after 2026, enough for both to pass 1,000. */
export const PROJECTED_CLUB_GOALS: Record<string, Record<number, number>> = {
  cristiano: { 2027: 24 },
  messi: { 2027: 33, 2028: 31 },
};

/** Both retired from international football in 2026. */
export const INTERNATIONAL_LAST_YEAR: Record<string, number> = { cristiano: 2026, messi: 2026 };
