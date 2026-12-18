import { describe, expect, it } from "vitest";

import { buildCareerHistory } from "./career-history";
import type { CareerSeason } from "./careers";

function season(year: number, over: Partial<CareerSeason> = {}): CareerSeason {
  return {
    id: `season-${year}`,
    season_number: year - 2018,
    label: String(year),
    club: null,
    age: null,
    matches: 0,
    goals: 0,
    assists: 0,
    nt_matches: 0,
    nt_goals: 0,
    nt_assists: 0,
    trophies: {},
    ...over,
  };
}

describe("club and country historical honours", () => {
  it("adds a saved Colo-Colo league title to its 32-title baseline and keeps the year", () => {
    const history = buildCareerHistory([
      season(2019, { club: "Colo Colo", trophies: { primera_chile: 1 } }),
    ], "Chile", "Reizer");
    const club = history.teamHonours.clubs.find((team) => team.id === "colocolo");
    expect(club?.hasHistoricalBaseline).toBe(true);
    expect(club?.honours.find((honour) => honour.trophyKey === "primera_chile")).toEqual({
      trophyKey: "primera_chile",
      label: "Primera División de Chile",
      historicalCount: 32,
      careerYears: [2019],
      total: 33,
    });
  });

  it("adds Chile's saved Copa América and Spain's fixed 2026 World Cup to their countries", () => {
    const chile = buildCareerHistory([
      season(2020, { trophies: { copa_america: 1 } }),
    ], "Chile").teamHonours.countries.find((team) => team.id === "chile");
    expect(chile?.honours.find((honour) => honour.trophyKey === "copa_america")).toMatchObject({
      historicalCount: 2,
      careerYears: [2020],
      total: 3,
    });

    const spain = buildCareerHistory([season(2026)], "Chile").teamHonours.countries.find((team) => team.id === "espana");
    expect(spain?.honours.find((honour) => honour.trophyKey === "mundial")).toMatchObject({
      historicalCount: 1,
      careerYears: [2026],
      total: 2,
    });
  });

  it("keeps a preferred club visible even before it wins in the alternate timeline", () => {
    const history = buildCareerHistory([season(2019, { club: "Arsenal" })], "Chile");
    expect(history.teamHonours.clubs.find((team) => team.id === "arsenal")?.hasHistoricalBaseline).toBe(true);
  });
});
