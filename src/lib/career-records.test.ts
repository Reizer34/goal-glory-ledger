import { describe, expect, it } from "vitest";
import { buildCareerHistory } from "./career-history";
import { advanceCareerRecords, initialCareerRecords } from "./career-records";
import type { CareerSeason } from "./careers";

const season = (year: number, trophies = {}, goals = 0): CareerSeason => ({ id: String(year), season_number: year - 2018, label: String(year), club: "Colo-Colo", matches: 50, goals, assists: 0, nt_matches: 0, nt_goals: 0, nt_assists: 0, trophies });
describe("historical corrections and records", () => {
  it("keeps Spain and Palmeiras in their own 2026 competitions", () => {
    const history = buildCareerHistory([season(2026)], "Chile");
    const news = history.timeline[0]!.newsEvents;
    expect(news.find((e) => e.trophyKey === "mundial")?.winner).toBe("España");
    expect(news.find((e) => e.trophyKey === "libertadores")?.winner).toBe("Palmeiras");
    expect(news.find((e) => e.trophyKey === "sudamericana")?.winner).not.toBe("Palmeiras");
  });
  it("lets saved wins override both 2026 results", () => {
    const news = buildCareerHistory([season(2026, { mundial: 1, libertadores: 1 })], "Chile").timeline[0]!.newsEvents;
    expect(news.find((e) => e.trophyKey === "mundial")?.winner).toBe("Chile");
    expect(news.find((e) => e.trophyKey === "libertadores")?.winner).toBe("Colo-Colo");
  });
  it("offers the Chilean league cup from 2019", () => {
    expect(buildCareerHistory([season(2019, { copa_liga_chile: 1 })], "Chile").timeline[0]!.newsEvents.find((e) => e.trophyKey === "copa_liga_chile")?.winner).toBe("Colo-Colo");
  });
  it("updates season goals and removes the record after editing", () => {
    const history = buildCareerHistory([season(2019, {}, 100)], "Chile", "Reizer");
    expect(history.records.find((r) => r.key === "goals_season")).toMatchObject({ value: 100, holder: "Reizer" });
    expect(history.timeline[0]!.recordMilestones.join()).toContain("Lionel Messi (73)");
    expect(buildCareerHistory([season(2019, {}, 50)], "Chile").records.find((r) => r.key === "goals_season")?.value).toBe(73);
  });
  it("updates Champions and World Cup records", () => {
    const history = buildCareerHistory([season(2019, { champions: 7, mundial: 4 })], "Chile", "Reizer");
    expect(history.records.find((r) => r.key === "champions")?.holder).toBe("Reizer");
    expect(history.records.find((r) => r.key === "mundial")?.value).toBe(4);
  });
  it("announces a rival record and does not repeat it", () => {
    const rivals = buildCareerHistory([], "Chile").rivals;
    const rival = rivals.find((r) => r.id === "cristiano")!;
    const records = initialCareerRecords();
    const updated = [{ ...rival, champions: 7 }];
    expect(advanceCareerRecords(records, [], updated, 2026, "Reizer").join()).toContain("Cristiano Ronaldo rompió");
    expect(advanceCareerRecords(records, [], updated, 2027, "Reizer")).toEqual([]);
  });
});

