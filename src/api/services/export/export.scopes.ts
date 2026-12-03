import { VentureType } from "@/contracts";
import type { Venture } from "@/src/api/services/ventures/ventures.types";
import type { ExportScope } from "./export.types";

export interface IExportScopeConfig {
  label: string;
  matches: (venture: Venture) => boolean;
}

export const EXPORT_SCOPES: Record<ExportScope, IExportScopeConfig> = {
  "tesouro-direto": {
    label: "Tesouro Direto",
    matches: (venture) => venture.type === VentureType.TREASURY,
  },
  "rendas-fixas": {
    label: "Rendas Fixas",
    matches: (venture) =>
      venture.category === "FIXED" && venture.type !== VentureType.TREASURY,
  },
  acoes: {
    label: "Ações",
    matches: (venture) => venture.category === "VARIABLE",
  },
};

export const isExportScope = (value: unknown): value is ExportScope =>
  typeof value === "string" && value in EXPORT_SCOPES;
