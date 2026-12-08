import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { recipeTitle } from "./format";

// The translation files in data/th must cover every TheMealDB name, with real Thai text.
const dir = join(process.cwd(), "data", "th");
const read = (f: string) => JSON.parse(readFileSync(join(dir, f), "utf8"));
const merged = (prefix: string): Record<string, string> =>
  Object.assign({}, ...readdirSync(dir).filter((f) => f.startsWith(prefix)).map(read));

const THAI = /[\u0E00-\u0E7F]/;

describe("data/th translations", () => {
  it("translate every ingredient", () => {
    const en: string[] = read("_ingredients.en.json");
    const th = merged("ingredients-");
    expect(en.filter((e) => !th[e])).toEqual([]);
    expect(Object.entries(th).filter(([, v]) => !THAI.test(v))).toEqual([]);
  });

  it("translate every meal", () => {
    const en: { id: string }[] = read("_meals.en.json");
    const th = merged("meals-");
    expect(en.filter((m) => !th[m.id]).map((m) => m.id)).toEqual([]);
    expect(Object.entries(th).filter(([, v]) => !THAI.test(v))).toEqual([]);
  });
});

describe("recipeTitle", () => {
  it("shows the Thai name with the English one underneath", () => {
    expect(recipeTitle({ name: "Pad Thai", name_th: "ผัดไทย" })).toEqual({ title: "ผัดไทย", subtitle: "Pad Thai" });
  });

  it("keeps the name when there is no Thai one", () => {
    expect(recipeTitle({ name: "ไข่ตุ๋น" })).toEqual({ title: "ไข่ตุ๋น" });
    expect(recipeTitle({ name: "Sushi", name_th: null })).toEqual({ title: "Sushi" });
  });
});
