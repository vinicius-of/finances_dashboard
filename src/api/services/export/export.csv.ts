import type { IExportInvestment, IExportRecord } from "./export.types";

const CSV_DELIMITER = ";";
const CSV_BOM = "\uFEFF";
const CSV_EOL = "\r\n";

const csvCell = (value: unknown): string => {
  if (value === null || value === undefined) {
    return "";
  }

  const text = String(value);

  return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

const csvLine = (values: unknown[]): string =>
  values.map(csvCell).join(CSV_DELIMITER);

const INVESTMENT_HEADER = [
  "section",
  "investment_index",
  "id",
  "name",
  "internal_code",
  "category",
  "type",
  "initial_value",
  "initial_value_cents",
  "bought_at",
  "expires_in",
  "indexer",
  "rate",
  "source",
  "quantity",
  "unit_price",
  "unit_price_cents",
  "total_price",
  "total_price_cents",
  "archived",
];

const RECORD_HEADER = [
  "section",
  "investment_index",
  "record_index",
  "id",
  "venture_id",
  "reference_date",
  "current_unit_price",
  "current_unit_price_cents",
  "current_quantity_held",
  "current_total_value",
  "current_total_value_cents",
  "total_contributed",
  "total_contributed_cents",
  "gross_profit",
  "gross_profit_cents",
  "profit_percentage",
  "type",
  "movement_value",
  "movement_value_cents",
  "notes",
];

const toInvestmentCells = (
  investment: IExportInvestment,
  index: number,
): unknown[] => [
  "investment",
  index,
  investment.id,
  investment.name,
  investment.internalCode,
  investment.category,
  investment.type,
  investment.initialValue,
  investment.initialValueCents,
  investment.boughtAt,
  investment.expiresIn,
  investment.indexer,
  investment.rate,
  investment.source,
  investment.quantity,
  investment.unitPrice,
  investment.unitPriceCents,
  investment.totalPrice,
  investment.totalPriceCents,
  investment.archived,
];

const toRecordCells = (
  record: IExportRecord,
  investmentIndex: number,
  recordIndex: number,
): unknown[] => [
  "record",
  investmentIndex,
  recordIndex,
  record.id,
  record.ventureId,
  record.referenceDate,
  record.currentUnitPrice,
  record.currentUnitPriceCents,
  record.currentQuantityHeld,
  record.currentTotalValue,
  record.currentTotalValueCents,
  record.totalContributed,
  record.totalContributedCents,
  record.grossProfit,
  record.grossProfitCents,
  record.profitPercentage,
  record.type,
  record.movementValue,
  record.movementValueCents,
  record.notes,
];

export const toExportCsv = (investments: IExportInvestment[]): string => {
  const lines = [csvLine(INVESTMENT_HEADER)];

  investments.forEach((investment, index) => {
    lines.push(csvLine(toInvestmentCells(investment, index)));
  });

  lines.push(csvLine(RECORD_HEADER));

  investments.forEach((investment, index) => {
    investment.records.forEach((record, recordIndex) => {
      lines.push(csvLine(toRecordCells(record, index, recordIndex)));
    });
  });

  return `${CSV_BOM}${lines.join(CSV_EOL)}`;
};
