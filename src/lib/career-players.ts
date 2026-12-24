// Age curves, player level, simulated seasons and future generations.
// Everything is deterministic: the same player and year always give the same result.
import { PROJECTED_CLUB_GOALS, REAL_CLUB_GOALS } from "./career-real-history";

/** Stable pseudo-random number in [0, 1) from a text seed. */
export function seeded(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 2246822507);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

const CURVE: Record<number, number> = {
  16: 0.45, 17: 0.55, 18: 0.64, 19: 0.73, 20: 0.81, 21: 0.88, 22: 0.93, 23: 0.97,
  30: 0.96, 31: 0.92, 32: 0.86, 33: 0.79, 34: 0.71, 35: 0.62, 36: 0.52, 37: 0.42, 38: 0.33, 39: 0.25,
};

/** 0..1 share of the player's peak level at a given age. Prime is 24–29. */
export function ageFactor(age: number): number {
  if (age < 16) return 0;
  if (age >= 24 && age <= 29) return 1;
  return CURVE[age] ?? 0.18;
}

export interface Talent {
  /** Overall peak level, 0–100. */
  level: number;
  /** Club goals and assists in an average prime season. */
  goals: number;
  assists: number;
}

const t = (level: number, goals: number, assists: number): Talent => ({ level, goals, assists });

const TALENT: Record<string, Talent> = {
  messi: t(97, 45, 20), cristiano: t(95, 44, 10), neymar: t(90, 24, 16), modric: t(89, 5, 9),
  benzema: t(89, 30, 10), kane: t(93, 42, 11), lewandowski: t(92, 40, 7), mbappe: t(96, 44, 11),
  haaland: t(95, 46, 7), lamine: t(96, 27, 23), bellingham: t(92, 20, 12), pedri: t(90, 7, 12),
  rodri: t(91, 7, 8), vinicius: t(92, 24, 14), wirtz: t(89, 17, 17), endrick: t(87, 27, 6),
  estevao: t(89, 21, 14), arda: t(86, 13, 13), cubarsi: t(87, 2, 3), musiala: t(91, 20, 13),
  palmer: t(89, 23, 14), saka: t(90, 19, 15), cr7junior: t(88, 31, 10), messijunior: t(77, 11, 11),
  mateomessi: t(75, 13, 9), ciromessi: t(74, 12, 8), tashi: t(84, 25, 9), amani: t(86, 27, 10),
};

const DEFAULT_TALENT = t(75, 12, 7);

export function talentOf(id: string): Talent {
  return TALENT[id] ?? DEFAULT_TALENT;
}

export interface Regen {
  id: string;
  name: string;
  nationality: string;
  birthYear: number;
  debutYear: number;
  lastYear: number;
  club: string;
}

const NAMES: [string, string[], string[]][] = [
  ["Brasil", ["Caio", "Davi", "Luan", "Kauã"], ["Moreira", "Teles", "Sampaio", "Nogueira"]],
  ["España", ["Iker", "Unai", "Nil", "Hugo"], ["Beltrán", "Aranda", "Soler", "Ibarra"]],
  ["Francia", ["Noam", "Ilyes", "Théo", "Malo"], ["Diarra", "Lacroix", "Benali", "Faure"]],
  ["Argentina", ["Bautista", "Thiago", "Valentín", "Lautaro"], ["Quiroga", "Ledesma", "Ojeda", "Ferreyra"]],
  ["Inglaterra", ["Kai", "Archie", "Jayden", "Reece"], ["Holloway", "Ashby", "Okafor", "Whitlock"]],
  ["Alemania", ["Luca", "Jonas", "Emre", "Mats"], ["Brandner", "Yildiz", "Kessler", "Vogt"]],
  ["Chile", ["Martín", "Agustín", "Benjamín", "Joaquín"], ["Aravena", "Riquelme", "Cárcamo", "Sepúlveda"]],
  ["Portugal", ["Tomás", "Duarte", "Rafa", "Afonso"], ["Faria", "Lobo", "Meireles", "Barreto"]],
];

const REGEN_CLUBS = [
  "Real Madrid", "Barcelona", "Manchester City", "Arsenal", "Liverpool",
  "Bayern Múnich", "Paris Saint-Germain", "Inter", "Borussia Dortmund", "Chelsea",
];

const REGEN_FIRST_DEBUT = 2029;
const REGEN_LAST_DEBUT = 2050;

/** Two fictional prospects debut every year, so there is always a generation in its prime. */
export const REGENS: Regen[] = [];
for (let debutYear = REGEN_FIRST_DEBUT; debutYear <= REGEN_LAST_DEBUT; debutYear += 1) {
  for (let slot = 0; slot < 2; slot += 1) {
    const id = `regen-${debutYear}-${slot}`;
    const index = (debutYear - REGEN_FIRST_DEBUT) * 2 + slot;
    const [nationality, firsts, lasts] = NAMES[index % NAMES.length]!;
    const round = Math.floor(index / NAMES.length);
    const birthYear = debutYear - 17 - Math.floor(seeded(`${id}-age`) * 3);
    // One of every seven is a generational talent; the rest are very good, not historic.
    const star = seeded(`${id}-star`) > 0.86;
    const level = Math.round(star ? 92 + seeded(`${id}-l`) * 5 : 78 + seeded(`${id}-l`) * 12);
    const forward = seeded(`${id}-pos`) > 0.4;
    TALENT[id] = t(
      level,
      Math.round((forward ? 22 : 9) + (level - 78) * 1.1),
      Math.round((forward ? 7 : 11) + (level - 78) * 0.45),
    );
    REGENS.push({
      id,
      name: `${firsts[round % firsts.length]} ${lasts[(round + Math.floor(round / 4)) % lasts.length]}`,
      nationality,
      birthYear,
      debutYear,
      lastYear: birthYear + 33 + Math.floor(seeded(`${id}-end`) * 5),
      club: REGEN_CLUBS[Math.floor(seeded(`${id}-club`) * REGEN_CLUBS.length)]!,
    });
  }
}

export interface PlayerSeason {
  year: number;
  age: number;
  club: string;
  goals: number;
  assists: number;
}

/** Level of a player in a given year, with a moderate form swing. */
export function formRating(id: string, birthYear: number, year: number): number {
  return talentOf(id).level * ageFactor(year - birthYear) * (0.93 + seeded(`${id}-${year}-form`) * 0.12);
}

export function simulateSeason(id: string, birthYear: number, year: number, club: string): PlayerSeason {
  const talent = talentOf(id);
  const age = year - birthYear;
  // Production falls a bit faster than overall level.
  const factor = Math.pow(ageFactor(age), 1.4);
  return {
    year,
    age,
    club,
    goals: REAL_CLUB_GOALS[id]?.[year] ?? PROJECTED_CLUB_GOALS[id]?.[year]
      ?? Math.round(talent.goals * factor * (0.82 + seeded(`${id}-${year}-g`) * 0.32)),
    assists: Math.round(talent.assists * factor * (0.82 + seeded(`${id}-${year}-a`) * 0.32)),
  };
}

/** Goals a player scores in one summer tournament; bounded so no record is inflated. */
export function tournamentGoalsFor(id: string, birthYear: number, year: number, matches: number, champion: boolean): number {
  const talent = talentOf(id);
  const perMatch = (talent.goals / 48) * ageFactor(year - birthYear);
  const luck = 0.3 + seeded(`${id}-${year}-t`) * 0.9;
  return Math.min(9, Math.round(perMatch * matches * luck * (champion ? 1.15 : 0.8)));
}
