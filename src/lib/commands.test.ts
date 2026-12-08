import { describe, expect, it } from "vitest";
import { parseCommand } from "./commands";

describe("parseCommand", () => {
  it("shows help for help, ? and an empty message", () => {
    expect(parseCommand("help")).toEqual({ type: "help" });
    expect(parseCommand("?")).toEqual({ type: "help" });
    expect(parseCommand("   ")).toEqual({ type: "help" });
  });

  it("adds grams to the fridge by default", () => {
    expect(parseCommand("add @bambam หมูบด 500g")).toEqual({
      type: "add", owner: "bambam", name: "หมูบด", qty: 500, unit: "g", storage: "fridge",
    });
  });

  it("converts kg to grams and reads the storage word", () => {
    expect(parseCommand("add @bambam หมูบด 1.5kg ฟรีซ")).toMatchObject({
      qty: 1500, unit: "g", storage: "freezer",
    });
    expect(parseCommand("add @bambam หมูบด 2 กิโล")).toMatchObject({ qty: 2000, unit: "g" });
  });

  it("reads Thai piece words, and no unit means pieces", () => {
    expect(parseCommand("add @nano ไข่ 10 ฟอง")).toMatchObject({ name: "ไข่", qty: 10, unit: "piece" });
    expect(parseCommand("add @nano ไข่ 10")).toMatchObject({ qty: 10, unit: "piece" });
  });

  it("treats ml as grams", () => {
    expect(parseCommand("add @nano นม 200ml")).toMatchObject({ qty: 200, unit: "g" });
  });

  it("keeps multi-word names", () => {
    expect(parseCommand("add @nano อก ไก่ 300 g")).toMatchObject({ name: "อก ไก่", qty: 300 });
  });

  it("needs a known @owner", () => {
    expect(parseCommand("add หมูบด 500g")).toMatchObject({ type: "unknown" });
    expect(parseCommand("list @someone")).toMatchObject({ type: "unknown" });
  });

  it("ignores the case of the owner", () => {
    expect(parseCommand("list @NANO")).toEqual({ type: "list", owner: "nano" });
  });

  it("rejects a missing name or amount", () => {
    expect(parseCommand("add @nano ไข่")).toMatchObject({ type: "unknown" });
    expect(parseCommand("add @nano 500g")).toMatchObject({ type: "unknown" });
    expect(parseCommand("add @nano ไข่ 0")).toMatchObject({ type: "unknown" });
  });

  it("turns on combined mode for menu", () => {
    expect(parseCommand("menu @bambam")).toEqual({ type: "menu", owner: "bambam", combined: false });
    expect(parseCommand("menu @bambam together")).toMatchObject({ combined: true });
    expect(parseCommand("menu @bambam รวม")).toMatchObject({ combined: true });
  });

  it("does not know other verbs", () => {
    expect(parseCommand("eat @bambam")).toEqual({ type: "unknown" });
  });
});
