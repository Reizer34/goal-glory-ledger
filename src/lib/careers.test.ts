import { describe, expect, it } from "vitest";

import {
  DEFAULT_TROPHY_POINTS,
  displayTrophyCount,
  setDisplayTrophyCount,
  MAX_SEASONS,
  TROPHIES,
  buildSeasonRows,
  calculateCareerScore,
  compareCareers,
  parseTrophies,
  summarizeCareer,
  seasonPerformance,
  trophiesByCountry,
  trophyPoints,
  type CareerSeason,
  type TrophyKind,
} from "./careers";

const season = (n: number, over: Partial<CareerSeason> = {}): CareerSeason => ({
  id: `s${n}`,
  season_number: n,
  label: null,
  club: null,
  matches: 0, goals: 0, assists: 0, nt_matches: 0, nt_goals: 0, nt_assists: 0,
  trophies: {},
  ...over,
});

describe("career season rows", () => {
  it("allows careers to continue through season 35", () => {
    expect(MAX_SEASONS).toBe(35);
    expect(summarizeCareer([season(35, { goals: 1 })]).seasons).toBe(1);
  });

  const rows = buildSeasonRows([
    season(2, { goals: 30, assists: 10, trophies: { premier: 1, balon_oro: 1 } }),
    season(1, { goals: 20, assists: 5, trophies: { champions: 1, mundial: 1 } }),
  ]);

  it("Goles total and Total asistencias are running sums in season order", () => {
    expect(rows.map((r) => r.goalsTotal)).toEqual([20, 50]);
    expect(rows.map((r) => r.assistsTotal)).toEqual([5, 15]);
  });

  it("Trofeo temporada counts only the Palmarés trophies won that season", () => {
    expect(rows.map((r) => r.seasonTrophies)).toEqual([2, 1]);
  });

  it("Palmarés accumulates only team trophies (club + selección)", () => {
    expect(rows.map((r) => r.palmares)).toEqual([2, 3]);
  });

  it("Total trofeos accumulates palmarés plus individual awards", () => {
    expect(rows.map((r) => r.totalTrophies)).toEqual([2, 4]);
  });

  it("keeps national-team goals separate from club goals", () => {
    const s = summarizeCareer([season(1, { goals: 10, nt_goals: 4 })]);
    expect(s.goals).toBe(10);
    expect(s.nt_goals).toBe(4);
  });

  it("ignores unknown or non-positive trophy entries", () => {
    expect(parseTrophies({ champions: 2, fake: 3, premier: 0 })).toEqual({ champions: 2 });
  });
});

describe("trophy catalogue by country", () => {
  it("Serie A, Copa de Italia and Supercopa Italiana are Italian club trophies that count in Palmarés", () => {
    const s = summarizeCareer([season(1, { trophies: { serie_a: 1, copa_italia: 2, supercopa_italia: 1 } })]);
    expect(s.palmares).toBe(4);
    expect(s.totalTrophies).toBe(4);
    expect(s.individual).toBe(0);
    const rows = buildSeasonRows([season(1, { trophies: { serie_a: 1, copa_italia: 2, supercopa_italia: 1 } })]);
    expect(rows[0]?.seasonTrophies).toBe(4);
  });

  it("shows Inglaterra before Italia and Italia before Chile", () => {
    const countries = trophiesByCountry().map((s) => s.country);
    expect(countries.indexOf("inglaterra")).toBeLessThan(countries.indexOf("italia"));
    expect(countries.indexOf("italia")).toBeLessThan(countries.indexOf("chile"));
  });

  it("lists every trophy in exactly one country section", () => {
    const flat = trophiesByCountry().flatMap((s) => s.trophies.map((t) => t.key));
    expect(flat.sort()).toEqual(TROPHIES.filter((t) => !t.hidden).map((t) => t.key).sort());
  });

  it("calls the European Super Cup Supercopa de la UEFA", () => {
    const trophy = TROPHIES.find((item) => item.key === "supercopa_uefa");
    expect(trophy).toMatchObject({ label: "Supercopa de la UEFA", country: "europa", points: 15 });
    expect(TROPHIES.some((item) => item.key === "supercopa")).toBe(false);
  });

  it("offers eight league scorer awards as individual prizes, not team trophies", () => {
    const keys = [
      "goleador_premier", "goleador_serie_a", "goleador_laliga", "goleador_bundesliga",
      "goleador_ligue_1", "goleador_primera_chile", "goleador_brasileirao", "goleador_liga_argentina",
    ];
    const awards = keys.map((key) => TROPHIES.find((trophy) => trophy.key === key));
    expect(awards.map((award) => award?.points)).toEqual([25, 22, 22, 20, 18, 10, 15, 12]);
    expect(awards.every((award) => award?.group === "individual")).toBe(true);
    const summary = summarizeCareer([season(1, { trophies: { goleador_primera_chile: 1 } })]);
    expect(summary.palmares).toBe(0);
    expect(summary.individual).toBe(1);
  });
});

