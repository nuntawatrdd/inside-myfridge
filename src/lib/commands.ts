import type { Command, Storage, Unit } from "./types";
import { isUser, USERS, type Username } from "./users";

// Unit words → how to store them. kg is converted to grams.
const UNITS: Record<string, { unit: Unit; factor: number }> = {
  g: { unit: "g", factor: 1 },
  "กรัม": { unit: "g", factor: 1 },
  kg: { unit: "g", factor: 1000 },
  "กก": { unit: "g", factor: 1000 },
  "กิโล": { unit: "g", factor: 1000 },
  ml: { unit: "g", factor: 1 }, // liquids: 1 ml ≈ 1 g, close enough for a fridge
  "ชิ้น": { unit: "piece", factor: 1 },
  "ฟอง": { unit: "piece", factor: 1 },
  "อัน": { unit: "piece", factor: 1 },
  "ลูก": { unit: "piece", factor: 1 },
  "ห่อ": { unit: "piece", factor: 1 },
  "แพ็ค": { unit: "piece", factor: 1 },
  pcs: { unit: "piece", factor: 1 },
  piece: { unit: "piece", factor: 1 },
};

const STORAGE: Record<string, Storage> = {
  "ฟรีซ": "freezer", "ช่องฟรีซ": "freezer", freezer: "freezer", freeze: "freezer",
  "ตู้เย็น": "fridge", fridge: "fridge",
};

const TOGETHER = new Set(["together", "รวม", "combined"]);

// number + optional unit at the END of the text: "500g", "1.5 kg", "10 ชิ้น", "3"
const AMOUNT = new RegExp(`([\\d.]+)\\s*(${Object.keys(UNITS).join("|")})?$`, "i");

/**
 * Turn a LINE message into a Command.
 *   add @bambam หมูบด 500g
 *   add @nano ไข่ 10 ชิ้น
 *   add @bambam หมูบด 1.5kg ฟรีซ
 *   list @nano
 *   menu @bambam            menu @bambam together
 *   help
 */
export function parseCommand(text: string): Command {
  const words = text.trim().split(/\s+/);
  const verb = words.shift()?.toLowerCase();

  if (!verb || verb === "help" || verb === "?") return { type: "help" };
  if (!["add", "list", "menu"].includes(verb)) return { type: "unknown" };

  // Every command except help names a fridge: @bambam / @nano
  const at = words.shift();
  const owner = at?.startsWith("@") ? at.slice(1).toLowerCase() : "";
  if (!isUser(owner)) {
    return { type: "unknown", reason: `ต้องระบุตู้ด้วย ${USERS.map((u) => "@" + u).join(" หรือ ")}` };
  }

  if (verb === "list") return { type: "list", owner };
  if (verb === "menu") return { type: "menu", owner, combined: TOGETHER.has(words[0]?.toLowerCase()) };
  return parseAdd(owner, words);
}

function parseAdd(owner: Username, words: string[]): Command {
  // Optional storage word at the end
  let storage: Storage = "fridge";
  const last = words.at(-1)?.toLowerCase();
  if (last && STORAGE[last]) {
    storage = STORAGE[last];
    words.pop();
  }

  const rest = words.join(" ");
  const m = rest.match(AMOUNT);
  if (!m) return { type: "unknown", reason: "เช่น add @bambam หมูบด 500g" };

  const name = rest.slice(0, m.index).trim();
  const qty = Number(m[1]);
  if (!name || !Number.isFinite(qty) || qty <= 0) {
    return { type: "unknown", reason: "เช่น add @bambam หมูบด 500g" };
  }

  // No unit written → count as pieces ("add @nano ไข่ 10")
  const { unit, factor } = UNITS[m[2]?.toLowerCase() ?? "ชิ้น"];
  return { type: "add", owner, name, qty: qty * factor, unit, storage };
}
