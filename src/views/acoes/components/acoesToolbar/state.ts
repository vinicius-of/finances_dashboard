import { VentureType } from "@/contracts";
import type { IVariableIncomeVenture, IVentureTracking } from "@/contracts";
import { VENTURE_TYPE_LABELS } from "@/src/views/tesouroDireto/ventures";

export type SortDirection = "asc" | "desc";
export type ToolbarSort = "amount" | "totalPrice";

export interface IAcoesToolbarState {
  search: string;
  type?: VentureType;
  sort: ToolbarSort;
  dir: SortDirection;
}

export interface IToolbarOption {
  value: string;
  label: string;
}

export interface IToolbarLinks {
  amountHref: string;
  totalPriceHref: string;
  clearHref: string;
}

export interface IAcoesToolbarView {
  state: IAcoesToolbarState;
  typeOptions: IToolbarOption[];
  links: IToolbarLinks;
  hasActiveFilters: boolean;
}

const DEFAULT_SORT: ToolbarSort = "amount";

const DEFAULT_DIRECTION: Record<ToolbarSort, SortDirection> = {
  amount: "desc",
  totalPrice: "desc",
};

const isSortDirection = (value: string | null): value is SortDirection =>
  value === "asc" || value === "desc";

const isToolbarSort = (value: string | null): value is ToolbarSort =>
  value === "amount" || value === "totalPrice";

const isVentureType = (value: string | null): value is VentureType =>
  value !== null && Object.values(VentureType).includes(value as VentureType);

export const parseToolbarState = (
  params: URLSearchParams,
): IAcoesToolbarState => {
  const rawSort = params.get("sort");
  const sort = isToolbarSort(rawSort) ? rawSort : DEFAULT_SORT;
  const rawDir = params.get("dir");
  const rawType = params.get("type");

  return {
    search: (params.get("search") ?? "").trim(),
    type: isVentureType(rawType) ? rawType : undefined,
    sort,
    dir: isSortDirection(rawDir) ? rawDir : DEFAULT_DIRECTION[sort],
  };
};

const normalizeSearch = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR")
    .trim();

export const filterTrackings = (
  trackings: IVentureTracking[],
  state: IAcoesToolbarState,
): IVentureTracking[] => {
  const search = normalizeSearch(state.search);

  return trackings.filter((tracking) => {
    const { venture } = tracking;

    if (search && !normalizeSearch(venture.name).includes(search)) {
      return false;
    }

    if (state.type && venture.type !== state.type) {
      return false;
    }

    return true;
  });
};

const isVariableIncomeVenture = (
  venture: IVentureTracking["venture"],
): venture is IVariableIncomeVenture => venture.category === "VARIABLE";

const totalPriceOf = (venture: IVentureTracking["venture"]): number =>
  isVariableIncomeVenture(venture) ? venture.totalPrice : 0;

export const sortTrackings = (
  trackings: IVentureTracking[],
  state: IAcoesToolbarState,
): IVentureTracking[] => {
  const compare = (a: IVentureTracking, b: IVentureTracking): number => {
    const difference =
      state.sort === "totalPrice"
        ? totalPriceOf(a.venture) - totalPriceOf(b.venture)
        : a.latestValue - b.latestValue;

    if (difference === 0) {
      return 0;
    }

    return state.dir === "asc" ? difference : -difference;
  };

  return [...trackings].sort(
    (a, b) => (a.archived ? 1 : 0) - (b.archived ? 1 : 0) || compare(a, b),
  );
};

export const applyToolbarState = (
  trackings: IVentureTracking[],
  state: IAcoesToolbarState,
): IVentureTracking[] =>
  sortTrackings(filterTrackings(trackings, state), state);

const sortOptions = (options: IToolbarOption[]): IToolbarOption[] =>
  options.sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));

export const buildTypeOptions = (
  trackings: IVentureTracking[],
): IToolbarOption[] => {
  const values = [
    ...new Set(trackings.map((tracking) => tracking.venture.type)),
  ];

  return sortOptions(
    values.map((value) => ({
      value,
      label: VENTURE_TYPE_LABELS[value],
    })),
  );
};

const toHref = (pathname: string, state: IAcoesToolbarState): string => {
  const params = new URLSearchParams();

  if (state.search) {
    params.set("search", state.search);
  }

  if (state.type) {
    params.set("type", state.type);
  }

  if (state.sort !== DEFAULT_SORT) {
    params.set("sort", state.sort);
  }

  if (state.dir !== DEFAULT_DIRECTION[state.sort]) {
    params.set("dir", state.dir);
  }

  const query = params.toString();

  return query ? `${pathname}?${query}` : pathname;
};

const toggleDirection = (direction: SortDirection): SortDirection =>
  direction === "asc" ? "desc" : "asc";

export const buildToolbarLinks = (
  pathname: string,
  state: IAcoesToolbarState,
): IToolbarLinks => {
  const amountState: IAcoesToolbarState =
    state.sort === "amount"
      ? { ...state, dir: toggleDirection(state.dir) }
      : { ...state, sort: "amount", dir: DEFAULT_DIRECTION.amount };

  const totalPriceState: IAcoesToolbarState =
    state.sort === "totalPrice"
      ? { ...state, dir: toggleDirection(state.dir) }
      : { ...state, sort: "totalPrice", dir: DEFAULT_DIRECTION.totalPrice };

  return {
    amountHref: toHref(pathname, amountState),
    totalPriceHref: toHref(pathname, totalPriceState),
    clearHref: pathname,
  };
};

export const hasActiveFilters = (state: IAcoesToolbarState): boolean =>
  state.search !== "" ||
  state.type !== undefined ||
  state.sort !== DEFAULT_SORT ||
  state.dir !== DEFAULT_DIRECTION[state.sort];

export const toToolbarView = (
  trackings: IVentureTracking[],
  state: IAcoesToolbarState,
  pathname: string,
): IAcoesToolbarView => ({
  state,
  typeOptions: buildTypeOptions(trackings),
  links: buildToolbarLinks(pathname, state),
  hasActiveFilters: hasActiveFilters(state),
});
