// Pull the unique meal names and ingredient names out of TheMealDB,
// so they can be translated to Thai (data/th/*.json).
// Run: node scripts/extract-themealdb-names.mjs
import { writeFileSync } from "node:fs";

const BASE = "https://www.themealdb.com/api/json/v1/1";
const meals = new Map();
for (const letter of "abcdefghijklmnopqrstuvwxyz") {
  const { meals: list } = await (await fetch(`${BASE}/search.php?f=${letter}`)).json();
  for (const m of list ?? []) meals.set(m.idMeal, m);
  await new Promise((r) => setTimeout(r, 300));
}

const names = [...meals.values()]
  .map((m) => ({ id: m.idMeal, name: m.strMeal, area: m.strArea }))
  .sort((a, b) => Number(a.id) - Number(b.id));
const ingredients = new Set();
for (const m of meals.values())
  for (let i = 1; i <= 20; i++) {
    const n = m[`strIngredient${i}`]?.trim().toLowerCase();
    if (n) ingredients.add(n);
  }

writeFileSync(new URL("../data/th/_meals.en.json", import.meta.url), JSON.stringify(names, null, 1));
writeFileSync(new URL("../data/th/_ingredients.en.json", import.meta.url), JSON.stringify([...ingredients].sort(), null, 1));
console.log(`${names.length} meals, ${ingredients.size} ingredients`);
