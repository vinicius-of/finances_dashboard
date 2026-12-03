import type { IndexerType, VentureType } from "@/contracts";
import type {
  ICreateVentureInput,
  Venture,
} from "@/src/api/services/ventures/ventures.types";

export interface ICreateVenturePayload {
  name: string;
  internalCode?: string;
  type: VentureType;
  boughtAt: string;
  expiresIn?: string;
  initialValue?: number;
  indexer?: IndexerType;
  rate?: number;
  source?: string;
  quantity?: number;
  unitPrice?: number;
}

export interface IParsedVenturePayload {
  name: string;
  internalCode?: string;
  type: VentureType;
  boughtAt: Date;
  expiresIn?: Date;
  initialValue?: number;
  indexer?: IndexerType;
  rate?: number;
  source?: string;
  quantity?: number;
  unitPrice?: number;
}

export interface ICreateVentureResponse {
  venture: Venture;
}

export interface IDeleteVenturePayload {
  ventureId: string;
}

export interface IParsedVentureDeletePayload {
  ventureId: string;
}

export interface IVentureWriter {
  create(data: ICreateVentureInput): Venture;
  softDelete?(id: string): Venture;
}

export interface IVenturesController {
  create(req: Request): Promise<Response>;
  remove(req: Request): Promise<Response>;
}
