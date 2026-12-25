// Rankings and club stints. Pure helpers: they only read what the history already computed.
import { buildTeamHonours, type TeamHonours } from "./career-team-honours";
import { BASELINE_CLUB_NAMES, canonicalClubKey } from "./career-history-data";
import { TROPHIES, type SeasonRow } from "./careers";
import type { WorldEvent } from "./career-simulation";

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
  /** Last year it was won from 2019: among equal marks the latest winner goes first. */
  recent?: number;
}

export interface RankedEntry extends RankEntry {
  position: number;
}

/** Top 10, followed by your entry and the family when they fall outside it. Ties share position. */
export function topTen(entries: RankEntry[]): RankedEntry[] {
  const sorted = [...entries]
    .filter((e) => e.value > 0 || e.mine || e.family)
    .sort((a, b) => b.value - a.value || Number(b.mine) - Number(a.mine) || (b.recent ?? 0) - (a.recent ?? 0) || a.name.localeCompare(b.name));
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
