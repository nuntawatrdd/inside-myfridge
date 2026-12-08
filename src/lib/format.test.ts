import { describe, expect, it } from "vitest";
import { daysSince, formatQty, freshness } from "./format";
import type { Item } from "./types";

const at = (days: number) => new Date(Date.now() - days * 86_400_000 - 1000).toISOString();
const item = (storage: Item["storage"], days: number): Item => ({
  id: 1, owner: "nano", name: "x", qty: 1, unit: "piece", storage, added_at: at(days),
});

describe("formatQty", () => {
  it("shows pieces, grams, and kilograms", () => {
    expect(formatQty(4, "piece")).toBe("4 ชิ้น");
    expect(formatQty(300, "g")).toBe("300 g");
    expect(formatQty(1500, "g")).toBe("1.5 kg");
    expect(formatQty(1000, "g")).toBe("1 kg");
    expect(formatQty(12.345, "g")).toBe("12.3 g");
  });
});

describe("daysSince", () => {
  it("counts whole days", () => {
    expect(daysSince(at(0))).toBe(0);
    expect(daysSince(at(3))).toBe(3);
  });
});

describe("freshness", () => {
  it("uses short limits for the fridge", () => {
    expect(freshness(item("fridge", 2))).toBe("fresh");
    expect(freshness(item("fridge", 3))).toBe("soon");
    expect(freshness(item("fridge", 6))).toBe("old");
  });

  it("uses long limits for the freezer", () => {
    expect(freshness(item("freezer", 29))).toBe("fresh");
    expect(freshness(item("freezer", 30))).toBe("soon");
    expect(freshness(item("freezer", 60))).toBe("old");
  });
});
