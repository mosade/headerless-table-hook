import {
  createRemoteTableInjectionState,
  type UseRemoteTableOptions,
} from 'headerless-table-hook';
import { fetchDemoUsers, type DemoFilters, type DemoSortKey, type DemoUser } from './mockFetcher';

export const [provideDemoTable, useDemoTable] = createRemoteTableInjectionState<
  DemoUser,
  DemoFilters,
  DemoSortKey
>();

export const demoTableOptions: UseRemoteTableOptions<DemoUser, DemoFilters, DemoSortKey> = {
  initialQuery: {
    page: 1,
    pageSize: 8,
    filters: {
      keyword: '',
      status: '',
    },
    sort: null,
  },
  fetcher: fetchDemoUsers,
};
