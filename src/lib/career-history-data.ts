// Real title totals at 31 December 2018. The alternate timeline adds to these
// totals from 2019; it never rewrites the historical baseline.

export function normalizeHistoricalName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export const CLUB_TITLE_TOTALS_2018: Record<string, Record<string, number>> = {
  arsenal: {
    premier: 13,
    fa_cup: 13,
    community_shield: 15,
    efl_cup: 2,
    recopa_europa: 1,
  },
  bayernmunich: {
    bundesliga: 28,
    dfb_pokal: 18,
    supercopa_alemania: 7,
    champions: 5,
    europa_league: 1,
    recopa_europa: 1,
    supercopa_uefa: 1,
    intercontinental: 2,
    mundial_clubes: 1,
  },
  chelsea: {
    premier: 6,
    fa_cup: 8,
    community_shield: 4,
    efl_cup: 5,
    champions: 1,
    europa_league: 1,
    recopa_europa: 2,
    supercopa_uefa: 1,
  },
  colocolo: {
    primera_chile: 32,
    copa_chile: 11,
    supercopa_chile: 2,
    libertadores: 1,
    recopa_sudamericana: 1,
  },
  juventus: {
    serie_a: 34,
    copa_italia: 13,
    supercopa_italia: 8,
    champions: 2,
    europa_league: 3,
    recopa_europa: 1,
    supercopa_uefa: 2,
    intertoto: 1,
    intercontinental: 2,
  },
  liverpool: {
    premier: 18,
    fa_cup: 7,
    community_shield: 15,
    efl_cup: 8,
    champions: 5,
    europa_league: 3,
    supercopa_uefa: 3,
  },
  manchestercity: {
    premier: 5,
    fa_cup: 5,
    community_shield: 5,
    efl_cup: 5,
    recopa_europa: 1,
  },
  manchesterunited: {
    premier: 20,
    fa_cup: 12,
    community_shield: 21,
    efl_cup: 5,
    champions: 3,
    europa_league: 1,
    recopa_europa: 1,
    supercopa_uefa: 1,
    intercontinental: 1,
    mundial_clubes: 1,
  },
  milan: {
    serie_a: 18,
    copa_italia: 5,
    supercopa_italia: 7,
    champions: 7,
    recopa_europa: 2,
    supercopa_uefa: 5,
    intercontinental: 3,
    mundial_clubes: 1,
  },
  napoli: {
    serie_a: 2,
    copa_italia: 5,
    supercopa_italia: 2,
    europa_league: 1,
  },
  psg: {
    ligue_1: 7,
    copa_fracia: 12,
    trofeo_campeones_fracia: 8,
    recopa_europa: 1,
    intertoto: 1,
  },
  realmadrid: {
    laliga: 33,
    copa_rey: 19,
    supercopa_espana: 10,
    champions: 13,
    europa_league: 2,
    supercopa_uefa: 4,
    intercontinental: 3,
    mundial_clubes: 4,
  },
  roma: {
    serie_a: 3,
    copa_italia: 9,
    supercopa_italia: 2,
  },
  udeconcepcion: {
    copa_chile: 2,
  },
};

export const NATIONAL_TEAM_TITLE_TOTALS_2018: Record<string, Record<string, number>> = {
  chile: {
    copa_america: 2,
  },
};

export function nationalTeamDisplayName(nationality: string): string {
  return isChileanName(nationality) ? "Chile" : nationality.trim();
}

function isChileanName(value: string): boolean {
  const normalized = normalizeHistoricalName(value);
  return normalized === "chile" || normalized === "chileno" || normalized === "chilena";
}
