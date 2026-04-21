# `headerless-table-hook`

一个与 UI 库无关的 Vue 3 表格状态 Hook，用来统一管理远程数据请求、分页、筛选和排序。

核心源码现在位于 `lib/`，但对外仍然从包根入口导出。

## 特性

- 状态驱动：`page`、`pageSize`、`filters`、`sort` 变化后自动请求
- UI 无关：只暴露 `ref`、`computed` 和行为方法
- 异步安全：内置过期请求保护，慢请求不会覆盖新结果
- 可控：支持自动请求和手动请求两种模式

## 安装

```bash
npm install vue
```

如果你要把这个仓库当作一个独立包开发，再安装依赖后执行：

```bash
npm install
```

## Demo

这个仓库现在包含一个最小的 Naive UI 演示页，用来展示 `useRemoteTable` 如何接入请求、分页、筛选和排序。

演示页同时展示了一个推荐模式：根组件负责 `provide` 表格状态，任意后代组件通过 `inject` 直接消费同一份状态，不需要层层透传 props。demo 当前使用的是基于 `vueuse/createInjectionState` 的那条更轻量的写法。

```bash
npm install
npm run demo:dev
```

`demo/` 里的 Vite 页面会通过包名 `headerless-table-hook` 直接引入组合式函数，本地开发时由 `vite.config.ts` 映射到 `lib/index.ts`。

构建后的演示页也可以本地预览：

```bash
npm run build
npm run demo:preview
```

如需验证类型和构建：

```bash
npm run typecheck
npm run build
```

库构建产物输出到 `dist/`，演示站点构建输出到 `demo-dist/`，互不覆盖。

库产物会输出到 `dist/`，演示页静态产物会输出到 `demo-dist/`。

## 使用

```ts
import { useRemoteTable } from 'headerless-table-hook';

type User = {
  id: number;
  name: string;
  status: 'enabled' | 'disabled';
};

type UserFilters = {
  keyword: string;
  status: 'enabled' | 'disabled' | '';
};

const table = useRemoteTable<User, UserFilters, 'name' | 'createdAt'>({
  initialQuery: {
    page: 1,
    pageSize: 20,
    filters: {
      keyword: '',
      status: '',
    },
    sort: null,
  },
  fetcher: async (query, { signal }) => {
    const response = await fetch('/api/users/search', {
      method: 'POST',
      signal,
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(query),
    });

    const data = await response.json() as {
      list: User[];
      total: number;
    };

    return {
      items: data.list,
      total: data.total,
    };
  },
});

table.setPage(2);
table.patchFilters({ keyword: 'tom' });
table.setSort({ key: 'createdAt', order: 'desc' });
```

## Provider / Inject

```ts
import {
  createRemoteTableInjectionKey,
  provideRemoteTable,
  useInjectedRemoteTable,
} from 'headerless-table-hook';

type User = {
  id: number;
  name: string;
};

type UserFilters = {
  keyword: string;
};

type UserSortKey = 'name';

export const userTableKey = createRemoteTableInjectionKey<User, UserFilters, UserSortKey>('user-table');

// Root component
const table = provideRemoteTable(
  {
    initialQuery: {
      page: 1,
      pageSize: 10,
      filters: { keyword: '' },
      sort: null,
    },
    fetcher: fetchUsers,
  },
  userTableKey,
);

// Any descendant component
const injectedTable = useInjectedRemoteTable(userTableKey);
```

如果你已经在别处创建好了 `const table = useRemoteTable(...)`，也可以用 `provideRemoteTableState(table, key)` 只负责把现有状态挂到上下文里。

如果你的场景就是“一个根 provider + 一组后代 consumer”，也可以直接使用更简洁的 `createRemoteTableInjectionState()`：

```ts
import { createRemoteTableInjectionState } from 'headerless-table-hook';

const [provideUserTable, useUserTable] = createRemoteTableInjectionState<User, UserFilters, UserSortKey>();

// Root
provideUserTable({
  initialQuery: {
    page: 1,
    pageSize: 10,
    filters: { keyword: '' },
    sort: null,
  },
  fetcher: fetchUsers,
});

// Descendant
const table = useUserTable();
```

## API

### `useRemoteTable(options)`

#### `options`

- `fetcher(query, context)`：请求函数，返回 `{ items, total }`
- `initialQuery`：初始分页、筛选、排序状态
- `beforeFetch(query)`：请求前拦截器，可返回新的 `query`，或返回 `false` 直接跳过本次请求
- `autoFetch`：是否根据状态变化自动请求，默认 `true`
- `immediate`：开启 `autoFetch` 后，初始化时是否立刻请求，默认 `true`
- `resetPageOnFilterChange`：筛选变化时是否重置到第一页，默认 `true`
- `resetPageOnSortChange`：排序变化时是否重置到第一页，默认 `true`

#### 返回值

- 状态：`items`、`total`、`page`、`pageSize`、`filters`、`sort`
- 派生状态：`query`、`isLoading`、`isEmpty`、`error`
- 方法：`fetch`、`refresh`、`reset`、`setPage`、`setPageSize`、`setFilters`、`patchFilters`、`setSort`

### Context helpers

- `createRemoteTableInjectionKey(description?)`：创建类型安全的注入 key
- `provideRemoteTable(options, key)`：在根节点创建并提供一份表格状态
- `provideRemoteTableState(table, key)`：把已有表格状态提供给后代
- `useInjectedRemoteTable(key)`：在子孙组件中取回同一份状态
- `createRemoteTableInjectionState()`：基于 `vueuse/createInjectionState` 生成一对 provider / consumer composable

## `beforeFetch` 示例

```ts
const table = useRemoteTable<User, UserFilters, 'name'>({
  initialQuery: {
    page: 1,
    pageSize: 10,
    filters: { keyword: '' },
    sort: null,
  },
  beforeFetch: async (query) => {
    if (!query.filters.keyword?.trim()) {
      return false;
    }

    return {
      ...query,
      filters: {
        ...query.filters,
        keyword: query.filters.keyword.trim(),
      },
    };
  },
  fetcher: fetchUsers,
});
```

## 设计说明

- 这个 Hook 不关心列配置、单元格渲染和 UI 事件格式
- UI 组件只需要把自己的分页、筛选、排序事件映射到这些方法上
- 如果你想接入 `vueuse`，更适合在业务层包一层 `debouncedWatch`，而不是把防抖逻辑写死在核心 Hook 里
