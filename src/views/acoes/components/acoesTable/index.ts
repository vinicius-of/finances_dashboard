import type {
  IVariableIncomeVenture,
  IVentureTracking,
} from "@/contracts";
import type {
  IAcoesTableRow,
  IViewConfig,
  ProfitabilityTrend,
} from "@/src/views/types";
import { toTesouroDiretoRecordRows } from "@/src/views/components/tesouroDiretoTable/records";
import {
  EMPTY_VALUE,
  VENTURE_TYPE_LABELS,
} from "@/src/views/tesouroDireto/ventures";
import { formatMoneyToBRL } from "@/src/utils/formatMoneyToBRL";
import { formatPercentage } from "@/src/utils/formatPercentage";

export const acoesTable = {
  template: "acoes/components/acoesTable/view",
  style: "/views/acoes/components/acoesTable/styles.css",
  stylePath: "src/views/acoes/components/acoesTable/styles.css",
} as const satisfies IViewConfig;

const toProfitabilityTrend = (value: number): ProfitabilityTrend => {
  if (value > 0) {
    return "up";
  }

  return value < 0 ? "down" : "neutral";
};

const isVariableIncomeVenture = (
  venture: IVentureTracking["venture"],
): venture is IVariableIncomeVenture => venture.category === "VARIABLE";

const formatQuantity = (quantity: number): string =>
  quantity.toLocaleString("pt-BR");

export const toAcoesTableRow = (
  tracking: IVentureTracking,
): IAcoesTableRow => {
  const { venture } = tracking;
  const hasSnapshot = tracking.snapshots.length > 0;

  return {
    id: venture.id,
    name: venture.name,
    internalCode: venture.internalCode,
    typeLabel: VENTURE_TYPE_LABELS[venture.type],
    quantityLabel: isVariableIncomeVenture(venture)
      ? formatQuantity(venture.quantity)
      : EMPTY_VALUE,
    unitPriceLabel: isVariableIncomeVenture(venture)
      ? formatMoneyToBRL(venture.unitPrice)
      : EMPTY_VALUE,
    amountLabel: hasSnapshot
      ? formatMoneyToBRL(tracking.latestValue)
      : EMPTY_VALUE,
    profitabilityLabel: hasSnapshot
      ? formatPercentage(tracking.totalProfitabilityPercentage)
      : EMPTY_VALUE,
    profitabilityTrend: hasSnapshot
      ? toProfitabilityTrend(tracking.totalProfitabilityPercentage)
      : "neutral",
    archived: tracking.archived,
    records: toTesouroDiretoRecordRows(
      tracking.snapshots,
      venture.initialValue,
    ),
  };
};
