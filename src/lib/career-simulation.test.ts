import { describe, expect, it } from "vitest";

import type { CareerSeason } from "./careers";
import { buildCareerHistory } from "./career-history";

const season = (year: number, over: Partial<CareerSeason> = {}): CareerSeason => ({
  id: `s${year}`,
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
});

describe("simulated world news", () => {
  it("moves a real title to the runner-up when the player's club did not win it in the career", () => {
    const history = buildCareerHistory([season(2020, { club: "Bayern Múnich" })], "Chile", "Reizer");
    const news = history.timeline[0]?.newsEvents ?? [];
    expect(news.find((event) => event.trophyKey === "champions")?.winner).toBe("Paris Saint-Germain");
    expect(news.find((event) => event.trophyKey === "champions")?.text).toBe("Paris Saint-Germain ganó la Champions League de 2020.");
  });

  it("moves Colo-Colo's real 2019 Copa Chile to Universidad de Chile without a saved win", () => {
    const history = buildCareerHistory([season(2019, { club: "Colo-Colo" })], "Chile", "Reizer");
    expect(history.timeline[0]?.newsEvents.find((event) => event.trophyKey === "copa_chile")?.winner).toBe("Universidad de Chile");
  });

  it("never publishes a pending-champion placeholder from 2019 through 2026", () => {
    for (let year = 2019; year <= 2026; year += 1) {
      const news = buildCareerHistory([season(year)], "Chile").timeline[0]?.newsEvents ?? [];
      expect(news.length).toBeGreaterThan(0);
      expect(news.some((event) => event.text.includes("pendiente de verificación") || event.winner?.includes("pendiente de verificación"))).toBe(false);
    }
  });

  it("uses the saved club and player for Champions and league scorer awards", () => {
    const history = buildCareerHistory([
      season(2020, {
        club: "Bayern Múnich",
        trophies: { champions: 1, goleador_bundesliga: 1, botin_oro_europeo: 1 },
      }),
    ], "Chile", "Reizer");
    const news = history.timeline[0]?.newsEvents ?? [];
    expect(news.find((event) => event.trophyKey === "champions")?.text).toBe(
      "Bayern Múnich ganó la Champions League de 2020 con Reizer.",
    );
    expect(news.find((event) => event.leagueKey === "goleador_bundesliga")?.text).toBe(
      "Reizer fue el máximo goleador de la Bundesliga en 2020.",
    );
    expect(news.find((event) => event.trophyKey === "botin_oro_europeo")?.text).toBe(
      "Reizer ganó el Botín de Oro europeo de 2020.",
    );
  });

  it("announces all eight league scorers every saved year", () => {
    const history = buildCareerHistory([season(2019)], "Chile");
    expect(history.timeline[0]?.newsEvents.filter((event) => event.kind === "scorer")).toHaveLength(8);
  });

  it("gives Haaland Manchester City's 2023 Champions when the player did not win it", () => {
    const history = buildCareerHistory([season(2023)], "Chile");
    const haaland = history.rivals.find((rival) => rival.id === "haaland");
    expect(haaland?.championsYears).toContain(2023);
    expect(history.timeline[0]?.newsEvents.find((event) => event.trophyKey === "champions")?.text).toContain("Manchester City");
  });

  it("awards future Ballons to active young stars and announces their transfers", () => {
    const history = buildCareerHistory([season(2030)], "Chile");
    const ballon = history.timeline[0]?.rivalEvents.find((event) => event.trophyKey === "balon_oro" && event.id !== "real-balon-2030");
    expect(history.rivals.map((rival) => rival.name)).toContain(ballon?.rival);
    expect(history.timeline[0]?.rivalEvents.some((event) => event.trophyKey === "fichaje")).toBe(true);
    expect(history.rivals.find((rival) => rival.id === "lamine")?.ballonDOr).toBeGreaterThan(0);
  });
});

