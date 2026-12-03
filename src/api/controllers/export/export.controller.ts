import type { ExportFormat } from "@/src/api/services/export/export.types";
import { ApiError } from "@/src/errors/ApiError";
import { log } from "@/src/utils/logs";
import type {
  IExportController,
  IExportRunner,
} from "./export.controller.types";
import { parseExportScope } from "./export.utils";

export class ExportController implements IExportController {
  private readonly runner: IExportRunner;

  constructor(runner: IExportRunner) {
    this.runner = runner;
  }

  json(req: Request): Promise<Response> {
    return this.download(req, "json");
  }

  csv(req: Request): Promise<Response> {
    return this.download(req, "csv");
  }

  md(req: Request): Promise<Response> {
    return this.download(req, "md");
  }

  private async download(
    req: Request,
    format: ExportFormat,
  ): Promise<Response> {
    try {
      const scope = parseExportScope(
        new URL(req.url).searchParams.get("scope"),
      );
      const file = this.runner.execute({
        action: "download",
        scope,
        format,
      });

      return new Response(file.content, {
        status: 200,
        headers: {
          "Content-Type": file.contentType,
          "Content-Disposition": `attachment; filename="${file.filename}"`,
        },
      });
    } catch (error) {
      if (error instanceof ApiError) {
        log.error(`Falha em GET /api/export/${format}`, {
          method: "GET",
          status: error.statusCode,
          message: error.message,
          details: error.details,
        });

        return error.handle();
      }

      log.error(`Erro inesperado em GET /api/export/${format}`, {
        method: "GET",
        message: error instanceof Error ? error.message : String(error),
      });

      throw error;
    }
  }
}
