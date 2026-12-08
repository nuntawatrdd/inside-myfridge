import { describe, expect, it } from "vitest";
import { recommendMenus } from "./menu";
import type { Item, MatchHelpers, Recipe } from "./types";

const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

let nextId = 1;
const item = (name: string, qty: number, unit: Item["unit"], age = 0, owner: Item["owner"] = "bambam"): Item => ({
  id: nextId++, owner, name, qty, unit, storage: "fridge", added_at: daysAgo(age),
});

const recipe = (r: Partial<Recipe> & Pick<Recipe, "name" | "ingredients">): Recipe => ({
  id: nextId++, level: "easy", equipment: [], dishes_to_wash: 1, source: "own",
  external_id: null, area: null, image_url: null, instructions: null, ...r,
});

const helpers: MatchHelpers = {
  aliases: new Map([["หมูบด", ["minced pork", "pork"]], ["ไข่", ["eggs", "egg"]]]),
  staples: new Set(["salt", "water"]),
};

const names = (list: ReturnType<typeof recommendMenus>) => list.map((s) => s.recipe.name);

describe("recommendMenus", () => {
  it("suggests own recipes when name, unit and amount match", () => {
    const r = recipe({ name: "ไข่ตุ๋น", ingredients: [{ name: "ไข่", qty: 2, unit: "piece" }] });
    const [s] = recommendMenus([r], [item("ไข่", 3, "piece")], [], helpers);
    expect(s.missing).toEqual([]);
  });

  it("marks an own ingredient missing when there isn't enough", () => {
    const r = recipe({
      name: "ไข่เจียวหมูสับ",
      ingredients: [{ name: "หมูบด", qty: 50, unit: "g" }, { name: "ไข่", qty: 2, unit: "piece" }],
    });
    const [s] = recommendMenus([r], [item("หมูบด", 100, "g"), item("ไข่", 1, "piece")], [], helpers);
    expect(s.missing).toEqual(["ไข่"]);
  });

  it("adds up several items with the same name", () => {
    const r = recipe({ name: "x", ingredients: [{ name: "หมูบด", qty: 300, unit: "g" }] });
    const [s] = recommendMenus([r], [item("หมูบด", 200, "g", 5), item("หมูบด", 200, "g", 1)], [], helpers);
    expect(s.missing).toEqual([]);
    expect(s.sources).toHaveLength(2);
  });

  it("does not compare grams with pieces", () => {
    const r = recipe({ name: "x", ingredients: [{ name: "ไข่", qty: 2, unit: "piece" }] });
    expect(recommendMenus([r], [item("ไข่", 500, "g")], [], helpers)).toEqual([]);
  });

  it("hides recipes that need equipment we don't have", () => {
    const r = recipe({ name: "x", equipment: ["oven"], ingredients: [{ name: "ไข่", qty: 1, unit: "piece" }] });
    expect(recommendMenus([r], [item("ไข่", 1, "piece")], ["microwave"], helpers)).toEqual([]);
  });

  it("matches imported recipes through aliases and skips staples", () => {
    const r = recipe({
      name: "Pork omelette", source: "themealdb", level: "unknown",
      ingredients: [{ name: "minced pork" }, { name: "eggs" }, { name: "salt" }],
    });
    const [s] = recommendMenus([r], [item("หมูบด", 100, "g"), item("ไข่", 2, "piece")], [], helpers);
    expect(s.missing).toEqual([]);
    expect(s.sources.map((x) => x.ingredient)).toEqual(["minced pork", "eggs"]);
  });

  it("drops imported recipes missing more than 3 ingredients", () => {
    const r = recipe({
      name: "Big dish", source: "themealdb",
      ingredients: ["pork", "a", "b", "c", "d"].map((name) => ({ name })),
    });
    expect(recommendMenus([r], [item("หมูบด", 100, "g")], [], helpers)).toEqual([]);
  });

  it("never suggests a recipe that uses nothing we have", () => {
    const r = recipe({ name: "x", source: "themealdb", ingredients: [{ name: "tofu" }] });
    expect(recommendMenus([r], [item("ไข่", 2, "piece")], [], helpers)).toEqual([]);
  });

  it("ranks: fewer missing, then own first, then older items, then fewer dishes", () => {
    const egg = [{ name: "ไข่", qty: 1, unit: "piece" as const }];
    const pork = [{ name: "หมูบด", qty: 10, unit: "g" as const }];
    const list = recommendMenus(
      [
        recipe({ name: "missing-one", ingredients: [...egg, { name: "นม", qty: 1, unit: "g" }] }),
        recipe({ name: "imported", source: "themealdb", ingredients: [{ name: "eggs" }] }),
        recipe({ name: "egg-many-dishes", ingredients: egg, dishes_to_wash: 3 }),
        recipe({ name: "egg-few-dishes", ingredients: egg, dishes_to_wash: 0 }),
        recipe({ name: "old-pork", ingredients: pork, dishes_to_wash: 5 }),
      ],
      [item("ไข่", 5, "piece", 1), item("หมูบด", 100, "g", 20)],
      [],
      helpers,
    );
    expect(names(list)).toEqual(["old-pork", "egg-few-dishes", "egg-many-dishes", "imported", "missing-one"]);
  });
});
