// Real title totals at 31 December 2018. The alternate timeline adds to these
// totals from 2019; it never rewrites the historical baseline.

export function normalizeHistoricalName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

const CLUB_ALIASES: Record<string, string> = {
  bayernmunchen: "bayernmunich",
  parissaintgermain: "psg",
  tottenhamhotspur: "tottenham",
  newcastleunited: "newcastle",
  intermilan: "inter",
};

/** One key per club, so "PSG" and "Paris Saint-Germain" are never counted as two teams. */
export function canonicalClubKey(name: string): string {
  const normalized = normalizeHistoricalName(name);
  return CLUB_ALIASES[normalized] ?? normalized;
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
  barcelona: {
    laliga: 25, copa_rey: 30, supercopa_espana: 13, champions: 5,
    recopa_europa: 4, supercopa_uefa: 5, mundial_clubes: 3,
  },
  atleticodemadrid: {
    laliga: 10, copa_rey: 10, supercopa_espana: 2, europa_league: 3,
    recopa_europa: 1, supercopa_uefa: 3, intercontinental: 1,
  },
  borussiadortmund: {
    bundesliga: 8, dfb_pokal: 4, supercopa_alemania: 5, champions: 1, intercontinental: 1,
  },
  inter: {
    serie_a: 18, copa_italia: 7, supercopa_italia: 5, champions: 3,
    europa_league: 3, intercontinental: 2, mundial_clubes: 1,
  },
  tottenham: {
    premier: 2, fa_cup: 8, community_shield: 7, efl_cup: 4,
    europa_league: 2, recopa_europa: 1,
  },
  newcastle: { premier: 4, fa_cup: 6, community_shield: 1, intertoto: 1 },
  crystalpalace: {},
  leicestercity: { premier: 1, community_shield: 1, efl_cup: 3 },
  bayerleverkusen: { dfb_pokal: 1, europa_league: 1 },
  eintrachtfrankfurt: { bundesliga: 1, dfb_pokal: 5, europa_league: 1 },
  rbleipzig: {},
  sevilla: { laliga: 1, copa_rey: 5, supercopa_espana: 1, europa_league: 5, supercopa_uefa: 1 },
  villarreal: { intertoto: 2 },
  lazio: { serie_a: 2, copa_italia: 5, supercopa_italia: 4, recopa_europa: 1, supercopa_uefa: 1 },
  atalanta: { copa_italia: 1 },
  bologna: { serie_a: 7, copa_italia: 2, intertoto: 1 },
  lille: { ligue_1: 3, copa_fracia: 5, intertoto: 1 },
  rennes: { copa_fracia: 2, trofeo_campeones_fracia: 1 },
  nantes: { ligue_1: 8, copa_fracia: 3, trofeo_campeones_fracia: 3 },
  toulouse: { copa_fracia: 1 },
  olympiquedemarsella: { ligue_1: 9, copa_fracia: 10, trofeo_campeones_fracia: 3, champions: 1 },
  monaco: { ligue_1: 8, copa_fracia: 5, trofeo_campeones_fracia: 4 },
  flamengo: { brasileirao: 6, copa_brasil: 3, libertadores: 1, intercontinental: 1 },
  palmeiras: { brasileirao: 10, copa_brasil: 3, libertadores: 1 },
  riverplate: {
    liga_argentina: 36, copa_argentina: 3, supercopa_argentina: 1,
    libertadores: 4, sudamericana: 1, recopa_sudamericana: 2,
    supercopa_libertadores: 1, intercontinental: 1,
  },
  bocajuniors: {
    liga_argentina: 33, copa_argentina: 3, libertadores: 6, sudamericana: 2,
    recopa_sudamericana: 4, supercopa_libertadores: 1, intercontinental: 3,
  },
  nacional: { libertadores: 3, intercontinental: 3 },
  racing: { liga_argentina: 17, libertadores: 1, supercopa_libertadores: 1, intercontinental: 1 },
  udeconcepcion: {
    copa_chile: 2,
  },
};

export const NATIONAL_TEAM_TITLE_TOTALS_2018: Record<string, Record<string, number>> = {
  argentina: { mundial: 2, copa_america: 14, copa_confederaciones: 1, finalissima: 1, oro_olimpico: 2 },
  brasil: { mundial: 5, copa_america: 8, copa_confederaciones: 4, oro_olimpico: 1 },
  uruguay: { mundial: 2, copa_america: 15, oro_olimpico: 2 },
  colombia: { copa_america: 1 },
  chile: { copa_america: 2 },
  espana: { mundial: 1, eurocopa: 3, oro_olimpico: 1 },
  francia: { mundial: 2, eurocopa: 2, copa_confederaciones: 2, oro_olimpico: 1 },
  alemania: { mundial: 4, eurocopa: 3, copa_confederaciones: 1 },
  inglaterra: { mundial: 1 },
  italia: { mundial: 4, eurocopa: 1, oro_olimpico: 1 },
  portugal: { eurocopa: 1 },
  paraguay: { copa_america: 2 },
  peru: { copa_america: 2 },
  bolivia: { copa_america: 1 },
  paisesbajos: { eurocopa: 1 },
  dinamarca: { eurocopa: 1 },
  grecia: { eurocopa: 1 },
};

export function nationalTeamDisplayName(nationality: string): string {
  return isChileanName(nationality) ? "Chile" : nationality.trim();
}

function isChileanName(value: string): boolean {
  const normalized = normalizeHistoricalName(value);
  return normalized === "chile" || normalized === "chileno" || normalized === "chilena";
}