describe("2019 starting records and rival goal progression", () => {
  it("uses only marks available at the start of 2019", () => {
    const history = buildCareerHistory([], "Chile");
    expect(history.records.find((record) => record.key === "goals_total")).toMatchObject({ value: 805, holder: "Josef Bican", year: 1955 });
    expect(history.records.find((record) => record.key === "balon_oro")).toMatchObject({ value: 5, holder: "Lionel Messi", year: 2017 });
    expect(history.records.find((record) => record.key === "botin_oro_europeo")).toMatchObject({ value: 5, holder: "Lionel Messi", year: 2018 });
    expect(history.records.find((record) => record.key === "champions")).toMatchObject({ value: 6, holder: "Paco Gento", year: 1966 });
    expect(history.rivals.find((rival) => rival.id === "cristiano")?.totalGoals).toBe(670);
    expect(history.rivals.find((rival) => rival.id === "messi")?.totalGoals).toBe(640);
  });

  it("raises Cristiano and Messi from their real 2018 bases as seasons advance", () => {
    const first = buildCareerHistory([season(2019)], "Chile").rivals;
    const second = buildCareerHistory([season(2019), season(2020)], "Chile").rivals;
    const firstCristiano = first.find((rival) => rival.id === "cristiano")?.totalGoals ?? 0;
    const firstMessi = first.find((rival) => rival.id === "messi")?.totalGoals ?? 0;
    expect(firstCristiano).toBeGreaterThan(670);
    expect(firstMessi).toBeGreaterThan(640);
    expect(second.find((rival) => rival.id === "cristiano")?.totalGoals ?? 0).toBeGreaterThan(firstCristiano);
    expect(second.find((rival) => rival.id === "messi")?.totalGoals ?? 0).toBeGreaterThan(firstMessi);
  });
});

describe("measurable season and accumulated records", () => {
  it("never combines two seasons just because their year labels match", () => {
    const first = { ...season(2019, {}, 40), id: "a", season_number: 1 };
    const second = { ...season(2019, {}, 40), id: "b", season_number: 2 };
    const history = buildCareerHistory([first, second], "Chile", "Reizer");
    expect(history.records.find((record) => record.key === "goals_season")?.value).toBe(73);
    expect(history.records.some((record) => record.key === "goals_year")).toBe(false);
  });
  it("measures assists by club season and recalculates after editing", () => {
    const saved = { ...season(2019), assists: 35, nt_assists: 10 };
    expect(buildCareerHistory([saved], "Chile", "Reizer").records.find((r) => r.key === "assists_season")).toMatchObject({ value: 35, holder: "Reizer" });
    expect(buildCareerHistory([{ ...saved, assists: 20 }], "Chile").records.find((r) => r.key === "assists_season")?.value).toBe(30);
  });
  it("adds national-team goals only to the accumulated goal record", () => {
    const history = buildCareerHistory([{ ...season(2019, {}, 500), nt_goals: 100 }, season(2020, {}, 400)], "Chile", "Reizer");
    expect(history.records.find((r) => r.key === "goals_total")).toMatchObject({ value: 1000, holder: "Reizer" });
    expect(history.records.find((r) => r.key === "goals_season")?.value).toBe(500);
    expect(history.timeline[1]?.recordMilestones.join()).toContain("Josef Bican (805)");
    expect(buildCareerHistory([season(2019, {}, 10)], "Chile").records.find((r) => r.key === "goals_total")?.value).toBe(805);
  });
  it("uses exact World Cup and Copa América goals for player records and announcements", () => {
    const first = { ...season(2022), world_cup_goals: 9, copa_america_goals: 0 };
    const second = { ...season(2026), world_cup_goals: 20, copa_america_goals: 18 };
    const history = buildCareerHistory([first, second], "Chile", "Reizer");
    expect(history.records.find((r) => r.key === "world_cup_goals")).toMatchObject({ value: 29, holder: "Reizer" });
    expect(history.records.find((r) => r.key === "copa_america_goals")).toMatchObject({ value: 18, holder: "Reizer" });
    expect(history.timeline[0]?.recordMilestones.some((text) => text.includes("Goles en Mundiales"))).toBe(false);
    expect(history.timeline[1]?.recordMilestones.join()).toContain("Reizer rompió el récord de Goles en Mundiales: 29; superó a Miroslav Klose (16).");
    expect(history.timeline[1]?.recordMilestones.join()).toContain("Norberto Méndez / Zizinho (17)");
    expect(buildCareerHistory([{ ...second, world_cup_goals: 2, copa_america_goals: 3 }], "Chile").records.find((r) => r.key === "copa_america_goals")?.value).toBe(17);
  });
});
