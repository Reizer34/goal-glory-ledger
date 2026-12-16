import { TROPHIES, buildSeasonRows, type CareerSeason, type SeasonRow } from "./careers";
import { advanceCareerRecords, initialCareerRecords, type CareerRecord } from "./career-records";
import {
  CLUB_TITLE_TOTALS_2018,
  NATIONAL_TEAM_TITLE_TOTALS_2018,
  nationalTeamDisplayName,
  normalizeHistoricalName,
} from "./career-history-data";
import {
  buildCareerSimulation,
  type RivalEvent,
  type RivalSummary,
  type WorldEvent,
} from "./career-simulation";

export type { RivalEvent, RivalSummary, WorldEvent } from "./career-simulation";

export const REAL_HISTORY_END_YEAR = 2018;
export const ALTERNATE_TIMELINE_START_YEAR = 2019;

export interface CareerHistoryEvent {
  id: string;
  career_id: string;
  year: number;
  title: string;
  club: string | null;
  description: string | null;
  created_at: string;
}

export interface CareerMilestone {
  trophyKey: string;
  text: string;
  nationalFirst: boolean;
}

export interface NumberedTitle {
  trophyKey: string;
  label: string;
  team: string;
  numbers: number[];
}

export interface CareerTimelineSeason extends SeasonRow {
  milestones: CareerMilestone[];
  numberedTitles: NumberedTitle[];
  recordMilestones: string[];
  rivalEvents: RivalEvent[];
  newsEvents: WorldEvent[];
}

export interface CareerHistoryBuild {
  timeline: CareerTimelineSeason[];
  rivals: RivalSummary[];
  records: CareerRecord[];
}

/** Reads the starting year from labels such as 2019 or 2019/20. */
export function seasonStartYear(label: string | null): number | null {
  const match = label?.trim().match(/^(\d{4})(?:\s*[/-]\s*(?:\d{2}|\d{4}))?$/);
  if (!match?.[1]) return null;
  const year = Number(match[1]);
  return year >= 1800 && year <= 2200 ? year : null;
}

export function isChileanNationality(nationality: string | null): boolean {
  if (!nationality) return false;
  const normalized = normalizeHistoricalName(nationality);
  return normalized === "chile" || normalized === "chileno" || normalized === "chilena";
}

/**
 * Chile had not won these awards or tournaments by the end of 2018. Other
 * trophies still get a career-first milestone, never an invented national first.
 * Leonel Sánchez shared the 1962 World Cup Golden Boot, so that award is absent.
 */
const CHILEAN_FIRSTS: Record<string, string> = {
  balon_oro: "Primer chileno en ganar el Balón de Oro",
  super_balon_oro: "Primer chileno en ganar el Super Balón de Oro",
  mundial: "Primer chileno en ganar el Mundial",
  the_best: "Primer chileno en ganar The Best FIFA",
  balon_oro_mundial: "Primer chileno en ganar el Balón de Oro del Mundial",
  bota_oro: "Primer chileno en ganar la Bota de Oro",
  botin_oro_europeo: "Primer chileno en ganar el Botín de Oro europeo",
  puskas: "Primer chileno en ganar el Premio Puskás",
  golden_boy: "Primer chileno en ganar el Golden Boy",
};

function numberedTitlesForRow(
  row: SeasonRow,
  nationality: string | null,
  clubTotals: Map<string, Record<string, number>>,
  nationalTotals: Record<string, number> | null,
): NumberedTitle[] {
  const numbered: NumberedTitle[] = [];
  const clubName = row.club?.trim();
  const clubKey = clubName ? normalizeHistoricalName(clubName) : null;
  const knownClub = clubKey ? CLUB_TITLE_TOTALS_2018[clubKey] : undefined;

  for (const trophy of TROPHIES) {
    const count = row.trophyCounts[trophy.key] ?? 0;
    if (count <= 0) continue;

    if (trophy.group === "club" && clubName && clubKey && knownClub) {
      const totals = clubTotals.get(clubKey) ?? { ...knownClub };
      clubTotals.set(clubKey, totals);
      const start = totals[trophy.key] ?? 0;
      const numbers = Array.from({ length: count }, (_, index) => start + index + 1);
      totals[trophy.key] = start + count;
      numbered.push({ trophyKey: trophy.key, label: trophy.label, team: clubName, numbers });
    }

    if (trophy.group === "seleccion" && nationality && nationalTotals) {
      const start = nationalTotals[trophy.key] ?? 0;
      const numbers = Array.from({ length: count }, (_, index) => start + index + 1);
      nationalTotals[trophy.key] = start + count;
      numbered.push({
        trophyKey: trophy.key,
        label: trophy.label,
        team: nationalTeamDisplayName(nationality),
        numbers,
      });
    }
  }

  return numbered;
}