describe("weighted career scoring", () => {
  const scoreFor = (over: Partial<CareerSeason>) => calculateCareerScore(summarizeCareer([season(1, over)]));

  it("scores absolute and youth national-team titles with their requested weights", () => {
    const score = scoreFor({ trophies: {
      mundial: 1, copa_america: 1, finalissima: 1, copa_confederaciones: 1,
      oro_olimpico: 1, mundial_juvenil: 1, sudamericano_sub20: 1,
    } });
    expect(score.nationalTeam).toBe(333);
    expect(score.total).toBe(333);
  });

  it("scores national-team goals, assists and matches separately from clubs", () => {
    const score = scoreFor({ nt_matches: 10, nt_goals: 4, nt_assists: 3 });
    expect(score.nationalTeam).toBe(23);
    expect(score.clubStats).toBe(0);
  });

  it("scores continental and world club trophies with their requested weights", () => {
    const score = scoreFor({ trophies: {
      champions: 1, libertadores: 1, intercontinental: 1, mundial_clubes: 1,
      europa_league: 1, sudamericana: 1, supercopa_uefa: 1, recopa_sudamericana: 1,
      recopa_europa: 1, intertoto: 1, copa_mercosur: 1, copa_conmebol: 1,
      supercopa_libertadores: 1,
    } });
    expect(score.internationalClubs).toBe(473);
    expect(score.local).toBe(0);
  });

  it("gives the league ladder 60/50/45, cups half a league and supercups a fifth", () => {
    const score = scoreFor({ trophies: {
      premier: 1, laliga: 1, serie_a: 1, bundesliga: 1,
      fa_cup: 1, copa_rey: 1, copa_italia: 1, dfb_pokal: 1, efl_cup: 1,
      community_shield: 1, supercopa_italia: 1, supercopa_espana: 1, supercopa_alemania: 1,
    } });
    expect(score.local).toBe(366);
    expect(score.internationalClubs).toBe(0);
  });

  it("gives Ligue 1 35, the Liga de Chile 20 and their cups and supercups below that", () => {
    const score = scoreFor({ trophies: {
      ligue_1: 1, primera_chile: 1, copa_fracia: 1, copa_chile: 1,
      copa_liga_chile: 1, trofeo_campeones_fracia: 1, supercopa_chile: 1,
    } });
    expect(score.local).toBe(104);
  });

  it("scores the major individual awards at 200, 90, 65 and 75 points", () => {
    const score = scoreFor({ trophies: {
      super_balon_oro: 1, balon_oro: 1, the_best: 1, balon_oro_mundial: 1,
    } });
    expect(score.awards).toBe(440);
  });

  it("scores golden-boot and Champions performance awards with their requested weights", () => {
    const score = scoreFor({ trophies: {
      botin_oro_europeo: 1, bota_oro_mundial: 1, mejor_jugador_champions: 1,
      bota_oro: 1, gerd_muller: 1,
    } });
    expect(score.awards).toBe(200);
  });

  it("scores Libertadores and Club World Cup awards at 30 and Puskás/Golden Boy at 20", () => {
    const score = scoreFor({ trophies: {
      mejor_jugador_libertadores: 1, balon_oro_mundial_clubes: 1, puskas: 1, golden_boy: 1,
    } });
    expect(score.awards).toBe(85);
  });

  it("scores club goals at 2, assists at 1.5 and matches at 0.25", () => {
    const score = scoreFor({ matches: 40, goals: 30, assists: 10 });
    expect(score.clubStats).toBe(85);
    expect(score.efficiency).toBe(500);
    expect(score.individualAndStats).toBe(585);
  });

  it("adds a 500-point efficiency bonus for one G+A per match across club and selection", () => {
    const score = scoreFor({ matches: 40, goals: 30, assists: 10, nt_matches: 10, nt_goals: 5, nt_assists: 5 });
    expect(score.contributionsPerMatch).toBe(1);
    expect(score.efficiency).toBe(500);
    expect(score.nationalTeam).toBe(30);
    expect(score.total).toBe(615);
  });

  it("turns 1.42 G+A per match into a 710-point efficiency bonus", () => {
    const score = scoreFor({ matches: 100, goals: 80, assists: 62 });
    expect(score.contributionsPerMatch).toBeCloseTo(1.42);
    expect(score.efficiency).toBeCloseTo(710);
  });

  it("combines the four pillars without double-counting trophies or statistics", () => {
    const score = scoreFor({
      matches: 40, goals: 30, assists: 10,
      nt_matches: 10, nt_goals: 5, nt_assists: 2,
      trophies: { mundial: 1, champions: 1, premier: 1, balon_oro: 1 },
    });
    expect(score.nationalTeam).toBe(174);
    expect(score.internationalClubs).toBe(100);
    expect(score.local).toBe(60);
    expect(score.awards).toBe(100);
    expect(score.clubStats).toBe(85);
    expect(score.efficiency).toBeCloseTo(470);
    expect(score.individualAndStats).toBe(655);
    expect(score.total).toBe(989);
  });

  it("uses the requested default weights for future trophy types", () => {
    expect(DEFAULT_TROPHY_POINTS).toEqual({ liga: 35, copa: 15, supercopa: 10, internacional: 40, individual: 30 });
    const kinds: TrophyKind[] = ["liga", "copa", "supercopa", "internacional", "individual"];
    expect(kinds.map((kind) => trophyPoints({
      key: `future_${kind}`, label: "Futuro", short: "Futuro", group: "club", country: "espana", kind,
    }))).toEqual([35, 15, 10, 40, 30]);
  });
});

