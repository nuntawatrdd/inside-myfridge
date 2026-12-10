// Download TheMealDB instructions and split them into 4 files for translation:
// data/th/_instructions.en-1.json ... -4.json  ({ "<meal id>": "<English steps>" })
// Run: node scripts/extract-themealdb-instructions.mjs
import { writeFileSync } from "node:fs";

const BASE = "https://www.themealdb.com/api/json/v1/1";
const meals = new Map();
for (const letter of "abcdefghijklmnopqrstuvwxyz") {
  const { meals: list } = await (await fetch(`${BASE}/search.php?f=${letter}`)).json();
  for (const m of list ?? []) meals.set(m.idMeal, m.strInstructions?.trim() ?? "");
  await new Promise((r) => setTimeout(r, 300));
}
const ids = [...meals.keys()].sort((a, b) => Number(a) - Number(b));
const per = Math.ceil(ids.length / 4);
for (let n = 0; n < 4; n++) {
  const part = Object.fromEntries(ids.slice(n * per, (n + 1) * per).map((id) => [id, meals.get(id)]));
  writeFileSync(new URL(`../data/th/_instructions.en-${n + 1}.json`, import.meta.url), JSON.stringify(part, null, 1));
  console.log(`part ${n + 1}: ${Object.keys(part).length} meals, ${JSON.stringify(part).length} chars`);
}
