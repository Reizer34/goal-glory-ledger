import { describe, expect, it } from "vitest";
import { buildCareerHistory } from "./career-history";
import { VETERAN_HONOURS } from "./career-veteran-honours";
import { TROPHIES, type CareerSeason } from "./careers";

const season = (year: number, trophies = {}): CareerSeason => ({ id: String(year), season_number: year - 2018, label: String(year), club: "Colo-Colo", matches: 50, goals: 0, assists: 0, nt_matches: 0, nt_goals: 0, nt_assists: 0, trophies });
const fixtures: [string, string][] = [
  ["mundial", "España"], ["champions", "Manchester City"], ["europa_league", "Tottenham Hotspur"],
  ["conference_league", "Chelsea"], ["supercopa_uefa", "Real Madrid"], ["intercontinental", "Barcelona"],
  ["libertadores", "Palmeiras"], ["sudamericana", "Lanús"], ["recopa_sudamericana", "Nacional"],
  ["premier", "Liverpool"], ["fa_cup", "Crystal Palace"], ["community_shield", "Crystal Palace"], ["efl_cup", "Newcastle United"],
  ["balon_oro_mundial", "Lamine Yamal"], ["bota_oro_mundial", "Kylian Mbappé"],
  ["mejor_jugador_champions", "Rodri"], ["mejor_jugador_libertadores", "Estêvão"],
  ["balon_oro", "Harry Kane"], ["the_best", "Harry Kane"], ["botin_oro_europeo", "Harry Kane"],
  ["golden_boy", "Endrick"], ["puskas", "Bukayo Saka"], ["gerd_muller", "Harry Kane"],
];
const scorers: [string, string][] = [
  ["goleador_premier", "Erling Haaland"], ["goleador_laliga", "Kylian Mbappé"], ["goleador_serie_a", "Mateo Retegui"],
  ["goleador_bundesliga", "Harry Kane"], ["goleador_ligue_1", "Ousmane Dembélé"],
  ["goleador_primera_chile", "Fernando Zampedri"], ["goleador_brasileirao", "Yuri Alberto"], ["goleador_liga_argentina", "Miguel Borja"],
];
describe("user-fixed 2026 fixtures", () => {
  it.each(fixtures)("fixes %s to %s unless the player wins", (key, winner) => {
    const news = buildCareerHistory([season(2026)], "Chile", "Reizer").timeline[0]!.newsEvents;
    expect(news.filter((event) => event.trophyKey === key)).toHaveLength(1);
    expect(news.find((event) => event.trophyKey === key)?.winner).toBe(winner);
    const saved = buildCareerHistory([season(2026, { [key]: 1 })], "Chile", "Reizer").timeline[0]!.newsEvents;
    const group = TROPHIES.find((trophy) => trophy.key === key)?.group;
    expect(saved.find((event) => event.trophyKey === key)?.winner).toBe(group === "club" ? "Colo-Colo" : group === "seleccion" ? "Chile" : "Reizer");
  });
  it.each(scorers)("fixes %s to %s and allows the saved player award", (key, winner) => {
    expect(buildCareerHistory([season(2026)], "Chile").timeline[0]!.newsEvents.find((event) => event.leagueKey === key)?.winner).toBe(winner);
    expect(buildCareerHistory([season(2026, { [key]: 1 })], "Chile", "Reizer").timeline[0]!.newsEvents.find((event) => event.leagueKey === key)?.winner).toBe("Reizer");
  });
  it("has no fixed future results before 2026 or defenders as league scorers", () => {
    const history = buildCareerHistory([season(2025)], "Chile");
    expect(history.rivals.flatMap((rival) => [...rival.ballonYears, ...rival.championsYears, ...rival.honours.flatMap((honour) => honour.years)]).every((year) => year <= 2025)).toBe(true);
    expect(history.timeline[0]!.newsEvents.filter((event) => event.kind === "scorer").some((event) => event.winner === "Pau Cubarsí")).toBe(false);
  });
});

describe("veteran starting honours", () => {
  it.each(["messi", "cristiano", "neymar", "lewandowski", "modric", "benzema", "mbappe"])("shows %s and exact pre-2019 honours with no saved season", (id) => {
    const rival = buildCareerHistory([], "Chile").rivals.find((item) => item.id === id);
    expect(rival).toBeDefined();
    for (const [key, years] of Object.entries(VETERAN_HONOURS[id]!)) {
      const label = TROPHIES.find((trophy) => trophy.key === key)?.label ?? key;
      expect(rival?.honours).toContainEqual({ label, years });
    }
    expect(rival!.honours.flatMap((honour) => honour.years).every((year) => year <= 2018)).toBe(true);
  });
  it("shows exact Champions years and no future-debut youngsters at the start", () => {
    const history = buildCareerHistory([], "Chile");
    expect(history.rivals.find((rival) => rival.id === "messi")?.championsYears).toEqual([2006, 2009, 2011, 2015]);
    expect(history.rivals.find((rival) => rival.id === "cristiano")?.championsYears).toEqual([2008, 2014, 2016, 2017, 2018]);
    expect(history.rivals.find((rival) => rival.id === "modric")?.ballonYears).toEqual([2018]);
    expect(history.rivals.find((rival) => rival.id === "neymar")?.championsYears).toEqual([2015]);
    expect(history.rivals.some((rival) => ["lamine", "cr7junior", "messijunior"].includes(rival.id))).toBe(false);
  });
});
