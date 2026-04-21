import { createInjectionState } from '@vueuse/core';
import { computed, inject, onScopeDispose, provide, ref, shallowRef, watch, } from 'vue';
const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 10;
function clampPositiveInteger(value, fallback) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        return fallback;
    }
    const normalizedValue = Math.trunc(value);
    if (normalizedValue <= 0) {
        return fallback;
    }
    return normalizedValue;
}
function cloneFilters(filters) {
    return filters ? { ...filters } : {};
}
function cloneSort(sort) {
    return sort ? { ...sort } : null;
}
function isAbortError(error) {
    return error instanceof Error && error.name === 'AbortError';
}
export function useRemoteTable(options) {
    const { fetcher, initialQuery, beforeFetch, autoFetch = true, immediate = true, resetPageOnFilterChange = true, resetPageOnSortChange = true, } = options;
    const initialPage = clampPositiveInteger(initialQuery?.page, DEFAULT_PAGE);
    const initialPageSize = clampPositiveInteger(initialQuery?.pageSize, DEFAULT_PAGE_SIZE);
    const initialFilters = cloneFilters(initialQuery?.filters);
    const initialSort = cloneSort(initialQuery?.sort);
    const items = shallowRef([]);
    const total = ref(0);
    const page = ref(initialPage);
    const pageSize = ref(initialPageSize);
    const filters = shallowRef(initialFilters);
    const sort = shallowRef(initialSort);
    const error = ref(null);
    const isLoading = ref(false);
    const query = computed(() => ({
        page: page.value,
        pageSize: pageSize.value,
        filters: cloneFilters(filters.value),
        sort: cloneSort(sort.value),
    }));
    const isEmpty = computed(() => !isLoading.value && total.value === 0 && items.value.length === 0);
    let latestRequestId = 0;
    let activeController = null;
    let suspendAutoFetch = false;
    const createSnapshot = () => ({
        page: page.value,
        pageSize: pageSize.value,
        filters: cloneFilters(filters.value),
        sort: cloneSort(sort.value),
    });
    const fetch = async () => {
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
        }
        catch (caughtError) {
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
        }
        catch (caughtError) {
            if (requestId !== latestRequestId || isAbortError(caughtError)) {
                return undefined;
            }
            error.value = caughtError;
            throw caughtError;
        }
        finally {
            if (requestId === latestRequestId) {
                isLoading.value = false;
            }
        }
    };
    const refresh = async () => fetch();
    const setPage = (nextPage) => {
        page.value = clampPositiveInteger(nextPage, DEFAULT_PAGE);
    };
    const setPageSize = (nextPageSize) => {
        pageSize.value = clampPositiveInteger(nextPageSize, DEFAULT_PAGE_SIZE);
        page.value = DEFAULT_PAGE;
    };
    const setFilters = (nextFilters) => {
        filters.value = cloneFilters(nextFilters);
        if (resetPageOnFilterChange) {
            page.value = DEFAULT_PAGE;
        }
    };
    const patchFilters = (nextFilters) => {
        filters.value = {
            ...filters.value,
            ...nextFilters,
        };
        if (resetPageOnFilterChange) {
            page.value = DEFAULT_PAGE;
        }
    };
    const setSort = (nextSort) => {
        sort.value = cloneSort(nextSort);
        if (resetPageOnSortChange) {
            page.value = DEFAULT_PAGE;
        }
    };
    const reset = async () => {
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
        watch(query, () => {
            if (suspendAutoFetch) {
                return;
            }
            void fetch().catch(() => undefined);
        }, {
            deep: true,
            flush: 'post',
            immediate,
        });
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
export function createRemoteTableInjectionKey(description = 'remote-table') {
    return Symbol(description);
}
export function provideRemoteTable(options, key) {
    const table = useRemoteTable(options);
    provide(key, table);
    return table;
}
export function provideRemoteTableState(table, key) {
    provide(key, table);
    return table;
}
export function useInjectedRemoteTable(key) {
    const table = inject(key, null);
    if (!table) {
        throw new Error('Missing remote table provider. Call provideRemoteTable() in an ancestor component first.');
    }
    return table;
}
export function createRemoteTableInjectionState() {
    const [useProvidedRemoteTable, useOptionalInjectedRemoteTable] = createInjectionState((options) => useRemoteTable(options));
    const useRequiredInjectedRemoteTable = () => {
        const table = useOptionalInjectedRemoteTable();
        if (!table) {
            throw new Error('Missing remote table provider. Call the provider function returned by createRemoteTableInjectionState() in an ancestor component first.');
        }
        return table;
    };
    return [useProvidedRemoteTable, useRequiredInjectedRemoteTable];
}
