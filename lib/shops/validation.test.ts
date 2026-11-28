import { describe, expect, it } from "vitest";
import {
  emptyListMessage,
  parseShopFilter,
  parseShopStatus,
  validateNote,
  validateShopFields,
  validateVisitTime,
} from "./validation";

describe("shop field validation", () => {
  it("requires name, address, and neighborhood", () => {
    expect(validateShopFields({ name: "  ", address: "1 Main", place: "Downtown" })).toEqual({
      ok: false,
      error: "Name is required.",
    });
    expect(validateShopFields({ name: "Cafe", address: " ", place: "Downtown" })).toEqual({
      ok: false,
      error: "Address is required.",
    });
    expect(validateShopFields({ name: "Cafe", address: "1 Main", place: "" })).toEqual({
      ok: false,
      error: "Neighborhood is required.",
    });
  });

  it("trims fields and rejects values that are too long", () => {
    expect(validateShopFields({ name: " Cafe ", address: " 1 Main ", place: " Downtown " })).toEqual({
      ok: true,
      value: { name: "Cafe", address: "1 Main", place: "Downtown" },
    });
    expect(validateShopFields({ name: "a".repeat(121), address: "1 Main", place: "Downtown" }).ok).toBe(false);
  });
});

describe("note and visit time validation", () => {
  it("treats a blank note as no note", () => {
    expect(validateNote("   ")).toEqual({ ok: true, value: null });
  });

  it("rejects a note that is too long", () => {
    expect(validateNote("n".repeat(2001)).ok).toBe(false);
  });

  it("requires a real visit time", () => {
    expect(validateVisitTime("")).toEqual({ ok: false, error: "A visit time is required." });
    expect(validateVisitTime("not-a-date").ok).toBe(false);
    const parsed = validateVisitTime("2026-11-01T15:30:00.000Z");
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.value.toISOString()).toBe("2026-11-01T15:30:00.000Z");
  });
});

describe("list query parsing", () => {
  it("falls back to all when the filter is unknown", () => {
    expect(parseShopFilter(undefined)).toBe("all");
    expect(parseShopFilter("nope")).toBe("all");
    expect(parseShopFilter("visited")).toBe("visited");
  });

  it("accepts only the three statuses", () => {
    expect(parseShopStatus("interested")).toBe("interested");
    expect(parseShopStatus("unmarked")).toBe("unmarked");
    expect(parseShopStatus("favorite")).toBeNull();
  });

  it("describes an empty list", () => {
    expect(emptyListMessage("visited", "")).toBe("No shops marked visited yet.");
    expect(emptyListMessage("all", "blue")).toBe("No shops match that search.");
  });
});
