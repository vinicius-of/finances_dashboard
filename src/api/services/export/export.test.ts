import { describe, expect, it } from "bun:test";
import type {
  IFixedIncomeVenture,
  IVariableIncomeVenture,
  IVentureSnapshot,
  IVentureTracking,
} from "@/contracts";
import type { Venture } from "@/src/api/services/ventures/ventures.types";
import { ApiError } from "@/src/errors/ApiError";
import { ExportService } from "./export.service";
import type { ExportFormat, ExportScope } from "./export.types";

const createdAt = new Date("2026-01-01T00:00:00.000Z");

const fixedVenture = (
  overrides: Partial<IFixedIncomeVenture> = {},
): Venture => ({
  id: "venture-td",
  name: "Tesouro Selic 2027",
  category: "FIXED",
  type: "TREASURY",
  initialValue: 100_000,
  boughtAt: new Date("2026-01-08T00:00:00.000Z"),
  expiresIn: new Date("2027-03-01T00:00:00.000Z"),
  indexer: "SELIC",
  rate: 10,
  source: "Tesouro Direto",
  createdAt,
  updatedAt: createdAt,
  ...overrides,
});

const variableVenture = (
  overrides: Partial<IVariableIncomeVenture> = {},
): Venture => ({
  id: "venture-st",
  name: "PETR4",
  internalCode: "PETR4",
  category: "VARIABLE",
  type: "STOCK",
  initialValue: 500_000,
  boughtAt: new Date("2026-02-01T00:00:00.000Z"),
  quantity: 10,
  unitPrice: 50_000,
  totalPrice: 500_000,
  createdAt,
  updatedAt: createdAt,
  ...overrides,
});

const makeSnapshot = (
  overrides: Partial<IVentureSnapshot> = {},
): IVentureSnapshot => ({
  id: "snapshot-1",
  ventureId: "venture-td",
  referenceDate: new Date("2026-09-30T00:00:00.000Z"),
  currentTotalValue: 120_000,
  totalContributed: 100_000,
  grossProfit: 20_000,
  profitPercentage: 20,
  type: "MONTHLY_RECORD",
  notes: 'nota; com "aspas"',
  createdAt,
  ...overrides,
});

const makeTracking = (
  venture: Venture,
  overrides: Partial<IVentureTracking> = {},
): IVentureTracking => ({
  venture,
  snapshots: [makeSnapshot({ ventureId: venture.id })],
  latestValue: 120_000,
  totalProfitabilityPercentage: 20,
  archived: false,
  ...overrides,
});

const createService = (
  ventures: Venture[],
  trackings: Record<string, IVentureTracking> = {},
) => {
  const venturesService = {
    getAll: () => ventures,
    getAllIncludingArchived: () => ventures,
  };
  const snapshotsService = {
    getAll: () =>
      ventures.flatMap((venture) => trackings[venture.id]?.snapshots ?? []),
    tracking: (id: string) => {
      const tracking = trackings[id];

      if (!tracking) {
        throw new Error(`Tracking inexistente para ${id}`);
      }

      return tracking;
    },
  };

  return new ExportService({ venturesService, snapshotsService });
};

const exportAs = (
  ventures: Venture[],
  scope: ExportScope,
  format: ExportFormat,
  trackings: Record<string, IVentureTracking> = {},
) =>
  createService(ventures, trackings).execute({
    action: "download",
    scope,
    format,
  });

const catchApiError = (fn: () => unknown): ApiError => {
  try {
    fn();
  } catch (error) {
    if (error instanceof ApiError) {
      return error;
    }

    throw error;
  }

  throw new Error("Esperava um ApiError");
};

const treasury = fixedVenture();
const cdb = fixedVenture({
  id: "venture-cdb",
  name: "CDB Banco X",
  type: "CDB",
  source: "Banco X",
});
const stock = variableVenture();
const treasuryTracking = makeTracking(treasury);
const cdbTracking = makeTracking(cdb);
const stockTracking = makeTracking(stock);
const allTrackings = {
  "venture-td": treasuryTracking,
  "venture-cdb": cdbTracking,
  "venture-st": stockTracking,
};

