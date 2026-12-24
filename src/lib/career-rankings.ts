// Rankings and club stints. Pure helpers: they only read what the history already computed.
import { buildTeamHonours, type TeamHonours } from "./career-team-honours";
import { CLUB_TITLE_TOTALS_2018, canonicalClubKey } from "./career-history-data";
import { TROPHIES, type SeasonRow } from "./careers";
import type { WorldEvent } from "./career-simulation";

/** Display names for the clubs that have a 2018 baseline. */
const BASELINE_CLUB_NAMES: Record<string, string> = {
  arsenal: "Arsenal", bayernmunich: "Bayern Múnich", chelsea: "Chelsea", colocolo: "Colo Colo",
  juventus: "Juventus", liverpool: "Liverpool", manchestercity: "Manchester City",
  manchesterunited: "Manchester United", milan: "Milan", napoli: "Napoli", psg: "Paris Saint-Germain",
  realmadrid: "Real Madrid", roma: "Roma", barcelona: "Barcelona", atleticodemadrid: "Atlético de Madrid",
  borussiadortmund: "Borussia Dortmund", inter: "Inter", tottenham: "Tottenham", newcastle: "Newcastle",
  crystalpalace: "Crystal Palace", leicestercity: "Leicester City", bayerleverkusen: "Bayer Leverkusen",
  eintrachtfrankfurt: "Eintracht Frankfurt", rbleipzig: "RB Leipzig", sevilla: "Sevilla",
  villarreal: "Villarreal", lazio: "Lazio", atalanta: "Atalanta", bologna: "Bologna", lille: "Lille",
  rennes: "Rennes", nantes: "Nantes", toulouse: "Toulouse", olympiquedemarsella: "Olympique de Marsella",
  monaco: "Mónaco", flamengo: "Flamengo", palmeiras: "Palmeiras", riverplate: "River Plate",
  bocajuniors: "Boca Juniors", nacional: "Nacional", racing: "Racing", udeconcepcion: "U. de Concepción",
};

/**
 * Champions League and Libertadores winners up to 2018 that have no full baseline.
 * Used only so both all-time tables are correct.
 */
const EXTRA_CONTINENTAL: Record<string, Record<string, number>> = {
  champions: {
    Ajax: 4, Benfica: 2, "Nottingham Forest": 2, Porto: 2, Celtic: 1, Hamburgo: 1,
    "Steaua Bucarest": 1, Feyenoord: 1, "Aston Villa": 1, "PSV Eindhoven": 1, "Estrella Roja": 1,
  },
  libertadores: {
    Independiente: 7, "Peñarol": 5, Estudiantes: 4, Olimpia: 3, "São Paulo": 3, Santos: 3, "Grêmio": 3,
    Cruzeiro: 2, Internacional: 2, "Atlético Nacional": 2, "Argentinos Juniors": 1, "Vélez": 1,
    Vasco: 1, "Once Caldas": 1, "LDU Quito": 1, Corinthians: 1, "Atlético Mineiro": 1, "San Lorenzo": 1,
  },
};

export function allTeamHonours(
  newsEvents: Map<number, WorldEvent[]>, playerClubs: string[], countries: string[],
) {
  return buildTeamHonours(newsEvents, [...Object.values(BASELINE_CLUB_NAMES), ...playerClubs], countries);
}

export interface RankEntry {
  name: string;
  value: number;
  /** Your player, your club or your country. */
  mine?: boolean;
  /** Messi's and Cristiano's sons. */
  family?: boolean;
  tag?: string;
}

export interface RankedEntry extends RankEntry {
  position: number;
}

/** Top 10, followed by your entry and the family when they fall outside it. Ties share position. */
export function topTen(entries: RankEntry[]): RankedEntry[] {
  const sorted = [...entries]
    .filter((e) => e.value > 0 || e.mine || e.family)
    .sort((a, b) => b.value - a.value || Number(b.mine) - Number(a.mine) || a.name.localeCompare(b.name));
  return sorted
    .map((e) => ({ ...e, position: 1 + sorted.filter((other) => other.value > e.value).length }))
    .filter((e, index) => index < 10 || e.mine || e.family);
}

/** All-time club table for one trophy. */
export function clubRanking(
  clubs: TeamHonours[], trophyKey: string, myClub: string | null,
): RankedEntry[] {
  const myKey = myClub ? canonicalClubKey(myClub) : null;
  const table = new Map<string, RankEntry>();
  for (const team of clubs) {
    const value = trophyKey === "total"
      ? team.totalTitles
      : team.honours.find((h) => h.trophyKey === trophyKey)?.total ?? 0;
    table.set(team.id, { name: team.name, value, mine: team.id === myKey });
  }
  for (const [name, base] of Object.entries(EXTRA_CONTINENTAL[trophyKey] ?? {})) {
    const key = canonicalClubKey(name);
    const current = table.get(key);
    // Clubs with a full baseline already include this number.
    if (CLUB_TITLE_TOTALS_2018[key]?.[trophyKey]) continue;
    table.set(key, { name: current?.name ?? name, value: (current?.value ?? 0) + base, mine: key === myKey });
  }
  if (myKey && myClub && !table.has(myKey)) table.set(myKey, { name: myClub, value: 0, mine: true });
  return topTen([...table.values()]);
}

export const CLUB_RANKING_OPTIONS = [
  { key: "champions", label: "Champions League" },
  { key: "libertadores", label: "Copa Libertadores" },
  ...TROPHIES.filter((t) => t.group === "club" && !["champions", "libertadores"].includes(t.key))
    .map((t) => ({ key: t.key, label: t.label })),
  { key: "total", label: "Total de títulos de club" },
];

export interface ClubSpell {
  from: string;
  to: string;
  matches: number;
  goals: number;
  assists: number;
  titles: Record<string, number>;
}

export interface ClubCareer {
  key: string;
  name: string;
  spells: ClubSpell[];
  total: Omit<ClubSpell, "from" | "to">;
}

/** Your player's time at each club: one entry per stint, so a return is listed apart. */
export function clubCareers(rows: SeasonRow[]): ClubCareer[] {
  const clubs = new Map<string, ClubCareer>();
  let previous: string | null = null;
  for (const row of [...rows].sort((a, b) => a.season_number - b.season_number)) {
    const name = row.club?.trim();
    if (!name) { previous = null; continue; }
    const key = canonicalClubKey(name);
    const club = clubs.get(key) ?? { key, name, spells: [], total: { matches: 0, goals: 0, assists: 0, titles: {} } };
    clubs.set(key, club);
    const year = row.label?.trim() || `T${row.season_number}`;
    let spell = previous === key ? club.spells.at(-1) : undefined;
    if (!spell) {
      spell = { from: year, to: year, matches: 0, goals: 0, assists: 0, titles: {} };
      club.spells.push(spell);
    }
    spell.to = year;
    for (const target of [spell, club.total]) {
      target.matches += row.matches;
      target.goals += row.goals;
      target.assists += row.assists;
      for (const trophy of TROPHIES.filter((t) => t.group === "club")) {
        const count = row.trophyCounts[trophy.key] ?? 0;
        if (count > 0) target.titles[trophy.key] = (target.titles[trophy.key] ?? 0) + count;
      }
    }
    previous = key;
  }
  return [...clubs.values()];
}
