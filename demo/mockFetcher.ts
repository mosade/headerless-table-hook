import type { DataTableSortState } from 'naive-ui';
import type { TableQuery, TableResult } from 'headerless-table-hook';

export type DemoUser = {
  id: number;
  name: string;
  email: string;
  status: 'enabled' | 'disabled';
  createdAt: string;
};

export type DemoFilters = {
  keyword: string;
  status: DemoUser['status'] | '';
};

export type DemoSortKey = 'name' | 'createdAt';

const USERS: DemoUser[] = Array.from({ length: 57 }, (_, index) => ({
  id: index + 1,
  name: `User ${String(index + 1).padStart(2, '0')}`,
  email: `user${index + 1}@example.com`,
  status: index % 3 === 0 ? 'disabled' : 'enabled',
  createdAt: new Date(Date.UTC(2024, 0, 1 + index)).toISOString().slice(0, 10),
}));

function sortUsers(users: DemoUser[], sort: TableQuery<DemoFilters, DemoSortKey>['sort']): DemoUser[] {
  if (!sort) {
    return users;
  }

  const direction = sort.order === 'asc' ? 1 : -1;

  return [...users].sort((left, right) => {
    const leftValue = left[sort.key];
    const rightValue = right[sort.key];

    if (leftValue === rightValue) {
      return 0;
    }

    return leftValue > rightValue ? direction : -direction;
  });
}

export async function fetchDemoUsers(
  query: TableQuery<DemoFilters, DemoSortKey>,
  context: { signal: AbortSignal },
): Promise<TableResult<DemoUser>> {
  await new Promise<void>((resolve, reject) => {
    const timer = window.setTimeout(resolve, 240);

    context.signal.addEventListener(
      'abort',
      () => {
        window.clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });

  const keyword = query.filters.keyword?.trim().toLowerCase() ?? '';
  const status = query.filters.status ?? '';

  const filteredUsers = USERS.filter((user) => {
    const matchesKeyword =
      keyword.length === 0 ||
      user.name.toLowerCase().includes(keyword) ||
      user.email.toLowerCase().includes(keyword);
    const matchesStatus = status === '' || user.status === status;

    return matchesKeyword && matchesStatus;
  });

  const sortedUsers = sortUsers(filteredUsers, query.sort);
  const start = (query.page - 1) * query.pageSize;
  const end = start + query.pageSize;

  return {
    items: sortedUsers.slice(start, end),
    total: filteredUsers.length,
  };
}

export function mapNaiveSorter(
  sorter: DataTableSortState | DataTableSortState[] | null,
): TableQuery<DemoFilters, DemoSortKey>['sort'] {
  const nextSorter = Array.isArray(sorter) ? sorter[0] ?? null : sorter;

  if (!nextSorter?.columnKey || nextSorter.order === false) {
    return null;
  }

  if (nextSorter.columnKey !== 'name' && nextSorter.columnKey !== 'createdAt') {
    return null;
  }

  return {
    key: nextSorter.columnKey,
    order: nextSorter.order === 'ascend' ? 'asc' : 'desc',
  };
}
