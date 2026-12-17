import { describe, expect, it } from "vitest";

import { TROPHIES } from "./careers";
import {
  TITLE_CATEGORIES,
  categoryLabel,
  computeTotals,
  countByCategory,
  countTeamTitles,
  sortBySeason,
  titleCategoriesByCountry,
  titlesBySeason,
} from "./palmares";

describe("palmarés totals", () => {
  it("sums goals, assists and matches across every season", () => {
    const totals = computeTotals([
      { matches: 50, goals: 73, assists: 29 },
      { matches: 30, goals: 10, assists: 5 },
    ]);
    expect(totals).toEqual({ matches: 80, goals: 83, assists: 34 });
  });

  it("counts Balones de Oro per player from the titles list", () => {
    const counts = countByCategory([
      { category: "balon_oro" },
      { category: "balon_oro" },
      { category: "champions" },
    ]);
    expect(counts["balon_oro"]).toBe(2);
    expect(counts["champions"]).toBe(1);
  });

  it("does not count individual awards as team titles", () => {
    expect(
      countTeamTitles([{ category: "balon_oro" }, { category: "bota_oro" }, { category: "mundial" }, { category: "liga" }]),
    ).toBe(2);
  });

  it("groups titles by season so awards show next to that season's stats", () => {
    const map = titlesBySeason([
      { season: "2011/12", category: "bota_oro" },
      { season: "2011/12 ", category: "liga" },
      { season: "2015", category: "balon_oro" },
    ]);
    expect(map.get("2011/12")?.length).toBe(2);
    expect(map.get("2015")?.length).toBe(1);
  });

  it("orders seasons chronologically by their first year", () => {
    const sorted = sortBySeason([{ season: "2012/13" }, { season: "2004/05" }, { season: "2009" }]);
    expect(sorted.map((s) => s.season)).toEqual(["2004/05", "2009", "2012/13"]);
  });
});

describe("shared trophy catalogue", () => {
  it("offers every career trophy in player mode with the same label, group and country", () => {
    for (const trophy of TROPHIES) {
      expect(TITLE_CATEGORIES.find((category) => category.key === trophy.key)).toMatchObject({
        label: trophy.label,
        group: trophy.group,
        country: trophy.country,
      });
    }
  });

  it("names the European Super Cup Supercopa de la UEFA in both modes", () => {
    expect(TROPHIES.find((trophy) => trophy.key === "supercopa_uefa")?.label).toBe("Supercopa de la UEFA");
    expect(categoryLabel("supercopa_uefa")).toBe("Supercopa de la UEFA");
    expect(TROPHIES.some((trophy) => trophy.key === "supercopa")).toBe(false);
  });

  it("keeps existing generic player titles without mixing them with the UEFA Super Cup", () => {
    expect(categoryLabel("supercopa")).toBe("Otra supercopa");
    expect(countTeamTitles([
      { category: "supercopa" },
      { category: "supercopa_uefa" },
      { category: "super_balon_oro" },
    ])).toBe(2);
  });

  it("groups player trophies by the same countries as career mode", () => {
    const section = titleCategoriesByCountry().find((item) => item.country === "argentina");
    expect(section?.categories.map((category) => category.key)).toEqual([
      "liga_argentina",
      "copa_argentina",
      "supercopa_argentina",
    ]);
  });
  it("offers Eurocopa once in both modes and all eight distinct league scorer awards", () => {
    expect(TITLE_CATEGORIES.filter((category) => category.key === "eurocopa")).toHaveLength(1);
    expect(TROPHIES.filter((trophy) => trophy.key.startsWith("goleador_"))).toHaveLength(8);
    expect(TITLE_CATEGORIES.filter((category) => category.key.startsWith("goleador_"))).toHaveLength(8);
  });
});

it("groups legacy player league awards into one visible count", () => {
  expect(countByCategory([{ category: "goleador_laliga" }, { category: "bota_oro" }])).toEqual({ bota_oro: 2 });
  expect(titleCategoriesByCountry().flatMap((section) => section.categories).filter((category) => category.key.startsWith("goleador_"))).toHaveLength(0);
});