describe("expanded simulated competitions and rivals", () => {
  it("includes Bellingham, Pedri, Rodri and explicitly fictional future rivals through 2045", () => {
    const history = buildCareerHistory([season(2045)], "Chile");
    expect(history.rivals.map((rival) => rival.id)).toEqual(expect.arrayContaining(["bellingham", "pedri", "rodri", "cr7junior", "messijunior", "tashi", "amani"]));
    expect(history.rivals.find((rival) => rival.id === "tashi")?.name).toBe("Tashi Dorji");
    expect(history.timeline[0]?.rivalEvents.some((event) => event.trophyKey === "balon_oro")).toBe(true);
  });

  it("uses the saved winners for domestic, continental and world club competitions", () => {
    const keys = ["primera_chile", "copa_chile", "supercopa_chile", "libertadores", "sudamericana", "recopa_sudamericana", "intercontinental", "mundial_clubes"];
    const history = buildCareerHistory([season(2030, { club: "Colo-Colo", trophies: Object.fromEntries(keys.map((key) => [key, 1])) })], "Chile", "Reizer");
    for (const key of keys) expect(history.timeline[0]?.newsEvents.find((event) => event.trophyKey === key)?.text).toContain("Colo-Colo ganó");
  });

  it("never gives an unrecorded domestic or international title to the current club", () => {
    const history = buildCareerHistory([season(2030, { club: "Colo-Colo" })], "Chile");
    const news = history.timeline[0]?.newsEvents.filter((event) => event.kind === "competition") ?? [];
    expect(news.some((event) => event.trophyKey === "primera_chile")).toBe(true);
    expect(news.some((event) => event.winner === "Colo-Colo")).toBe(false);
  });

  it("announces saved World Cup awards, Gerd Müller and The Best without rival duplicates", () => {
    const keys = ["balon_oro_mundial", "bota_oro_mundial", "gerd_muller", "the_best"];
    const history = buildCareerHistory([season(2030, { trophies: Object.fromEntries(keys.map((key) => [key, 1])) })], "Chile", "Reizer");
    for (const key of keys) {
      const events = history.timeline[0]?.newsEvents.filter((event) => event.trophyKey === key) ?? [];
      expect(events).toHaveLength(1);
      expect(events[0]?.winner).toBe("Reizer");
    }
  });

  it("holds Euro and Copa América in 2024 and Finalissima in 2025", () => {
    const history = buildCareerHistory([season(2024), season(2025)], "Chile");
    const news = history.timeline[0]?.newsEvents ?? [];
    expect(news.some((event) => event.trophyKey === "eurocopa")).toBe(true);
    expect(news.some((event) => event.trophyKey === "copa_america")).toBe(true);
    const winner = history.timeline[1]?.newsEvents.find((event) => event.trophyKey === "finalissima")?.winner;
    expect(news.filter((event) => ["eurocopa", "copa_america"].includes(event.trophyKey)).map((event) => event.winner)).toContain(winner);
  });

  it("keeps Cristiano at four European Golden Shoes and Messi at six", () => {
    const history = buildCareerHistory([season(2045)], "Chile");
    expect(history.rivals.find((rival) => rival.id === "cristiano")?.goldenShoes).toBe(4);
    expect(history.rivals.find((rival) => rival.id === "messi")?.goldenShoes).toBe(6);
  });
  it("adds announced league scorer awards to that rival's minipalmares", () => {
    const history = buildCareerHistory([season(2023)], "Chile");
    const event = history.timeline[0]?.newsEvents.find((item) => item.leagueKey === "goleador_bundesliga");
    expect(event?.winner).toBe("Niclas Füllkrug");
    const haaland = history.rivals.find((rival) => rival.id === "haaland");
    expect(haaland?.honours).toContainEqual({ label: "Goleador de la Premier League", years: [2023] });
  });
  it("does not give the Libertadores MVP to a European-club rival when no rival plays for the winner", () => {
    const history = buildCareerHistory([season(2019)], "Chile");
    expect(history.timeline[0]?.newsEvents.find((event) => event.trophyKey === "mejor_jugador_libertadores")?.winner).toBe("Gabriel Barbosa");
  });
  it("keeps Conference on its calendar but enables Chile's League Cup from 2019", () => {
    const history = buildCareerHistory([season(2019, { club: "Colo-Colo" })], "Chile");
    expect(history.timeline[0]?.newsEvents.some((event) => event.trophyKey === "conference_league")).toBe(false);
    expect(history.timeline[0]?.newsEvents.some((event) => event.trophyKey === "copa_liga_chile")).toBe(true);
  });
});

describe("long-term stability through season 35", () => {
  it("keeps generating major champions in 2053 but never beyond the playable limit", () => {
    const history = buildCareerHistory([season(2053)], "Chile");
    const news = history.timeline[0]?.newsEvents ?? [];
    expect(news.find((event) => event.trophyKey === "champions")?.winner).not.toBe("Otro club");
    expect(news.find((event) => event.trophyKey === "libertadores")?.winner).not.toBe("Otro club");
    expect(news.find((event) => event.trophyKey === "premier")?.winner).not.toBe("Otro club");
    expect(history.teamHonours.clubs.length).toBeGreaterThan(0);
    const beyond = buildCareerHistory([season(2054)], "Chile");
    expect(beyond.timeline[0]?.newsEvents).toEqual([]);
  });

  it("gives a club stacked with the Messi brothers and other stars a major-title edge", () => {
    const history = buildCareerHistory([season(2041)], "Chile");
    const champions = history.timeline[0]?.newsEvents.find((event) => event.trophyKey === "champions");
    expect(champions?.winner).toBe("Barcelona");
  });

  it("tracks rival tournament goals so they can break the new records", () => {
    const history = buildCareerHistory([season(2026)], "Chile");
    const mbappe = history.rivals.find((rival) => rival.id === "mbappe");
    expect(mbappe?.worldCupGoals).toBeGreaterThan(12);
    expect(history.records.find((record) => record.key === "world_cup_goals")?.holder).toBe("Kylian Mbappé");
    expect(history.timeline[0]?.recordMilestones.join()).toContain("Kylian Mbappé rompió el récord de Goles en Mundiales");
  });
});

describe("European Golden Shoe simulation", () => {
  it("keeps Messi at six when the player takes his 2019 and 2021 awards", () => {
    const history = buildCareerHistory([
      season(2019, { trophies: { botin_oro_europeo: 1 } }),
      season(2021, { trophies: { botin_oro_europeo: 1 } }),
    ], "Chile");
    const messi = history.rivals.find((rival) => rival.id === "messi");
    expect(messi?.goldenShoes).toBe(6);
    expect(messi?.goldenShoeYears.filter((year) => year >= 2019).every((year) => year <= 2028)).toBe(true);
  });

  it("announces five as a tie, six as a new record and seven as an extension from the 2019 baseline", () => {
    const seasons = Array.from({ length: 7 }, (_, index) =>
      season(2019 + index, { trophies: { botin_oro_europeo: 1 } }),
    );
    const timeline = buildCareerHistory(seasons, "Chile", "Reizer").timeline;
    const news = timeline.map((row) => row.recordMilestones.filter((text) => text.includes("Botines de Oro europeos")));
    expect(news[4]).toEqual([
      "Reizer igualó el récord de Botines de Oro europeos: 5, de Lionel Messi.",
    ]);
    expect(news[5]).toEqual([
      "Reizer rompió el récord de Botines de Oro europeos: 6; superó a Lionel Messi (5).",
    ]);
    expect(news[6]).toEqual([
      "Reizer amplió su propio récord de Botines de Oro europeos a 7.",
    ]);
  });
});
