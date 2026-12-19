import { describe, expect, it } from "vitest";

import type { CareerSeason } from "./careers";
import {
  buildCareerHistory,
  buildCareerTimeline,
  isChileanNationality,
  seasonStartYear,
} from "./career-history";

const season = (n: number, over: Partial<CareerSeason> = {}): CareerSeason => ({
  id: `s${n}`,
  season_number: n,
  label: `${2018 + n}`,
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
});

describe("career history timeline", () => {
  it("keeps real history through 2018 separate from the alternate timeline beginning in 2019", () => {
    const timeline = buildCareerTimeline([
      season(1, { label: "2018", trophies: { copa_america: 1 } }),
      season(2, { label: "2019", trophies: { balon_oro: 1 } }),
    ], "Chile");
    expect(timeline.map((row) => row.label)).toEqual(["2019"]);
  });

  it("recognizes season labels such as 2019/20", () => {
    expect(seasonStartYear("2019/20")).toBe(2019);
    expect(seasonStartYear("2018-2019")).toBe(2018);
    expect(seasonStartYear("Temporada 1")).toBeNull();
  });

  it("marks the first Ballon d'Or as a Chilean first only once", () => {
    const timeline = buildCareerTimeline([
      season(1, { trophies: { balon_oro: 1 } }),
      season(2, { trophies: { balon_oro: 2 } }),
    ], "chileno");
    expect(timeline[0]?.milestones).toContainEqual({
      trophyKey: "balon_oro",
      text: "Primer chileno en ganar el Balón de Oro",
      nationalFirst: true,
    });
    expect(timeline[1]?.milestones).toEqual([]);
  });

  it("never labels a Copa América as a Chilean first", () => {
    const timeline = buildCareerTimeline([season(1, { trophies: { copa_america: 1 } })], "Chile");
    expect(timeline[0]?.milestones).toEqual([{
      trophyKey: "copa_america",
      text: "Primera vez ganando Copa América en esta carrera",
      nationalFirst: false,
    }]);
  });

  it("uses career-first wording for players of other nationalities", () => {
    const timeline = buildCareerTimeline([season(1, { trophies: { balon_oro: 1 } })], "Argentina");
    expect(timeline[0]?.milestones[0]?.nationalFirst).toBe(false);
    expect(timeline[0]?.milestones[0]?.text).toBe("Primera vez ganando Balón de Oro en esta carrera");
  });

  it("recognizes Chilean nationality without marking unrelated values", () => {
    expect(isChileanNationality("Chilena")).toBe(true);
    expect(isChileanNationality("China")).toBe(false);
    expect(isChileanNationality(null)).toBe(false);
  });

  it("never labels the World Cup Golden Boot as a Chilean first because Leonel Sánchez won it in 1962", () => {
    const timeline = buildCareerTimeline([season(1, { trophies: { bota_oro_mundial: 1 } })], "Chile");
    expect(timeline[0]?.milestones).toEqual([{
      trophyKey: "bota_oro_mundial",
      text: "Primera vez ganando Bota de Oro del Mundial en esta carrera",
      nationalFirst: false,
    }]);
  });
});

describe("historical title numbering", () => {
  it("continues Colo-Colo's 32 league titles at the end of 2018 with number 33 in 2019", () => {
    const timeline = buildCareerTimeline([
      season(1, { label: "2019", club: "Colo Colo", trophies: { primera_chile: 1 } }),
      season(2, { label: "2020", club: "Colo-Colo", trophies: { primera_chile: 2 } }),
    ], "Chile");
    expect(timeline[0]?.numberedTitles).toContainEqual({
      trophyKey: "primera_chile",
      label: "Primera División de Chile",
      team: "Colo Colo",
      numbers: [33],
    });
    expect(timeline[1]?.numberedTitles[0]?.numbers).toEqual([34, 35]);
  });

  it("gives Chile its third Copa América and its first World Cup after 2018", () => {
    const timeline = buildCareerTimeline([
      season(1, { label: "2020", trophies: { copa_america: 1 } }),
      season(2, { label: "2022", trophies: { mundial: 1 } }),
    ], "Chile");
    expect(timeline[0]?.numberedTitles[0]).toMatchObject({ team: "Chile", numbers: [3] });
    expect(timeline[1]?.numberedTitles[0]).toMatchObject({ team: "Chile", numbers: [1] });
    expect(timeline[1]?.milestones).toContainEqual({
      trophyKey: "mundial",
      text: "Primer chileno en ganar el Mundial",
      nationalFirst: true,
    });
  });
});

describe("real rivals and records", () => {
  it("compensates Messi only within the played years when the player takes his awards", () => {
    const history = buildCareerHistory([2019, 2021, 2023].map((year, index) =>
      season(index + 1, { label: String(year), trophies: { balon_oro: 1 } }),
    ), "Chile");
    const messi = history.rivals.find((rival) => rival.id === "messi");
    expect(messi).toMatchObject({
      ballonDOr: 7,
      ballonYears: [2009, 2010, 2011, 2012, 2015, 2020, 2022],
    });
    expect(history.timeline[0]?.rivalEvents.filter((event) => event.trophyKey === "balon_oro")).toEqual([]);
  });

  it("does not move Messi to Spain's fixed 2026 World Cup", () => {
    const history = buildCareerHistory([
      season(1, { label: "2022", trophies: { mundial: 1 } }),
      season(2, { label: "2026" }),
    ], "Chile");
    expect(history.rivals.find((rival) => rival.id === "messi")?.worldCupYears).toEqual([]);
    expect(history.timeline[1]?.newsEvents.find((event) => event.trophyKey === "mundial")?.winner).toBe("España");
  });

  it("does not invent a Messi World Cup after age 41 when the player wins 2022 and 2026", () => {
    const history = buildCareerHistory([2022, 2026].map((year, index) =>
      season(index + 1, { label: String(year), trophies: { mundial: 1 } }),
    ), "Chile");
    expect(history.rivals.find((rival) => rival.id === "messi")?.worldCups).toBe(0);
    expect(history.rivals.find((rival) => rival.id === "messi")?.note).toContain("no queda otro Mundial");
  });

  it("announces five as a tie, six as a new record and seven as an extension from the 2019 baseline", () => {
    const seasons = Array.from({ length: 7 }, (_, index) =>
      season(index + 1, { label: String(2019 + index), trophies: { balon_oro: 1 } }),
    );
    const timeline = buildCareerTimeline(seasons, "Chile", "Reizer");
    const news = timeline.map((row) => row.recordMilestones.filter((text) => text.includes("Balones de Oro")));
    expect(news[4]).toEqual([
      "Reizer igualó el récord de Balones de Oro: 5, de Lionel Messi.",
    ]);
    expect(news[5]).toEqual([
      "Reizer rompió el récord de Balones de Oro: 6; superó a Lionel Messi (5).",
    ]);
    expect(news[6]).toEqual([
      "Reizer amplió su propio récord de Balones de Oro a 7.",
    ]);
  });

  it("keeps Benzema as the real 2022 winner when neither the player nor Messi needs that year", () => {
    const timeline = buildCareerTimeline([season(1, { label: "2022" })], "Chile");
    expect(timeline[0]?.rivalEvents).toContainEqual(expect.objectContaining({
      rival: "Karim Benzema",
      trophyKey: "balon_oro",
    }));
  });
});