function awardRecords(
  playerName: string,
  previous: number,
  current: number,
  rival: string,
  record: number,
  awardPlural: string,
): string[] {
  const records: string[] = [];
  if (previous < record && current >= record) {
    records.push(`${playerName} igualó el récord histórico de ${rival} con ${record} ${awardPlural}.`);
  }
  return records;
}

/** Builds title numbering, simulated news, player records and rival events. */
export function buildCareerHistory(
  seasons: CareerSeason[],
  nationality: string | null,
  playerName = "Tu jugador",
): CareerHistoryBuild {
  const rows = buildSeasonRows(seasons);
  const simulation = buildCareerSimulation(
    rows.map((row) => ({ row, year: seasonStartYear(row.label) })),
    nationality,
    playerName,
  );
  const seen = new Set<string>();
  const chilean = isChileanNationality(nationality);
  const nationalKey = nationality ? normalizeHistoricalName(nationality) : null;
  const nationalBaseline = nationalKey
    ? NATIONAL_TEAM_TITLE_TOTALS_2018[nationalKey === "chileno" || nationalKey === "chilena" ? "chile" : nationalKey]
    : undefined;
  const nationalTotals = nationalBaseline ? { ...nationalBaseline } : null;
  const clubTotals = new Map<string, Record<string, number>>();
  const timeline: CareerTimelineSeason[] = [];
  let playerBallons = 0;
  let playerGoldenShoes = 0;
  const records = initialCareerRecords();
  const playedRows: SeasonRow[] = [];

  for (const row of rows) {
    const milestones: CareerMilestone[] = [];
    for (const trophy of TROPHIES) {
      if ((row.trophyCounts[trophy.key] ?? 0) <= 0 || seen.has(trophy.key)) continue;
      seen.add(trophy.key);
      const nationalText = chilean ? CHILEAN_FIRSTS[trophy.key] : undefined;
      milestones.push({
        trophyKey: trophy.key,
        text: nationalText ?? `Primera vez ganando ${trophy.label} en esta carrera`,
        nationalFirst: nationalText !== undefined,
      });
    }

    const year = seasonStartYear(row.label);
    if (year !== null && year < ALTERNATE_TIMELINE_START_YEAR) continue;

    const numberedTitles = numberedTitlesForRow(row, nationality, clubTotals, nationalTotals);
    const wonBallons = row.trophyCounts["balon_oro"] ?? 0;
    const wonGoldenShoes = row.trophyCounts["botin_oro_europeo"] ?? 0;
    const recordMilestones = [
      ...awardRecords(playerName, playerBallons, playerBallons + wonBallons, "Lionel Messi", 8, "Balones de Oro"),
      ...awardRecords(playerName, playerGoldenShoes, playerGoldenShoes + wonGoldenShoes, "Lionel Messi", 6, "Botines de Oro europeos"),
    ];
    playerBallons += wonBallons;
    playerGoldenShoes += wonGoldenShoes;
    playedRows.push(row);
    if (year !== null) {
      const currentSimulation = buildCareerSimulation(playedRows.map((item) => ({ row: item, year: seasonStartYear(item.label) })), nationality, playerName);
      recordMilestones.push(...advanceCareerRecords(records, playedRows, currentSimulation.rivals, year, playerName));
    }

    timeline.push({
      ...row,
      milestones,
      numberedTitles,
      recordMilestones,
      rivalEvents: year === null ? [] : simulation.rivalEvents.get(year) ?? [],
      newsEvents: year === null ? [] : simulation.newsEvents.get(year) ?? [],
    });
  }

  return { timeline, rivals: simulation.rivals, records };
}

/** Backwards-compatible timeline-only helper used by smaller consumers. */
export function buildCareerTimeline(
  seasons: CareerSeason[],
  nationality: string | null,
  playerName?: string,
): CareerTimelineSeason[] {
  return buildCareerHistory(seasons, nationality, playerName).timeline;
}
