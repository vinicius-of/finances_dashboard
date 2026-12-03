import { describe, expect, it } from "bun:test";
import { VentureType } from "@/contracts";
import type { IVariableIncomeVenture, IVentureTracking } from "@/contracts";
import {
  buildTypeOptions,
  filterTrackings,
  hasActiveFilters,
  parseToolbarState,
  sortTrackings,
} from "./state";
import type { IAcoesToolbarState } from "./state";

const makeVariable = (options: {
  id: string;
  name?: string;
  type?: VentureType;
  totalPrice?: number;
  amount?: number;
  archived?: boolean;
}): IVentureTracking => {
  const venture: IVariableIncomeVenture = {
    id: options.id,
    name: options.name ?? options.id,
    category: "VARIABLE",
    type: options.type ?? VentureType.STOCK,
    initialValue: 1_000,
    boughtAt: new Date("2024-01-01"),
    quantity: 10,
    unitPrice: 100,
    totalPrice: options.totalPrice ?? 1_000,
    createdAt: new Date("2024-01-01T12:00:00.000Z"),
    updatedAt: new Date("2026-01-01T12:00:00.000Z"),
  };

  return {
    venture,
    snapshots: [],
    latestValue: options.amount ?? 0,
    totalProfitabilityPercentage: 0,
    archived: options.archived ?? false,
  };
};

const defaultState: IAcoesToolbarState = {
  search: "",
  type: undefined,
  sort: "amount",
  dir: "desc",
};

const ids = (trackings: IVentureTracking[]): string[] =>
  trackings.map((tracking) => tracking.venture.id);

describe("filterTrackings", () => {
  it("filtra pela busca de nome ignorando acentos e caixa", () => {
    const acao = makeVariable({ id: "acao", name: "Petrobras" });
    const fii = makeVariable({ id: "fii", name: "Fundo Imobiliário" });

    const result = filterTrackings([acao, fii], {
      ...defaultState,
      search: "fundo imobiliario",
    });

    expect(ids(result)).toEqual(["fii"]);
  });

  it("filtra pelo tipo informado", () => {
    const stock = makeVariable({ id: "stock", type: VentureType.STOCK });
    const fii = makeVariable({ id: "fii", type: VentureType.FII });

    const result = filterTrackings([stock, fii], {
      ...defaultState,
      type: VentureType.FII,
    });

    expect(ids(result)).toEqual(["fii"]);
  });

  it("combina busca e tipo", () => {
    const first = makeVariable({
      id: "a",
      name: "Alfa",
      type: VentureType.STOCK,
    });
    const second = makeVariable({
      id: "b",
      name: "Alfa FII",
      type: VentureType.FII,
    });
    const third = makeVariable({
      id: "c",
      name: "Beta",
      type: VentureType.FII,
    });

    const result = filterTrackings([first, second, third], {
      ...defaultState,
      search: "alfa",
      type: VentureType.FII,
    });

    expect(ids(result)).toEqual(["b"]);
  });
});

describe("sortTrackings", () => {
  it("ordena por preço total decrescente", () => {
    const low = makeVariable({ id: "low", totalPrice: 100 });
    const high = makeVariable({ id: "high", totalPrice: 500 });
    const mid = makeVariable({ id: "mid", totalPrice: 300 });

    const result = sortTrackings([low, high, mid], {
      ...defaultState,
      sort: "totalPrice",
      dir: "desc",
    });

    expect(ids(result)).toEqual(["high", "mid", "low"]);
  });

  it("ordena por preço total crescente", () => {
    const low = makeVariable({ id: "low", totalPrice: 100 });
    const high = makeVariable({ id: "high", totalPrice: 500 });

    const result = sortTrackings([high, low], {
      ...defaultState,
      sort: "totalPrice",
      dir: "asc",
    });

    expect(ids(result)).toEqual(["low", "high"]);
  });

  it("ordena por montante decrescente", () => {
    const low = makeVariable({ id: "low", amount: 100 });
    const high = makeVariable({ id: "high", amount: 900 });

    const result = sortTrackings([low, high], defaultState);

    expect(ids(result)).toEqual(["high", "low"]);
  });

  it("coloca investimentos arquivados ao final", () => {
    const archived = makeVariable({
      id: "archived",
      totalPrice: 9_999,
      archived: true,
    });
    const active = makeVariable({ id: "active", totalPrice: 100 });

    const result = sortTrackings([archived, active], {
      ...defaultState,
      sort: "totalPrice",
      dir: "desc",
    });

    expect(ids(result)).toEqual(["active", "archived"]);
  });
});

describe("parseToolbarState", () => {
  it("usa os padrões quando não há parâmetros", () => {
    expect(parseToolbarState(new URLSearchParams())).toEqual(defaultState);
  });

  it("lê busca, tipo, ordenação e direção", () => {
    const params = new URLSearchParams({
      search: "  petro  ",
      type: VentureType.FII,
      sort: "totalPrice",
      dir: "asc",
    });

    expect(parseToolbarState(params)).toEqual({
      search: "petro",
      type: VentureType.FII,
      sort: "totalPrice",
      dir: "asc",
    });
  });

  it("ignora valores inválidos", () => {
    const params = new URLSearchParams({ type: "INVALIDO", dir: "lado" });

    expect(parseToolbarState(params)).toEqual(defaultState);
  });
});

describe("buildTypeOptions", () => {
  it("lista os tipos distintos ordenados por rótulo", () => {
    const trackings = [
      makeVariable({ id: "a", type: VentureType.STOCK }),
      makeVariable({ id: "b", type: VentureType.FII }),
      makeVariable({ id: "c", type: VentureType.STOCK }),
    ];

    expect(buildTypeOptions(trackings)).toEqual([
      { value: VentureType.STOCK, label: "Ações" },
      { value: VentureType.FII, label: "FII" },
    ]);
  });
});

describe("hasActiveFilters", () => {
  it("é falso no estado padrão", () => {
    expect(hasActiveFilters(defaultState)).toBe(false);
  });

  it("é verdadeiro com busca, tipo ou ordenação diferente", () => {
    expect(hasActiveFilters({ ...defaultState, search: "x" })).toBe(true);
    expect(hasActiveFilters({ ...defaultState, type: VentureType.FII })).toBe(
      true,
    );
    expect(hasActiveFilters({ ...defaultState, sort: "totalPrice" })).toBe(true);
  });
});
