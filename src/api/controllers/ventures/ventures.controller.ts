import { JsonHeadersInit } from "@/static";
import { ApiError } from "@/src/errors/ApiError";
import { log } from "@/src/utils/logs";
import type {
  ICreateVentureResponse,
  IVentureWriter,
  IVenturesController,
} from "./ventures.controller.types";
import { toCreateVentureInput } from "./ventures.mappers";
import {
  parseVentureDeletePayload,
  parseVenturePayload,
  readJson,
} from "./ventures.utils";

export class VenturesController implements IVenturesController {
  private readonly writer: IVentureWriter;

  constructor(writer: IVentureWriter) {
    this.writer = writer;
  }

  async create(req: Request): Promise<Response> {
    try {
      const payload = parseVenturePayload(await readJson(req));
      const venture = this.writer.create(toCreateVentureInput(payload));
      const body: ICreateVentureResponse = { venture };

      return Response.json(body, { status: 201, headers: JsonHeadersInit });
    } catch (error) {
      if (error instanceof ApiError) {
        return error.handle();
      }

      throw error;
    }
  }

  async remove(req: Request): Promise<Response> {
    try {
      const payload = parseVentureDeletePayload(await readJson(req));
      const softDelete = this.writer.softDelete;

      if (!softDelete) {
        throw new ApiError(500, "Comandos de escrita indisponíveis");
      }

      const venture = softDelete.call(this.writer, payload.ventureId);

      return Response.json(
        { venture },
        { status: 200, headers: JsonHeadersInit },
      );
    } catch (error) {
      if (error instanceof ApiError) {
        log.error("Falha em DELETE /api/ventures", {
          method: "DELETE",
          status: error.statusCode,
          message: error.message,
          details: error.details,
        });

        return error.handle();
      }

      log.error("Erro inesperado em DELETE /api/ventures", {
        method: "DELETE",
        message: error instanceof Error ? error.message : String(error),
      });

      throw error;
    }
  }
}
