// Career-specific legends: goal projections, late retirements, club paths and farewell news.
// `seed` is the career id, so every career gets its own numbers and keeps them forever.
import { seeded, talentOf, tournamentGoalsFor } from "./career-players";

/** Fixed on purpose: moving it would rewrite the yearly goals already shown in saved careers. */
const LAST_SIMULATED_YEAR = 2053;

export interface LegendPlan {
  /** Career goal target per player. */
  targets: Record<string, number>;
  /** Fixed club goals by year. */
  goals: Record<string, Record<number, number>>;
  /** Peak level used for awards. */
  levels: Record<string, number>;
  lastYears: Record<string, number>;
  /** Messi's son who passes 1,000 goals in this career. */
  heir: string;
}

const SONS = [
  { id: "cr7junior", birth: 2010, debut: 2027, last: 2053 },
  { id: "messijunior", birth: 2012, debut: 2029, last: 2053 },
  { id: "mateomessi", birth: 2015, debut: 2032, last: 2055 },
  { id: "ciromessi", birth: 2018, debut: 2035, last: 2058 },
];
const MESSI_SONS = ["messijunior", "mateomessi", "ciromessi"];

/** Longer, flatter curve for the four heirs. */
function heirCurve(age: number): number {
  const early: Record<number, number> = { 16: 0.35, 17: 0.45, 18: 0.6, 19: 0.72, 20: 0.82, 21: 0.9, 22: 0.95 };
  const late: Record<number, number> = {
    32: 0.95, 33: 0.9, 34: 0.85, 35: 0.78, 36: 0.72, 37: 0.65, 38: 0.58, 39: 0.52, 40: 0.45, 41: 0.4, 42: 0.35,
  };
  if (age >= 23 && age <= 31) return 1;
  return early[age] ?? late[age] ?? (age > 42 ? 0.3 : 0);
}

/** Splits `total` over the years in proportion to their weight; the sum is exact. */
function split(total: number, years: number[], weight: (year: number) => number): Record<number, number> {
  const weights = years.map(weight);
  const sum = weights.reduce((a, b) => a + b, 0);
  const raw = weights.map((w) => (total * w) / sum);
  const out = raw.map(Math.floor);
  const order = raw.map((value, i) => [value - out[i]!, i] as const).sort((a, b) => b[0] - a[0]);
  for (let i = 0, left = total - out.reduce((a, b) => a + b, 0); i < left; i += 1) out[order[i]![1]]! += 1;
  return Object.fromEntries(years.map((year, i) => [year, out[i]!]));
}

export function buildLegendPlan(seed: string): LegendPlan {
  const pick = (key: string, min: number, max: number) => min + Math.floor(seeded(`${seed}|${key}`) * (max - min + 1));
  const messi = pick("messi-total", 1010, 1028);
  const heir = MESSI_SONS[pick("messi-heir", 0, 2)]!;
  const [second, third] = MESSI_SONS.filter((id) => id !== heir)
    .sort((a, b) => seeded(`${seed}|${a}-rank`) - seeded(`${seed}|${b}-rank`));
  const targets: Record<string, number> = {
    cristiano: pick("cristiano-total", 1040, 1060),
    messi,
    cr7junior: pick("junior-total", 1085, 1125),
    [heir]: messi + pick("heir-margin", 6, 35),
    [second!]: pick("second-total", 430, 540),
    [third!]: pick("third-total", 270, 370),
  };
  const goals: LegendPlan["goals"] = {};

  // Real totals at the end of 2026: Cristiano 992, Messi 937.
  for (const [id, current] of [["cristiano", 992], ["messi", 937]] as const) {
    const left = targets[id]! - current;
    const first = Math.round(left * (0.5 + seeded(`${seed}|${id}-split`) * 0.08));
    goals[id] = { 2027: first, 2028: left - first };
  }

  for (const son of SONS) {
    const years = Array.from(
      { length: Math.min(son.last, LAST_SIMULATED_YEAR) - son.debut + 1 },
      (_, i) => son.debut + i,
    );
    // Summer tournaments also count towards the career total.
    const tournaments = years.reduce((sum, year) => sum
      + (year % 4 === 2 ? tournamentGoalsFor(son.id, son.birth, year, 7, false) : 0)
      + (year % 4 === 0 ? tournamentGoalsFor(son.id, son.birth, year, 6, false) : 0), 0);
    goals[son.id] = split(targets[son.id]! - tournaments, years,
      (year) => heirCurve(year - son.birth) * (0.9 + seeded(`${seed}|${son.id}-${year}`) * 0.2));
  }

  return {
    targets,
    goals,
    heir,
    levels: { cr7junior: 93, [heir]: 92, [second!]: 80, [third!]: 77 },
    lastYears: Object.fromEntries(SONS.map((son) => [son.id, son.last])),
  };
}

