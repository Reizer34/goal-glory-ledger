import {
  CLUB_TITLE_TOTALS_2018,
  NATIONAL_TEAM_TITLE_TOTALS_2018,
  nationalTeamDisplayName,
  normalizeHistoricalName,
} from "./career-history-data";
import { TROPHIES } from "./careers";
import type { WorldEvent } from "./career-simulation";

export interface TeamHonour {
  trophyKey: string;
  label: string;
  historicalCount: number;
  careerYears: number[];
  total: number;
}

export interface TeamHonours {
  id: string;
  name: string;
  kind: "club" | "country";
  totalTitles: number;
  honours: TeamHonour[];
  hasHistoricalBaseline: boolean;
}

interface TeamEvent {
  year: number;
  event: WorldEvent;
}

const CLUB_ALIASES: Record<string, string> = {
  bayernmunchen: "bayernmunich",
  parissaintgermain: "psg",
  psg: "psg",
};

function clubBaseline(name: string): Record<string, number> | undefined {
  const normalized = normalizeHistoricalName(name);
  return CLUB_TITLE_TOTALS_2018[CLUB_ALIASES[normalized] ?? normalized];
}

function countryBaseline(name: string): Record<string, number> | undefined {
  return NATIONAL_TEAM_TITLE_TOTALS_2018[normalizeHistoricalName(nationalTeamDisplayName(name))];
}

function addEventWinner(
  target: Map<string, { name: string; events: TeamEvent[] }>,
  winner: string,
  year: number,
  event: WorldEvent,
) {
  const id = normalizeHistoricalName(winner);
  if (!id) return;
  const current = target.get(id) ?? { name: winner, events: [] };
  current.events.push({ year, event });
  target.set(id, current);
}

/** Combines finite 2018 baselines with every generated title through the played year. */
export function buildTeamHonours(
  newsEvents: Map<number, WorldEvent[]>,
  preferredClubs: string[] = [],
  preferredCountries: string[] = [],
): {
  clubs: TeamHonours[];
  countries: TeamHonours[];
} {
  const clubEvents = new Map<string, { name: string; events: TeamEvent[] }>();
  const countryEvents = new Map<string, { name: string; events: TeamEvent[] }>();
  for (const club of preferredClubs) {
    const name = club.trim();
    if (name) clubEvents.set(normalizeHistoricalName(name), { name, events: [] });
  }
  for (const country of preferredCountries) {
    const name = nationalTeamDisplayName(country.trim());
    if (name) countryEvents.set(normalizeHistoricalName(name), { name, events: [] });
  }

  for (const [year, events] of newsEvents) {
    for (const event of events) {
      const trophy = TROPHIES.find((item) => item.key === event.trophyKey);
      const winner = event.winner?.trim();
      if (!trophy || !winner || event.kind !== "competition") continue;
      if (["Campeón pendiente de verificación", "Otro club", "Otra selección"].includes(winner)) continue;
      if (trophy.group === "club") addEventWinner(clubEvents, winner, year, event);
      if (trophy.group === "seleccion") addEventWinner(countryEvents, nationalTeamDisplayName(winner), year, event);
    }
  }

  const build = (
    source: Map<string, { name: string; events: TeamEvent[] }>,
    kind: "club" | "country",
  ): TeamHonours[] => [...source].map(([id, { name, events }]) => {
    const baseline = kind === "club" ? clubBaseline(name) : countryBaseline(name);
    const honours = TROPHIES.filter((trophy) => trophy.group === (kind === "club" ? "club" : "seleccion")).flatMap((trophy) => {
      const historicalCount = baseline?.[trophy.key] ?? 0;
      const careerYears = [...new Set(events.filter(({ event }) => event.trophyKey === trophy.key).map(({ year }) => year))].sort((a, b) => a - b);
      const total = historicalCount + careerYears.length;
      return total > 0 ? [{ trophyKey: trophy.key, label: trophy.label, historicalCount, careerYears, total }] : [];
    });
    return {
      id,
      name,
      kind,
      honours,
      totalTitles: honours.reduce((sum, honour) => sum + honour.total, 0),
      hasHistoricalBaseline: baseline !== undefined,
    };
  }).filter((team) => team.honours.length > 0 || team.hasHistoricalBaseline)
    .sort((a, b) => b.totalTitles - a.totalTitles || a.name.localeCompare(b.name));

  return { clubs: build(clubEvents, "club"), countries: build(countryEvents, "country") };
}
