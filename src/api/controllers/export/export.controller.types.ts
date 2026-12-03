import type {
  ExportServiceInput,
  IExportFile,
} from "@/src/api/services/export/export.types";

export interface IExportRunner {
  execute(input: ExportServiceInput): IExportFile;
}

export interface IExportController {
  json(req: Request): Promise<Response>;
  csv(req: Request): Promise<Response>;
  md(req: Request): Promise<Response>;
}
