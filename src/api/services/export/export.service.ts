import { toDateOnly } from "@/src/api/services/mappers";
import { ApiError } from "@/src/errors/ApiError";
import type { IService } from "@/src/api/services/services.types";
import type {
  ExportFormat,
  ExportServiceDependencies,
  ExportServiceInput,
  ExportServiceOutput,
  IExportInvestment,
  IExportVenturesReader,
  IExportSnapshotsReader,
} from "./export.types";
import { toExportCsv } from "./export.csv";
import { toExportJson } from "./export.json";
import { toExportMarkdown } from "./export.markdown";
import { toExportInvestment } from "./export.mappers";
import { EXPORT_SCOPES } from "./export.scopes";

const CONTENT_TYPES: Record<ExportFormat, string> = {
  json: "application/json",
  csv: "text/csv; charset=utf-8",
  md: "text/markdown; charset=utf-8",
};

export class ExportService implements IService<
  ExportServiceInput,
  ExportServiceOutput
> {
  private readonly venturesService: IExportVenturesReader;
  private readonly snapshotsService: IExportSnapshotsReader;

  constructor({
    venturesService,
    snapshotsService,
  }: ExportServiceDependencies) {
    this.venturesService = venturesService;
    this.snapshotsService = snapshotsService;
  }

  execute(input: ExportServiceInput): ExportServiceOutput {
    return this.download(input.scope, input.format);
  }

  private download(scope: ExportServiceInput["scope"], format: ExportFormat) {
    const config = EXPORT_SCOPES[scope];

    if (!config) {
      throw new ApiError(400, "scope inválido", {
        field: "scope",
        rule: "enum",
      });
    }

    const ventures = this.venturesService
      .getAllIncludingArchived()
      .filter(config.matches);

    if (ventures.length === 0) {
      throw new ApiError(404, "Sem investimentos para exportar", { scope });
    }

    const investments = ventures.map((venture) =>
      toExportInvestment(this.snapshotsService.tracking(venture.id)),
    );
    const exportedAt = new Date();
    const date = toDateOnly(exportedAt);

    return {
      filename: `${date}_${scope}.${format}`,
      contentType: CONTENT_TYPES[format],
      content: this.render(investments, {
        scope,
        format,
        date,
        exportedAt,
        label: config.label,
      }),
    };
  }

  private render(
    investments: IExportInvestment[],
    context: {
      scope: ExportServiceInput["scope"];
      format: ExportFormat;
      date: string;
      exportedAt: Date;
      label: string;
    },
  ): string {
    if (context.format === "json") {
      return toExportJson({
        exportedAt: context.exportedAt.toISOString(),
        scope: context.scope,
        investments,
      });
    }

    if (context.format === "csv") {
      return toExportCsv(investments);
    }

    return toExportMarkdown(investments, {
      label: context.label,
      date: context.date,
    });
  }
}
