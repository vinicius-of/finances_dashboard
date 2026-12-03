import { describe, expect, it, spyOn } from "bun:test";
import { ApiError } from "@/src/errors/ApiError";
import { ExportController } from "./export.controller";
import type { IExportRunner } from "./export.controller.types";

interface IErrorBody {
  error: boolean;
  statusCode: number;
  message: string;
  details?: Record<string, unknown>;
}

const file = {
  filename: "2026-11-18_tesouro-direto.json",
  contentType: "application/json",
  content: '{"scope":"tesouro-direto","investments":[]}',
};

const createRunner = () => {
  const calls: { scope: string; format: string }[] = [];
  const runner: IExportRunner = {
    execute: (input) => {
      calls.push({ scope: input.scope, format: input.format });

      return file;
    },
  };

  return { runner, calls };
};

const request = (path: string, query?: string) =>
  new Request(
    `http://localhost${path}${query === undefined ? "" : `?scope=${query}`}`,
  );

describe("ExportController", () => {
  it("json responde 200 com Content-Disposition e conteúdo", async () => {
    const { runner, calls } = createRunner();
    const controller = new ExportController(runner);
    const response = await controller.json(
      request("/api/export/json", "tesouro-direto"),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("application/json");
    expect(response.headers.get("content-disposition")).toBe(
      'attachment; filename="2026-11-18_tesouro-direto.json"',
    );
    expect(await response.text()).toBe(file.content);
    expect(calls).toEqual([{ scope: "tesouro-direto", format: "json" }]);
  });

  it("csv e md delegam o formato correspondente", async () => {
    const { runner, calls } = createRunner();
    const controller = new ExportController(runner);

    await controller.csv(request("/api/export/csv", "tesouro-direto"));
    await controller.md(request("/api/export/md", "tesouro-direto"));

    expect(calls).toEqual([
      { scope: "tesouro-direto", format: "csv" },
      { scope: "tesouro-direto", format: "md" },
    ]);
  });

  it("retorna 400 quando o service rejeita o escopo", async () => {
    const controller = new ExportController({
      execute: () => {
        throw new ApiError(400, "scope inválido", {
          field: "scope",
          rule: "enum",
        });
      },
    });
    const response = await controller.json(request("/api/export/json", "x"));
    const body = (await response.json()) as IErrorBody;

    expect(response.status).toBe(400);
    expect(body.details).toEqual({ field: "scope", rule: "enum" });
  });

  it("propaga 404 e registra log de manutenção", async () => {
    const errorSpy = spyOn(console, "error").mockImplementation(() => {});

    try {
      const controller = new ExportController({
        execute: () => {
          throw new ApiError(404, "Sem investimentos para exportar", {
            scope: "acoes",
          });
        },
      });
      const response = await controller.json(
        request("/api/export/json", "acoes"),
      );
      const body = (await response.json()) as IErrorBody;
      const logged = errorSpy.mock.calls.flat().join(" ");

      expect(response.status).toBe(404);
      expect(body.message).toBe("Sem investimentos para exportar");
      expect(logged).toContain("acoes");
      expect(logged).toContain("404");
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("registra log e repropaga erro inesperado", async () => {
    const errorSpy = spyOn(console, "error").mockImplementation(() => {});

    try {
      const controller = new ExportController({
        execute: () => {
          throw new Error("boom");
        },
      });

      await expect(
        controller.json(request("/api/export/json", "tesouro-direto")),
      ).rejects.toThrow("boom");
      expect(errorSpy).toHaveBeenCalled();
    } finally {
      errorSpy.mockRestore();
    }
  });
});
