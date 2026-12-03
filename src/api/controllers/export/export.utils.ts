import { isExportScope } from "@/src/api/services/export/export.scopes";
import type { ExportScope } from "@/src/api/services/export/export.types";
import { ApiError } from "@/src/errors/ApiError";

export const parseExportScope = (value: string | null): ExportScope => {
  if (!isExportScope(value)) {
    throw new ApiError(400, "scope inválido", {
      field: "scope",
      rule: "enum",
    });
  }

  return value;
};
