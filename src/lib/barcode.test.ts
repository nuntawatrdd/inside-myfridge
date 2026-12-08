import { describe, expect, it } from "vitest";
import { isBarcode, parseQuantity, toScanned } from "./barcode";

describe("isBarcode", () => {
  it("accepts 8 to 14 digits only", () => {
    expect(isBarcode("8850999220000")).toBe(true);
    expect(isBarcode("12345678")).toBe(true);
    expect(isBarcode("1234567")).toBe(false);
    expect(isBarcode("88509992200a0")).toBe(false);
    expect(isBarcode("../../etc")).toBe(false);
  });
});

describe("parseQuantity", () => {
  it("reads grams, kilograms, and liquids", () => {
    expect(parseQuantity("500 g")).toEqual({ qty: 500, unit: "g" });
    expect(parseQuantity("1kg")).toEqual({ qty: 1, unit: "kg" });
    expect(parseQuantity("1,5 kg")).toEqual({ qty: 1.5, unit: "kg" });
    expect(parseQuantity("250ml")).toEqual({ qty: 250, unit: "g" });
    expect(parseQuantity("1 L")).toEqual({ qty: 1000, unit: "g" });
    expect(parseQuantity("33 cl")).toEqual({ qty: 330, unit: "g" });
  });

  it("reads pieces", () => {
    expect(parseQuantity("10 pcs")).toEqual({ qty: 10, unit: "piece" });
  });

  it("skips multi-packs and unknown text", () => {
    expect(parseQuantity("6 x 90 ml")).toEqual({});
    expect(parseQuantity("4×100g")).toEqual({});
    expect(parseQuantity("family size")).toEqual({});
    expect(parseQuantity(undefined)).toEqual({});
  });
});

describe("toScanned", () => {
  it("prefers the Thai name", () => {
    expect(toScanned({ product_name_th: "นมจืด", product_name: "Milk", quantity: "200 ml" }))
      .toEqual({ name: "นมจืด", qty: 200, unit: "g" });
  });

  it("falls back to other names and returns null without one", () => {
    expect(toScanned({ product_name_en: "Eggs" })).toEqual({ name: "Eggs" });
    expect(toScanned({ brands: "X" })).toBeNull();
  });
});

describe("real Open Food Facts quantity text", () => {
  it("ignores trailing marks like the EU ℮ sign", () => {
    expect(parseQuantity("400 g e")).toEqual({ qty: 400, unit: "g" });
  });
});
