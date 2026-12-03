import type {
  IndexerType,
  IVentureTracking,
  SnapshotType,
  VentureCategory,
  VentureType,
} from "@/contracts";
import type { Venture } from "@/src/api/services/ventures/ventures.types";

export type ExportFormat = "json" | "csv" | "md";

export type ExportScope = "tesouro-direto" | "rendas-fixas" | "acoes";

export interface IExportFile {
  filename: string;
  contentType: string;
  content: string;
}

export interface IExportVenturesReader {
  getAllIncludingArchived(): Venture[];
}

export interface IExportSnapshotsReader {
  tracking(ventureId: string): IVentureTracking;
}

export interface ExportServiceDependencies {
  venturesService: IExportVenturesReader;
  snapshotsService: IExportSnapshotsReader;
}

export type ExportServiceInput = {
  action: "download";
  scope: ExportScope;
  format: ExportFormat;
};

export type ExportServiceOutput = IExportFile;

export interface IExportRecord {
  id: string;
  ventureId: string;
  referenceDate: string;
  currentUnitPrice: number | null;
  currentUnitPriceCents: number | null;
  currentQuantityHeld: number | null;
  currentTotalValue: number;
  currentTotalValueCents: number;
  totalContributed: number;
  totalContributedCents: number;
  grossProfit: number;
  grossProfitCents: number;
  profitPercentage: number;
  type: SnapshotType;
  movementValue: number | null;
  movementValueCents: number | null;
  notes: string | null;
}

export interface IExportInvestment {
  id: string;
  name: string;
  internalCode: string | null;
  category: VentureCategory;
  type: VentureType;
  initialValue: number;
  initialValueCents: number;
  boughtAt: string;
  expiresIn: string | null;
  indexer: IndexerType | null;
  rate: number | null;
  source: string | null;
  quantity: number | null;
  unitPrice: number | null;
  unitPriceCents: number | null;
  totalPrice: number | null;
  totalPriceCents: number | null;
  archived: boolean;
  records: IExportRecord[];
}

export interface IExportJsonDocument {
  exportedAt: string;
  scope: ExportScope;
  investments: IExportInvestment[];
}