export function levelBoost(plan: LegendPlan, id: string): number {
  const level = plan.levels[id];
  return level === undefined ? 1 : level / talentOf(id).level;
}

/** Players who reach 41 may stretch to one last World Cup, never past 44. */
export function finalWorldCup(seed: string, id: string, birthYear: number, lastYear: number): number | null {
  // Cristiano and Messi left their national teams; Benzema and Modrić keep their own dates.
  if (["cristiano", "messi", "benzema", "modric"].includes(id) || SONS.some((son) => son.id === id)) return null;
  if (lastYear - birthYear < 41 || seeded(`${seed}|${id}-ultimo-mundial`) > 0.65) return null;
  let cup = 2030;
  while (cup <= lastYear) cup += 4;
  return cup - birthYear <= 44 && cup <= LAST_SIMULATED_YEAR ? cup : null;
}

/** Clubs before 2019 (senior moves; short loans are left out). */
export const VETERAN_STINTS: Record<string, [number, string][]> = {
  messi: [[2004, "Barcelona"]],
  cristiano: [[2002, "Sporting CP"], [2003, "Manchester United"], [2009, "Real Madrid"], [2018, "Juventus"]],
  neymar: [[2009, "Santos"], [2013, "Barcelona"], [2017, "Paris Saint-Germain"]],
  modric: [[2003, "Dinamo Zagreb"], [2008, "Tottenham"], [2012, "Real Madrid"]],
  benzema: [[2004, "Olympique de Lyon"], [2009, "Real Madrid"]],
  lewandowski: [[2006, "Znicz Pruszków"], [2008, "Lech Poznań"], [2010, "Borussia Dortmund"], [2014, "Bayern Múnich"]],
  kane: [[2009, "Tottenham"]],
  mbappe: [[2015, "Mónaco"], [2017, "Paris Saint-Germain"]],
  haaland: [[2016, "Bryne"], [2017, "Molde"]],
  rodri: [[2015, "Villarreal"], [2018, "Atlético de Madrid"]],
  vinicius: [[2017, "Flamengo"], [2018, "Real Madrid"]],
  saka: [[2018, "Arsenal"]],
};

/** Real goals of finished spells, keyed by player, club and arrival year. */
export const REAL_SPELL_GOALS: Record<string, number> = {
  "cristiano:sportingcp:2002": 5, "cristiano:manchesterunited:2003": 118, "cristiano:realmadrid:2009": 450,
  "cristiano:juventus:2018": 101, "cristiano:manchesterunited:2021": 27,
  "messi:barcelona:2004": 672, "messi:psg:2021": 32,
  "neymar:santos:2009": 136, "neymar:barcelona:2013": 105, "neymar:psg:2017": 118,
  "benzema:olympiquedelyon:2004": 66, "benzema:realmadrid:2009": 354,
  "mbappe:monaco:2015": 27, "mbappe:psg:2017": 256,
  "haaland:molde:2017": 20, "haaland:redbullsalzburgo:2019": 29, "haaland:borussiadortmund:2020": 86,
  "lewandowski:lechpoznan:2008": 41, "lewandowski:borussiadortmund:2010": 103,
  "lewandowski:bayernmunich:2014": 344, "lewandowski:barcelona:2022": 120,
  "kane:tottenham:2009": 280,
};
