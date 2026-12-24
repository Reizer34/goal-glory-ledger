// A player's clubs stint by stint: exact years, returns marked, numbers kept apart.
import { canonicalClubKey } from "./career-history-data";
import { REAL_SPELL_GOALS } from "./career-legends";
import type { PlayerSeason } from "./career-players";
import { TROPHIES } from "./careers";
import { VETERAN_HONOURS } from "./career-veteran-honours";

export interface PathSpell {
  club: string;
  from: number;
  /** Year he left or retired; null while he is still there. */
  to: number | null;
  comeback: boolean;
  goals: number | null;
  realGoals: boolean;
  honours: { label: string; years: number[] }[];
}

/** Domestic titles that are not in the trophy catalogue. */
const EXTRA_CLUB_TITLES = [
  "Leagues Cup", "Supporters' Shield", "Campeonato de Clubes Árabes", "Liga de Polonia", "Copa de Polonia",
  "Supercopa de Polonia", "Campeonato Paulista", "Copa de la Liga de Francia", "Liga de Croacia",
  "Copa de Croacia", "Supercopa de Croacia", "Supercopa de Portugal",
];

export function buildPath(input: {
  id: string;
  debutYear: number;
  lastYear: number;
  horizonYear: number;
  clubAt: (year: number) => string | null;
  seasons: PlayerSeason[];
  honours: { label: string; years: number[] }[];
  championsYears: number[];
  baseChampions: number[];
}): PathSpell[] {
  const { id, lastYear, horizonYear } = input;
  const spells: PathSpell[] = [];
  for (let year = input.debutYear; year <= Math.min(horizonYear, lastYear); year += 1) {
    const club = input.clubAt(year);
    const last = spells.at(-1);
    if (!club || (last && canonicalClubKey(last.club) === canonicalClubKey(club))) continue;
    if (last) last.to = year;
    const comeback = spells.some((spell) => canonicalClubKey(spell.club) === canonicalClubKey(club));
    spells.push({ club, from: year, to: null, comeback, goals: null, realGoals: false, honours: [] });
  }
  const final = spells.at(-1);
  if (final && lastYear <= horizonYear) final.to = lastYear;

  const clubLabels = new Set([...TROPHIES.filter((t) => t.group === "club").map((t) => t.label), ...EXTRA_CLUB_TITLES]);
  const championsLabel = TROPHIES.find((t) => t.key === "champions")!.label;
  const honours = [
    ...input.honours.filter((h) => clubLabels.has(h.label) && h.label !== championsLabel),
    { label: championsLabel, years: input.championsYears },
  ];
  // Real pre-2019 titles are dated by the end of the season; simulated ones by calendar year.
  const isReal = (label: string, year: number) => {
    const key = TROPHIES.find((t) => t.label === label)?.key ?? label;
    return (label === championsLabel && input.baseChampions.includes(year))
      || (year <= 2018 && (VETERAN_HONOURS[id]?.[key]?.includes(year) ?? false));
  };

  spells.forEach((spell, index) => {
    const isLast = index === spells.length - 1;
    const end = spell.to ?? horizonYear;
    const inSpell = (year: number, real: boolean) => real
      ? (index === 0 ? year >= spell.from : year > spell.from) && year <= end
      : year >= spell.from && (isLast ? year <= end : year < end);
    for (const honour of honours) {
      const years = honour.years.filter((year) => inSpell(year, isReal(honour.label, year)));
      if (years.length > 0) spell.honours.push({ label: honour.label, years });
    }
    const real = spell.to === null ? undefined : REAL_SPELL_GOALS[`${id}:${canonicalClubKey(spell.club)}:${spell.from}`];
    const simulated = input.seasons.filter((s) => inSpell(s.year, false));
    spell.realGoals = real !== undefined;
    spell.goals = real ?? (simulated.length > 0 ? simulated.reduce((sum, s) => sum + s.goals, 0) : null);
  });
  return spells;
}