describe("career comparison", () => {
  it("category wins still contribute to the best career", () => {
    const a = summarizeCareer([season(1, { goals: 50, trophies: { champions: 2, balon_oro: 1 } })]);
    const b = summarizeCareer([season(1, { goals: 60, trophies: { champions: 1 } })]);
    const r = compareCareers([{ id: "a", summary: a }, { id: "b", summary: b }]);
    expect(r.leaders["goals"]).toEqual(["b"]);
    expect(r.leaders["champions"]).toEqual(["a"]);
    expect(r.best).toBe("a");
  });

  it("ranking lists careers from best to worst", () => {
    const a = summarizeCareer([season(1, { goals: 10 })]);
    const b = summarizeCareer([season(1, { goals: 30, trophies: { champions: 1 } })]);
    const c = summarizeCareer([season(1, { goals: 20 })]);
    const r = compareCareers([{ id: "a", summary: a }, { id: "b", summary: b }, { id: "c", summary: c }]);
    expect(r.ranking).toEqual(["b", "c", "a"]);
  });

  it("LaLiga, Copa del Rey and Supercopa de España count in Palmarés", () => {
    expect(summarizeCareer([season(1, { trophies: { laliga: 1, copa_rey: 1, supercopa_espana: 1 } })]).palmares).toBe(3);
  });

  it("German trophies count in Palmarés and the German league cup is gone", () => {
    expect(summarizeCareer([season(1, { trophies: { bundesliga: 1, dfb_pokal: 1, supercopa_alemania: 1 } })]).palmares).toBe(3);
    expect(TROPHIES.some((t) => t.key === "copa_liga_alemania")).toBe(false);
    expect(TROPHIES.find((t) => t.key === "supercopa_alemania")?.label).toBe("DFL Supercup (Supercopa de Alemania)");
  });

  it("Ligue 1, Copa de Francia and Trophée des Champions count in Palmarés", () => {
    const s = summarizeCareer([season(1, { trophies: { ligue_1: 2, copa_fracia: 1, trofeo_campeones_fracia: 1 } })]);
    expect(s.palmares).toBe(4);
    expect(s.totalTrophies).toBe(4);
    expect(s.individual).toBe(0);
    const rows = buildSeasonRows([season(1, { trophies: { ligue_1: 2, copa_fracia: 1, trofeo_campeones_fracia: 1 } })]);
    expect(rows[0]?.seasonTrophies).toBe(4);
  });

  it("shows Alemania before Francia and Francia before Chile", () => {
    const countries = trophiesByCountry().map((s) => s.country);
    expect(countries.indexOf("alemania")).toBeLessThan(countries.indexOf("francia"));
    expect(countries.indexOf("francia")).toBeLessThan(countries.indexOf("chile"));
  });

  it("Conference League, Brasileirão, Copa de Brasil and Supercopa de Brasil count in Palmarés", () => {
    const s = summarizeCareer([season(1, { trophies: { conference_league: 1, brasileirao: 1, copa_brasil: 1, supercopa_brasil: 1 } })]);
    expect(s.palmares).toBe(4);
    expect(s.totalTrophies).toBe(4);
    expect(s.individual).toBe(0);
    const rows = buildSeasonRows([season(1, { trophies: { conference_league: 1, brasileirao: 1, copa_brasil: 1, supercopa_brasil: 1 } })]);
    expect(rows[0]?.seasonTrophies).toBe(4);
  });

  it("scores Conference League at 20 in international clubs and Brazilian trophies at 30, 15 and 8 locally", () => {
    const score = (over: Partial<CareerSeason>) => calculateCareerScore(summarizeCareer([season(1, over)]));
    const eucl = score({ trophies: { conference_league: 1 } });
    expect(eucl.internationalClubs).toBe(20);
    expect(eucl.local).toBe(0);
    const br = score({ trophies: { brasileirao: 1, copa_brasil: 1, supercopa_brasil: 1 } });
    expect(br.local).toBe(53);
    expect(br.internationalClubs).toBe(0);
  });

  it("shows Chile before Brasil and Brasil before Europa", () => {
    const countries = trophiesByCountry().map((s) => s.country);
    expect(countries.indexOf("chile")).toBeLessThan(countries.indexOf("brasil"));
    expect(countries.indexOf("brasil")).toBeLessThan(countries.indexOf("europa"));
  });

  it("Liga de Argentina, Copa Argentina and Supercopa Argentina count in Palmarés", () => {
    const s = summarizeCareer([season(1, { trophies: { liga_argentina: 1, copa_argentina: 1, supercopa_argentina: 1 } })]);
    expect(s.palmares).toBe(3);
    expect(s.totalTrophies).toBe(3);
    expect(s.individual).toBe(0);
    const rows = buildSeasonRows([season(1, { trophies: { liga_argentina: 1, copa_argentina: 1, supercopa_argentina: 1 } })]);
    expect(rows[0]?.seasonTrophies).toBe(3);
  });

  it("scores the Argentine trophies at 25, 12 and 6 locally", () => {
    const score = calculateCareerScore(summarizeCareer([season(1, {
      trophies: { liga_argentina: 1, copa_argentina: 1, supercopa_argentina: 1 },
    })]));
    expect(score.local).toBe(43);
    expect(score.internationalClubs).toBe(0);
  });

  it("shows Argentina after Brasil and before Europa", () => {
    const countries = trophiesByCountry().map((s) => s.country);
    expect(countries.indexOf("brasil")).toBeLessThan(countries.indexOf("argentina"));
    expect(countries.indexOf("argentina")).toBeLessThan(countries.indexOf("europa"));
  });

  it("orders the leagues by difficulty: Premier above LaLiga, LaLiga above Bundesliga, Bundesliga above Ligue 1", () => {
    const points = (key: string) => trophyPoints(TROPHIES.find((t) => t.key === key)!);
    expect(points("premier")).toBe(60);
    expect(points("laliga")).toBe(50);
    expect(points("serie_a")).toBe(50);
    expect(points("bundesliga")).toBe(45);
    expect(points("ligue_1")).toBe(35);
    expect(points("brasileirao")).toBe(30);
    expect(points("liga_argentina")).toBe(25);
    expect(points("primera_chile")).toBe(20);
  });

  it("ties in a category give no win to anyone", () => {
    const a = summarizeCareer([season(1, { goals: 10 })]);
    const b = summarizeCareer([season(1, { goals: 10 })]);
    const r = compareCareers([{ id: "a", summary: a }, { id: "b", summary: b }]);
    expect(r.wins).toEqual({ a: 0, b: 0 });
    expect(r.best).toBeNull();
  });

  it("treats identical totals and efficiency as a tie even across different career lengths", () => {
    const short = summarizeCareer([season(1, { matches: 40, goals: 40, assists: 20, trophies: { champions: 2 } })]);
    const long = summarizeCareer([
      season(1, { matches: 20, goals: 20, assists: 10, trophies: { champions: 1 } }),
      season(2, { matches: 20, goals: 20, assists: 10, trophies: { champions: 1 } }),
    ]);
    const r = compareCareers([{ id: "long", summary: long }, { id: "short", summary: short }]);
    expect(r.scores["short"]?.total).toBe(r.scores["long"]?.total);
    expect(r.best).toBeNull();
  });

  it("keeps a career's absolute score unchanged when other careers are added", () => {
    const career = summarizeCareer([season(1, { matches: 40, goals: 40, assists: 20, trophies: { champions: 2, balon_oro: 1 } })]);
    const alone = compareCareers([{ id: "career", summary: career }]);
    const withOthers = compareCareers([
      { id: "career", summary: career },
      { id: "other", summary: summarizeCareer([season(1, { goals: 100, trophies: { mundial: 3 } })]) },
      { id: "empty", summary: summarizeCareer([]) },
    ]);
    expect(withOthers.scores["career"]).toEqual(alone.scores["career"]);
    expect(withOthers.scores["empty"]?.total).toBe(0);
    expect(withOthers.ranking).toEqual(["career", "other", "empty"]);
  });

  it("ignores empty future rows in seasonal averages", () => {
    const p = seasonPerformance([season(1, { goals: 40, assists: 10 }), season(2), season(27)]);
    expect(p.playedSeasons).toBe(1);
    expect(p.goalsPerSeason).toBe(40);
    expect(p.assistsPerSeason).toBe(10);
  });

  it("measures title consistency and peak season separately", () => {
    const p = seasonPerformance([
      season(1, { matches: 20, goals: 30, assists: 10, trophies: { champions: 1, balon_oro: 1 } }),
      season(2, { matches: 20, goals: 10, assists: 10 }),
    ]);
    expect(p.titleSeasonRatio).toBe(0.5);
    expect(p.peakContributions).toBe(40);
    expect(p.contributionsPerMatch).toBe(1.5);
    expect(p.titlesPerSeason).toBe(0.5);
    expect(p.awardsPerSeason).toBe(0.5);
  });
});

import { suggestNextSeason } from "./careers";
describe("next season suggestion", () => {
  it("2019 with 15 years becomes 2020 with 16", () => {
    expect(suggestNextSeason([{ season_number: 1, label: "2019", age: 15 }], 2)).toEqual({ label: "2020", age: "16" });
  });
  it("keeps the 2019/20 format", () => {
    expect(suggestNextSeason([{ season_number: 1, label: "2019/20", age: 15 }], 2)).toEqual({ label: "2020/21", age: "16" });
  });
});

describe("unified league award", () => {
  it("sums saved variants without changing the saved trophies", () => {
    const saved = { bota_oro: 1, goleador_laliga: 2, goleador_premier: 1, champions: 1 };
    expect(displayTrophyCount(saved, "bota_oro")).toBe(4);
    expect(saved.goleador_laliga).toBe(2);
    expect(setDisplayTrophyCount(saved, "bota_oro", 3)).toEqual({ bota_oro: 3, champions: 1 });
    expect(setDisplayTrophyCount(saved, "bota_oro", 0)).toEqual({ champions: 1 });
  });
});
