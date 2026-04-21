import { type ComputedRef, type InjectionKey, type Ref, type ShallowRef } from 'vue';
export type TableSortOrder = 'asc' | 'desc';
export type TableSort<TKey extends PropertyKey = string> = {
    key: TKey;
    order: TableSortOrder;
} | null;
export type TableFilters = Record<string, unknown>;
export type TableQuery<TFilters extends TableFilters = TableFilters, TSortKey extends PropertyKey = string> = {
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
export type UseRemoteTableOptions<TItem, TFilters extends TableFilters = TableFilters, TSortKey extends PropertyKey = string> = {
    fetcher: (query: TableQuery<TFilters, TSortKey>, context: TableFetchContext) => Promise<TableResult<TItem>>;
    initialQuery?: Partial<TableQuery<TFilters, TSortKey>>;
    beforeFetch?: (query: TableQuery<TFilters, TSortKey>) => TableQuery<TFilters, TSortKey> | false | Promise<TableQuery<TFilters, TSortKey> | false>;
    autoFetch?: boolean;
    immediate?: boolean;
    resetPageOnFilterChange?: boolean;
    resetPageOnSortChange?: boolean;
};
export type UseRemoteTableReturn<TItem, TFilters extends TableFilters = TableFilters, TSortKey extends PropertyKey = string> = {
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
export type RemoteTableInjectionKey<TItem, TFilters extends TableFilters = TableFilters, TSortKey extends PropertyKey = string> = InjectionKey<UseRemoteTableReturn<TItem, TFilters, TSortKey>>;
export type RemoteTableInjectionStateFactory<TItem, TFilters extends TableFilters = TableFilters, TSortKey extends PropertyKey = string> = readonly [
    (options: UseRemoteTableOptions<TItem, TFilters, TSortKey>) => UseRemoteTableReturn<TItem, TFilters, TSortKey>,
    () => UseRemoteTableReturn<TItem, TFilters, TSortKey>
];
export declare function useRemoteTable<TItem, TFilters extends TableFilters = TableFilters, TSortKey extends PropertyKey = string>(options: UseRemoteTableOptions<TItem, TFilters, TSortKey>): UseRemoteTableReturn<TItem, TFilters, TSortKey>;
export declare function createRemoteTableInjectionKey<TItem, TFilters extends TableFilters = TableFilters, TSortKey extends PropertyKey = string>(description?: string): RemoteTableInjectionKey<TItem, TFilters, TSortKey>;
export declare function provideRemoteTable<TItem, TFilters extends TableFilters = TableFilters, TSortKey extends PropertyKey = string>(options: UseRemoteTableOptions<TItem, TFilters, TSortKey>, key: RemoteTableInjectionKey<TItem, TFilters, TSortKey>): UseRemoteTableReturn<TItem, TFilters, TSortKey>;
export declare function provideRemoteTableState<TItem, TFilters extends TableFilters = TableFilters, TSortKey extends PropertyKey = string>(table: UseRemoteTableReturn<TItem, TFilters, TSortKey>, key: RemoteTableInjectionKey<TItem, TFilters, TSortKey>): UseRemoteTableReturn<TItem, TFilters, TSortKey>;
export declare function useInjectedRemoteTable<TItem, TFilters extends TableFilters = TableFilters, TSortKey extends PropertyKey = string>(key: RemoteTableInjectionKey<TItem, TFilters, TSortKey>): UseRemoteTableReturn<TItem, TFilters, TSortKey>;
export declare function createRemoteTableInjectionState<TItem, TFilters extends TableFilters = TableFilters, TSortKey extends PropertyKey = string>(): RemoteTableInjectionStateFactory<TItem, TFilters, TSortKey>;
