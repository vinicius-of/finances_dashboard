import { describe, expect, it } from "bun:test";
import type { IFixedIncomeVenture, IVentureTracking } from "@/contracts";
import { toTesouroDiretoTableRow } from "./index";

const makeVenture = (): IFixedIncomeVenture => ({
  id: "venture-1",
  name: "Tesouro Selic",
  category: "FIXED",
  type: "TREASURY",
  initialValue: 10_000,
  boughtAt: new Date("2026-01-01T00:00:00.000Z"),
  expiresIn: new Date("2030-01-01T00:00:00.000Z"),
  indexer: "SELIC",
  rate: 10,
  source: "Tesouro Direto",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
});

const makeTracking = (archived: boolean): IVentureTracking => ({
  venture: makeVenture(),
  snapshots: [],
  latestValue: 0,
  totalProfitabilityPercentage: 0,
  archived,
});

describe("toTesouroDiretoTableRow", () => {
  it("propaga archived do tracking", () => {
    expect(toTesouroDiretoTableRow(makeTracking(true)).archived).toBe(true);
    expect(toTesouroDiretoTableRow(makeTracking(false)).archived).toBe(false);
  });
});
