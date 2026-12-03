import type { IVentureSnapshot, IVentureTracking } from "@/contracts";
import { centsToReais, toDateOnly } from "@/src/api/services/mappers";
import type { Venture } from "@/src/api/services/ventures/ventures.types";
import type { IExportInvestment, IExportRecord } from "./export.types";

const optionalReais = (value: number | undefined): number | null =>
  value === undefined ? null : centsToReais(value);

const optionalCents = (value: number | undefined): number | null =>
  value === undefined ? null : value;

const optionalDate = (value: Date | undefined): string | null =>
  value === undefined ? null : toDateOnly(value);

export const toExportRecord = (snapshot: IVentureSnapshot): IExportRecord => ({
  id: snapshot.id,
  ventureId: snapshot.ventureId,
  referenceDate: toDateOnly(snapshot.referenceDate),
  currentUnitPrice: optionalReais(snapshot.currentUnitPrice),
  currentUnitPriceCents: optionalCents(snapshot.currentUnitPrice),
  currentQuantityHeld: snapshot.currentQuantityHeld ?? null,
  currentTotalValue: centsToReais(snapshot.currentTotalValue),
  currentTotalValueCents: snapshot.currentTotalValue,
  totalContributed: centsToReais(snapshot.totalContributed),
  totalContributedCents: snapshot.totalContributed,
  grossProfit: centsToReais(snapshot.grossProfit),
  grossProfitCents: snapshot.grossProfit,
  profitPercentage: snapshot.profitPercentage,
  type: snapshot.type,
  movementValue: optionalReais(snapshot.movementValue),
  movementValueCents: optionalCents(snapshot.movementValue),
  notes: snapshot.notes ?? null,
});

export const toExportInvestment = (
  tracking: IVentureTracking,
): IExportInvestment => {
  const venture = tracking.venture as Venture;
  const fixed = venture.category === "FIXED";

  return {
    id: venture.id,
    name: venture.name,
    internalCode: venture.internalCode ?? null,
    category: venture.category,
    type: venture.type,
    initialValue: centsToReais(venture.initialValue),
    initialValueCents: venture.initialValue,
    boughtAt: toDateOnly(venture.boughtAt),
    expiresIn: optionalDate(venture.expiresIn),
    indexer: fixed ? venture.indexer : null,
    rate: fixed ? venture.rate : null,
    source: fixed ? venture.source : null,
    quantity: fixed ? null : venture.quantity,
    unitPrice: fixed ? null : centsToReais(venture.unitPrice),
    unitPriceCents: fixed ? null : venture.unitPrice,
    totalPrice: fixed ? null : centsToReais(venture.totalPrice),
    totalPriceCents: fixed ? null : venture.totalPrice,
    archived: tracking.archived,
    records: tracking.snapshots.map(toExportRecord),
  };
};
