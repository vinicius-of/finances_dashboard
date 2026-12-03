import type { IExportJsonDocument } from "./export.types";

export const toExportJson = (document: IExportJsonDocument): string =>
  JSON.stringify(document, null, 2);
