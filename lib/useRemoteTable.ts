import { createInjectionState } from '@vueuse/core';
import {
  computed,
  inject,
  onScopeDispose,
  provide,
  ref,
  shallowRef,
  watch,
  type ComputedRef,
  type InjectionKey,
  type Ref,
  type ShallowRef,
} from 'vue';

export type TableSortOrder = 'asc' | 'desc';

export type TableSort<TKey extends PropertyKey = string> = {
  key: TKey;
  order: TableSortOrder;
} | null;

export type TableFilters = Record<string, unknown>;

export type TableQuery<
  TFilters extends TableFilters = TableFilters,
  TSortKey extends PropertyKey = string,
> = {
  page: number;
  pageSize: number;
  filters: Partial<TFilters>;
  sort: TableSort<TSortKey>;
};

export type TableResult<TItem> = {
  items: TItem[];
  total: number;
};

export type TableFetchContext = {
  signal: AbortSignal;
};

export type UseRemoteTableOptions<
  TItem,
  TFilters extends TableFilters = TableFilters,
  TSortKey extends PropertyKey = string,
> = {
  fetcher: (
    query: TableQuery<TFilters, TSortKey>,
    context: TableFetchContext,
  ) => Promise<TableResult<TItem>>;
  initialQuery?: Partial<TableQuery<TFilters, TSortKey>>;
  beforeFetch?: (
    query: TableQuery<TFilters, TSortKey>,
  ) =>
    | TableQuery<TFilters, TSortKey>
    | false
    | Promise<TableQuery<TFilters, TSortKey> | false>;
  autoFetch?: boolean;
  immediate?: boolean;
  resetPageOnFilterChange?: boolean;
  resetPageOnSortChange?: boolean;
};

export type UseRemoteTableReturn<
  TItem,
  TFilters extends TableFilters = TableFilters,
  TSortKey extends PropertyKey = string,
> = {
  items: ShallowRef<TItem[]>;
  total: Ref<number>;
  page: Ref<number>;
  pageSize: Ref<number>;
  filters: ShallowRef<Partial<TFilters>>;
  sort: ShallowRef<TableSort<TSortKey>>;
  error: Ref<unknown>;
  isLoading: Ref<boolean>;
  isEmpty: ComputedRef<boolean>;
  query: ComputedRef<TableQuery<TFilters, TSortKey>>;
  fetch: () => Promise<TableResult<TItem> | undefined>;
  refresh: () => Promise<TableResult<TItem> | undefined>;
  reset: () => Promise<TableResult<TItem> | undefined>;
  setPage: (nextPage: number) => void;
  setPageSize: (nextPageSize: number) => void;
  setFilters: (nextFilters: Partial<TFilters>) => void;
  patchFilters: (nextFilters: Partial<TFilters>) => void;
  setSort: (nextSort: TableSort<TSortKey>) => void;
};

export type RemoteTableInjectionKey<
  TItem,
  TFilters extends TableFilters = TableFilters,
  TSortKey extends PropertyKey = string,
> = InjectionKey<UseRemoteTableReturn<TItem, TFilters, TSortKey>>;

export type RemoteTableInjectionStateFactory<
  TItem,
  TFilters extends TableFilters = TableFilters,
  TSortKey extends PropertyKey = string,
> = readonly [
  (options: UseRemoteTableOptions<TItem, TFilters, TSortKey>) => UseRemoteTableReturn<TItem, TFilters, TSortKey>,
  () => UseRemoteTableReturn<TItem, TFilters, TSortKey>,
];

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;

function clampPositiveInteger(value: number | undefined, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }

  const normalizedValue = Math.trunc(value);

  if (normalizedValue <= 0) {
    return fallback;
  }

  return normalizedValue;
}

function cloneFilters<TFilters extends TableFilters>(
  filters: Partial<TFilters> | undefined,
): Partial<TFilters> {
  return filters ? { ...filters } : {};
}

