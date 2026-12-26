// Pure helpers for the palmarés: categories, totals and grouping.

import {
  TROPHIES,
  isLegacyLeagueScorerKey,
  TROPHY_COUNTRY_LABELS,
  TROPHY_COUNTRY_ORDER,
  type TrophyCountry,
  type TrophyGroup,
} from "./careers";

export type TitleCategory = string;
export type CategoryGroup = TrophyGroup;
export type TitleCountry = TrophyCountry | "otros";

export interface TitleCategoryInfo {
  key: TitleCategory;
  label: string;
  group: CategoryGroup;
  country: TitleCountry;
  /** Older broad categories stay available for existing records without cluttering empty showcases. */
  legacy?: boolean;
  hidden?: boolean;
}

const PLAYER_ONLY_CATEGORIES: TitleCategoryInfo[] = [
  { key: "mundial_juvenil", label: "Mundial juvenil (sin categoría)", group: "seleccion", country: "juveniles", legacy: true },
  { key: "olimpiadas", label: "Juegos Olímpicos", group: "seleccion", country: "seleccion", legacy: true },
  { key: "liga", label: "Otra liga", group: "club", country: "otros", legacy: true },
  { key: "copa", label: "Otra copa nacional", group: "club", country: "otros", legacy: true },
  { key: "supercopa", label: "Otra supercopa", group: "club", country: "otros", legacy: true },
  { key: "otro", label: "Otro título", group: "club", country: "otros", legacy: true },
  { key: "otro_individual", label: "Otro premio individual", group: "individual", country: "otros", legacy: true },
];

/** The same specific trophies as career mode, plus the player's original broad categories. */
export const TITLE_CATEGORIES: TitleCategoryInfo[] = [
  ...TROPHIES.map(({ key, label, group, country, hidden }) => ({ key, label, group, country, ...(hidden ? { hidden: true } : {}) })),
  ...PLAYER_ONLY_CATEGORIES,
];

export const GROUP_LABELS: Record<CategoryGroup, string> = {
  individual: "Premios individuales",
  seleccion: "Con la selección",
  club: "Con clubes",
};

export const TITLE_COUNTRY_LABELS: Record<TitleCountry, string> = {
  ...TROPHY_COUNTRY_LABELS,
  otros: "Otros y categorías generales",
};

export interface TitleSection {
  country: TitleCountry;
  label: string;
  categories: TitleCategoryInfo[];
}

export function titleCategoriesByCountry(): TitleSection[] {
  return [...TROPHY_COUNTRY_ORDER, "otros" as const]
    .map((country) => ({
      country,
      label: TITLE_COUNTRY_LABELS[country],
      categories: TITLE_CATEGORIES.filter((category) => category.country === country && !category.hidden),
    }))
    .filter((section) => section.categories.length > 0);
}

const TITLE_CATEGORY_BY_KEY = new Map(TITLE_CATEGORIES.map((category) => [category.key, category]));

export function displayTitleCategory(key: string): string {
  return isLegacyLeagueScorerKey(key) ? "bota_oro" : key;
}

export function isTitleCategory(key: string): boolean {
  return TITLE_CATEGORY_BY_KEY.has(key);
}

export function categoryLabel(key: string): string {
  return TITLE_CATEGORY_BY_KEY.get(key)?.label ?? key;
}

export function categoryGroup(key: string): CategoryGroup {
  return TITLE_CATEGORY_BY_KEY.get(key)?.group ?? "club";
}

export const INDIVIDUAL_CATEGORIES = new Set<string>(
  TITLE_CATEGORIES.filter((c) => c.group === "individual").map((c) => c.key),
);

export interface SeasonStat {
  id: string;
  season: string;
  team: string | null;
  matches: number;
  goals: number;
  assists: number;
  notes?: string | null;
}

export interface TitleEntry {
  id: string;
  category: string;
  name: string | null;
  season: string;
  team: string | null;
}

export function seasonStartYear(season: string): number {
  const m = season.match(/\d{4}/);
  return m ? parseInt(m[0], 10) : 0;
}

export function sortBySeason<T extends { season: string }>(rows: T[], dir: "asc" | "desc" = "asc"): T[] {
  const sorted = [...rows].sort((a, b) => {
    const d = seasonStartYear(a.season) - seasonStartYear(b.season);
    return d !== 0 ? d : a.season.localeCompare(b.season);
  });
  return dir === "asc" ? sorted : sorted.reverse();
}

export function computeTotals(seasons: Pick<SeasonStat, "matches" | "goals" | "assists">[]) {
  return seasons.reduce(
    (acc, s) => ({
      matches: acc.matches + (s.matches || 0),
      goals: acc.goals + (s.goals || 0),
      assists: acc.assists + (s.assists || 0),
    }),
    { matches: 0, goals: 0, assists: 0 },
  );
}

export function countByCategory(titles: Pick<TitleEntry, "category">[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const t of titles) {
    const key = displayTitleCategory(t.category);
    out[key] = (out[key] ?? 0) + 1;
  }
  return out;
}

/** Collective trophies only (individual awards are counted separately). */
export function countTeamTitles(titles: Pick<TitleEntry, "category">[]): number {
  return titles.filter((t) => !INDIVIDUAL_CATEGORIES.has(t.category)).length;
}

export function titlesBySeason<T extends Pick<TitleEntry, "season">>(titles: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const t of titles) {
    const key = t.season.trim();
    map.set(key, [...(map.get(key) ?? []), t]);
  }
  return map;
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");
}