describe("ExportService JSON", () => {
  it("devolve arquivo JSON com investimentos e registros aninhados", () => {
    const file = exportAs([treasury], "tesouro-direto", "json", {
      "venture-td": treasuryTracking,
    });

    expect(file.contentType).toBe("application/json");
    expect(file.filename).toMatch(/^\d{4}-\d{2}-\d{2}_tesouro-direto\.json$/);

    const document = JSON.parse(file.content);

    expect(document.scope).toBe("tesouro-direto");
    expect(document.investments).toHaveLength(1);
    expect(document.investments[0].name).toBe("Tesouro Selic 2027");
    expect(document.investments[0].records).toHaveLength(1);
    expect(document.investments[0].records[0].id).toBe("snapshot-1");
  });

  it("omite createdAt e updatedAt do investimento e dos registros", () => {
    const file = exportAs([treasury], "tesouro-direto", "json", {
      "venture-td": treasuryTracking,
    });
    const investment = JSON.parse(file.content).investments[0];

    expect("createdAt" in investment).toBe(false);
    expect("updatedAt" in investment).toBe(false);
    expect("createdAt" in investment.records[0]).toBe(false);
    expect("updatedAt" in investment.records[0]).toBe(false);
  });

  it("exporta valores monetários em reais e em centavos", () => {
    const file = exportAs([treasury], "tesouro-direto", "json", {
      "venture-td": treasuryTracking,
    });
    const investment = JSON.parse(file.content).investments[0];
    const record = investment.records[0];

    expect(investment.initialValue).toBe(1000);
    expect(investment.initialValueCents).toBe(100_000);
    expect(record.currentTotalValue).toBe(1200);
    expect(record.currentTotalValueCents).toBe(120_000);
    expect(record.totalContributed).toBe(1000);
    expect(record.totalContributedCents).toBe(100_000);
    expect(record.grossProfit).toBe(200);
    expect(record.grossProfitCents).toBe(20_000);
  });

  it("inclui investimentos arquivados com a flag archived", () => {
    const archivedTracking = makeTracking(treasury, { archived: true });
    const file = exportAs([treasury], "tesouro-direto", "json", {
      "venture-td": archivedTracking,
    });
    const investment = JSON.parse(file.content).investments[0];

    expect(investment.archived).toBe(true);
  });
});

describe("ExportService escopos", () => {
  it("exporta somente os investimentos do escopo informado", () => {
    const ventures = [treasury, cdb, stock];
    const treasuryFile = exportAs(
      ventures,
      "tesouro-direto",
      "json",
      allTrackings,
    );
    const fixedFile = exportAs(ventures, "rendas-fixas", "json", allTrackings);
    const stocksFile = exportAs(ventures, "acoes", "json", allTrackings);

    expect(
      JSON.parse(treasuryFile.content).investments.map(
        (item: { id: string }) => item.id,
      ),
    ).toEqual(["venture-td"]);
    expect(
      JSON.parse(fixedFile.content).investments.map(
        (item: { id: string }) => item.id,
      ),
    ).toEqual(["venture-cdb"]);
    expect(
      JSON.parse(stocksFile.content).investments.map(
        (item: { id: string }) => item.id,
      ),
    ).toEqual(["venture-st"]);
  });

  it("rejeita escopo inválido com 400", () => {
    const error = catchApiError(() =>
      exportAs([treasury], "invalido" as ExportScope, "json"),
    );

    expect(error.statusCode).toBe(400);
    expect(error.details).toEqual({ field: "scope", rule: "enum" });
  });

  it("retorna 404 quando o escopo não tem investimentos", () => {
    const error = catchApiError(() =>
      exportAs([treasury], "acoes", "json", { "venture-td": treasuryTracking }),
    );

    expect(error.statusCode).toBe(404);
    expect(error.details).toEqual({ scope: "acoes" });
  });
});

describe("ExportService CSV", () => {
  it("gera CSV com BOM, delimitador ; e cabeçalhos das duas seções", () => {
    const file = exportAs([treasury], "tesouro-direto", "csv", {
      "venture-td": treasuryTracking,
    });

    expect(file.contentType).toBe("text/csv; charset=utf-8");
    expect(file.filename).toMatch(/^\d{4}-\d{2}-\d{2}_tesouro-direto\.csv$/);
    expect(file.content.startsWith("\uFEFF")).toBe(true);

    const lines = file.content.slice(1).split("\r\n");

    expect(lines[0]).toContain("section;investment_index;id;name;");
    expect(lines[1]?.startsWith("investment;0;")).toBe(true);
    expect(
      lines.some((line) =>
        line.startsWith("section;investment_index;record_index;"),
      ),
    ).toBe(true);
    expect(lines.some((line) => line.startsWith("record;0;0;"))).toBe(true);
  });

  it("escapa campos com delimitador, aspas e quebra de linha", () => {
    const file = exportAs([treasury], "tesouro-direto", "csv", {
      "venture-td": treasuryTracking,
    });

    expect(file.content).toContain('"nota; com ""aspas"""');
  });
});

describe("ExportService Markdown", () => {
  it("gera relatório com título, seções por investimento e registros", () => {
    const file = exportAs([treasury], "tesouro-direto", "md", {
      "venture-td": treasuryTracking,
    });

    expect(file.contentType).toBe("text/markdown; charset=utf-8");
    expect(file.filename).toMatch(/^\d{4}-\d{2}-\d{2}_tesouro-direto\.md$/);
    expect(file.content).toContain("# Exportação — Tesouro Direto (");
    expect(file.content).toContain("## Tesouro Selic 2027");
    expect(file.content).toContain("### Registros");
    expect(file.content).toContain("R$ 1.000,00");
    expect(file.content).toContain("100000 centavos");
    expect(file.content).toContain("Arquivado: Não");
  });
});
