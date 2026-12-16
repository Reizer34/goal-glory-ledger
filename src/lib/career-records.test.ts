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
  it("updates yearly goals and removes the record after editing", () => {
    const history = buildCareerHistory([season(2019, {}, 100)], "Chile", "Reizer");
    expect(history.records.find((r) => r.key === "goals_year")).toMatchObject({ value: 100, holder: "Reizer" });
    expect(history.timeline[0]!.recordMilestones.join()).toContain("Lionel Messi (91)");
    expect(buildCareerHistory([season(2019, {}, 50)], "Chile").records.find((r) => r.key === "goals_year")?.value).toBe(91);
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