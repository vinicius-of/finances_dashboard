import { describe, expect, it } from "bun:test";
import { SnapshotType, VentureType } from "@/contracts";
import type {
  IVariableIncomeVenture,
  IVentureSnapshot,
  IVentureTracking,
} from "@/contracts";
import { EMPTY_VALUE } from "@/src/views/tesouroDireto/ventures";
import { formatMoneyToBRL } from "@/src/utils/formatMoneyToBRL";
import { toAcoesTableRow } from "./index";

const makeSnapshot = (ventureId: string): IVentureSnapshot => ({
  id: `${ventureId}-snapshot`,
  ventureId,
  referenceDate: new Date("2026-09-30"),
  currentTotalValue: 2_000,
  totalContributed: 1_500,
  grossProfit: 500,
  profitPercentage: 33.33,
  type: SnapshotType.MONTHLY_RECORD,
  createdAt: new Date("2026-09-30T12:00:00.000Z"),
});

const makeTracking = (options: {
  type?: VentureType;
  snapshots?: IVentureSnapshot[];
  archived?: boolean;
  latestValue?: number;
  totalProfitabilityPercentage?: number;
}): IVentureTracking => {
  const venture: IVariableIncomeVenture = {
    id: "stock-1",
    name: "Petrobras",
    internalCode: "PETR4",
    category: "VARIABLE",
    type: options.type ?? VentureType.STOCK,
    initialValue: 1_000,
    boughtAt: new Date("2024-01-01"),
    quantity: 10,
    unitPrice: 1_000,
    totalPrice: 10_000,
    createdAt: new Date("2024-01-01T12:00:00.000Z"),
    updatedAt: new Date("2026-01-01T12:00:00.000Z"),
  };

  return {
    venture,
    snapshots: options.snapshots ?? [],
    latestValue: options.latestValue ?? 0,
    totalProfitabilityPercentage: options.totalProfitabilityPercentage ?? 0,
    archived: options.archived ?? false,
  };
};

describe("toAcoesTableRow", () => {
  it("mapeia quantidade, preço unitário e preço de compra", () => {
    const row = toAcoesTableRow(makeTracking({}));

    expect(row.id).toBe("stock-1");
    expect(row.name).toBe("Petrobras");
    expect(row.internalCode).toBe("PETR4");
    expect(row.typeLabel).toBe("Ações");
    expect(row.quantityLabel).toBe("10");
    expect(row.unitPriceLabel).toBe(formatMoneyToBRL(1_000));
  });

  it("usa traço em montante e rentabilidade quando não há snapshot", () => {
    const row = toAcoesTableRow(makeTracking({}));

    expect(row.amountLabel).toBe(EMPTY_VALUE);
    expect(row.profitabilityLabel).toBe(EMPTY_VALUE);
    expect(row.profitabilityTrend).toBe("neutral");
    expect(row.records).toEqual([]);
  });

  it("propaga montante, rentabilidade e registros quando há snapshot", () => {
    const snapshot = makeSnapshot("stock-1");
    const row = toAcoesTableRow(
      makeTracking({
        snapshots: [snapshot],
        latestValue: 2_000,
        totalProfitabilityPercentage: 33.33,
      }),
    );

    expect(row.amountLabel).toBe(formatMoneyToBRL(2_000));
    expect(row.profitabilityLabel).toBe("+33,33%");
    expect(row.profitabilityTrend).toBe("up");
    expect(row.records).toHaveLength(1);
    expect(row.records[0]?.id).toBe(snapshot.id);
  });

  it("propaga archived do tracking", () => {
    expect(toAcoesTableRow(makeTracking({ archived: true })).archived).toBe(
      true,
    );
    expect(toAcoesTableRow(makeTracking({ archived: false })).archived).toBe(
      false,
    );
  });
});