function cloneSort<TSortKey extends PropertyKey>(
  sort: TableSort<TSortKey> | undefined,
): TableSort<TSortKey> {
  return sort ? { ...sort } : null;
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

export function useRemoteTable<
  TItem,
  TFilters extends TableFilters = TableFilters,
  TSortKey extends PropertyKey = string,
>( 
  options: UseRemoteTableOptions<TItem, TFilters, TSortKey>,
): UseRemoteTableReturn<TItem, TFilters, TSortKey> {
  const {
    fetcher,
    initialQuery,
    beforeFetch,
    autoFetch = true,
    immediate = true,
    resetPageOnFilterChange = true,
    resetPageOnSortChange = true,
  } = options;

  const initialPage = clampPositiveInteger(initialQuery?.page, DEFAULT_PAGE);
  const initialPageSize = clampPositiveInteger(initialQuery?.pageSize, DEFAULT_PAGE_SIZE);
  const initialFilters = cloneFilters(initialQuery?.filters);
  const initialSort = cloneSort(initialQuery?.sort);

  const items = shallowRef<TItem[]>([]);
  const total = ref(0);
  const page = ref(initialPage);
  const pageSize = ref(initialPageSize);
  const filters = shallowRef<Partial<TFilters>>(initialFilters);
  const sort = shallowRef<TableSort<TSortKey>>(initialSort);
  const error = ref<unknown>(null);
  const isLoading = ref(false);

  const query = computed<TableQuery<TFilters, TSortKey>>(() => ({
    page: page.value,
    pageSize: pageSize.value,
    filters: cloneFilters(filters.value),
    sort: cloneSort(sort.value),
  }));

  const isEmpty = computed(() => !isLoading.value && total.value === 0 && items.value.length === 0);

  let latestRequestId = 0;
  let activeController: AbortController | null = null;
  let suspendAutoFetch = false;

  const createSnapshot = (): TableQuery<TFilters, TSortKey> => ({
    page: page.value,
    pageSize: pageSize.value,
    filters: cloneFilters(filters.value),
    sort: cloneSort(sort.value),
  });

  const fetch = async (): Promise<TableResult<TItem> | undefined> => {
    latestRequestId += 1;
    const requestId = latestRequestId;

    const snapshot = createSnapshot();

    isLoading.value = true;
    error.value = null;

    let nextQuery = snapshot;

    try {
      if (beforeFetch) {
        const resolvedQuery = await beforeFetch(snapshot);

        if (requestId !== latestRequestId) {
          return undefined;
        }

        if (resolvedQuery === false) {
          if (activeController) {
            activeController.abort();
            activeController = null;
          }

          return undefined;
        }

        nextQuery = resolvedQuery;
      }
    } catch (caughtError) {
      if (requestId !== latestRequestId || isAbortError(caughtError)) {
        return undefined;
      }

      error.value = caughtError;
      throw caughtError;
    }

    if (activeController) {
      activeController.abort();
    }

    const controller = new AbortController();
    activeController = controller;

    try {
      const result = await fetcher(nextQuery, { signal: controller.signal });

      if (requestId !== latestRequestId) {
        return undefined;
      }

      items.value = result.items;
      total.value = clampPositiveInteger(result.total, 0);

      return result;
    } catch (caughtError) {
      if (requestId !== latestRequestId || isAbortError(caughtError)) {
        return undefined;
      }

      error.value = caughtError;
      throw caughtError;
    } finally {
      if (requestId === latestRequestId) {
        isLoading.value = false;
      }
    }
  };

  const refresh = async (): Promise<TableResult<TItem> | undefined> => fetch();

  const setPage = (nextPage: number): void => {
    page.value = clampPositiveInteger(nextPage, DEFAULT_PAGE);
  };

  const setPageSize = (nextPageSize: number): void => {
    pageSize.value = clampPositiveInteger(nextPageSize, DEFAULT_PAGE_SIZE);
    page.value = DEFAULT_PAGE;
  };

  const setFilters = (nextFilters: Partial<TFilters>): void => {
    filters.value = cloneFilters(nextFilters);

    if (resetPageOnFilterChange) {
      page.value = DEFAULT_PAGE;
    }
  };

  const patchFilters = (nextFilters: Partial<TFilters>): void => {
    filters.value = {
      ...filters.value,
      ...nextFilters,
    };

    if (resetPageOnFilterChange) {
      page.value = DEFAULT_PAGE;
    }
  };

  const setSort = (nextSort: TableSort<TSortKey>): void => {
    sort.value = cloneSort(nextSort);

    if (resetPageOnSortChange) {
      page.value = DEFAULT_PAGE;
    }
  };

  const reset = async (): Promise<TableResult<TItem> | undefined> => {
    suspendAutoFetch = true;
    page.value = initialPage;
    pageSize.value = initialPageSize;
    filters.value = cloneFilters(initialFilters);
    sort.value = cloneSort(initialSort);
    suspendAutoFetch = false;

    if (!autoFetch) {
      return undefined;
    }

    return fetch();
  };

  if (autoFetch) {
    watch(
      query,
      () => {
        if (suspendAutoFetch) {
          return;
        }

        void fetch().catch(() => undefined);
      },
      {
        deep: true,
        flush: 'post',
        immediate,
      },
    );
  }

  onScopeDispose(() => {
    if (activeController) {
      activeController.abort();
    }
  });

  return {
    items,
    total,
    page,
    pageSize,
    filters,
    sort,
    error,
    isLoading,
    isEmpty,
    query,
    fetch,
    refresh,
    reset,
    setPage,
    setPageSize,
    setFilters,
    patchFilters,
    setSort,
  };
}

export function createRemoteTableInjectionKey<
  TItem,
  TFilters extends TableFilters = TableFilters,
  TSortKey extends PropertyKey = string,
>(description = 'remote-table'): RemoteTableInjectionKey<TItem, TFilters, TSortKey> {
  return Symbol(description) as RemoteTableInjectionKey<TItem, TFilters, TSortKey>;
}

export function provideRemoteTable<
  TItem,
  TFilters extends TableFilters = TableFilters,
  TSortKey extends PropertyKey = string,
>(
  options: UseRemoteTableOptions<TItem, TFilters, TSortKey>,
  key: RemoteTableInjectionKey<TItem, TFilters, TSortKey>,
): UseRemoteTableReturn<TItem, TFilters, TSortKey> {
  const table = useRemoteTable(options);
  provide(key, table);

  return table;
}

export function provideRemoteTableState<
  TItem,
  TFilters extends TableFilters = TableFilters,
  TSortKey extends PropertyKey = string,
>(
  table: UseRemoteTableReturn<TItem, TFilters, TSortKey>,
  key: RemoteTableInjectionKey<TItem, TFilters, TSortKey>,
): UseRemoteTableReturn<TItem, TFilters, TSortKey> {
  provide(key, table);

  return table;
}

export function useInjectedRemoteTable<
  TItem,
  TFilters extends TableFilters = TableFilters,
  TSortKey extends PropertyKey = string,
>( 
  key: RemoteTableInjectionKey<TItem, TFilters, TSortKey>,
): UseRemoteTableReturn<TItem, TFilters, TSortKey> {
  const table = inject(key, null);

  if (!table) {
    throw new Error('Missing remote table provider. Call provideRemoteTable() in an ancestor component first.');
  }

  return table;
}

export function createRemoteTableInjectionState<
  TItem,
  TFilters extends TableFilters = TableFilters,
  TSortKey extends PropertyKey = string,
>(): RemoteTableInjectionStateFactory<TItem, TFilters, TSortKey> {
  const [useProvidedRemoteTable, useOptionalInjectedRemoteTable] = createInjectionState(
    (options: UseRemoteTableOptions<TItem, TFilters, TSortKey>) => useRemoteTable(options),
  );

  const useRequiredInjectedRemoteTable = (): UseRemoteTableReturn<TItem, TFilters, TSortKey> => {
    const table = useOptionalInjectedRemoteTable();

    if (!table) {
      throw new Error(
        'Missing remote table provider. Call the provider function returned by createRemoteTableInjectionState() in an ancestor component first.',
      );
    }

    return table;
  };

  return [useProvidedRemoteTable, useRequiredInjectedRemoteTable] as const;
}
