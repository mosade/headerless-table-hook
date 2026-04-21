<script setup lang="ts">
import { computed, h, reactive } from 'vue';
import { NTag, type DataTableColumns, type DataTableSortState } from 'naive-ui';
import { mapNaiveSorter, type DemoFilters, type DemoSortKey, type DemoUser } from '../mockFetcher';
import { useDemoTable } from '../tableContext';

const table = useDemoTable();

const filterModel = reactive<DemoFilters>({
  keyword: table.filters.value.keyword ?? '',
  status: table.filters.value.status ?? '',
});

const statusOptions = [
  { label: 'All statuses', value: '' },
  { label: 'Enabled', value: 'enabled' },
  { label: 'Disabled', value: 'disabled' },
];

const columns: DataTableColumns<DemoUser> = [
  {
    key: 'name',
    title: 'Name',
    sorter: true,
    render: (row) =>
      h('div', { class: 'name-cell' }, [
        h('strong', { class: 'name-cell__title' }, row.name),
        h('span', { class: 'name-cell__meta' }, `#${String(row.id).padStart(3, '0')}`),
      ]),
  },
  {
    key: 'email',
    title: 'Contact',
    render: (row) => h('span', { class: 'contact-cell' }, row.email),
  },
  {
    key: 'status',
    title: 'Status',
    render: (row) =>
      h(
        NTag,
        {
          bordered: false,
          class: 'status-tag',
          type: row.status === 'enabled' ? 'success' : 'warning',
        },
        { default: () => row.status },
      ),
  },
  {
    key: 'createdAt',
    title: 'Created',
    sorter: true,
  },
];

const totalPages = computed(() => Math.max(1, Math.ceil(table.total.value / table.pageSize.value)));
const tableMaxHeight = 420;
const activeSortOrder = computed(() => {
  if (table.sort.value?.key !== 'name' && table.sort.value?.key !== 'createdAt') {
    return false;
  }

  return table.sort.value.order === 'asc' ? 'ascend' : 'descend';
});

function applyFilters(): void {
  table.setFilters({
    keyword: filterModel.keyword,
    status: filterModel.status,
  });
}

function handleSorterChange(sorter: DataTableSortState | DataTableSortState[] | null): void {
  table.setSort(mapNaiveSorter(sorter));
}

function refreshTable(): void {
  void table.refresh();
}

function resetAll(): void {
  filterModel.keyword = '';
  filterModel.status = '';
  void table.reset();
}
</script>

<template>
  <n-card class="surface-card" :bordered="false">
    <n-space vertical :size="24">
      <n-thing>
        <template #header>
          <div class="section-heading">
            <span>Demo table</span>
            <span class="section-heading__meta">Page {{ table.page.value }} / {{ totalPages }}</span>
          </div>
        </template>
        <template #description>
          Root creates the remote table state once. This child injects and drives filters, remote
          sorting, pagination, and manual refresh from the shared instance.
        </template>
      </n-thing>

      <n-form class="filter-form" inline label-placement="top">
        <n-form-item label="Keyword">
          <n-input
            v-model:value="filterModel.keyword"
            clearable
            placeholder="Search name or email"
            @keyup.enter="applyFilters"
          />
        </n-form-item>

        <n-form-item label="Status">
          <n-select
            v-model:value="filterModel.status"
            :options="statusOptions"
            placeholder="Choose a status"
          />
        </n-form-item>

        <n-form-item label="Actions">
          <div class="filter-form__actions">
            <n-button type="primary" @click="applyFilters">Apply filters</n-button>
            <n-button tertiary @click="refreshTable">Run fetch</n-button>
            <n-button quaternary @click="resetAll">Reset state</n-button>
          </div>
        </n-form-item>
      </n-form>

      <n-alert v-if="table.error.value" title="Request failed" type="error">
        {{ String(table.error.value) }}
      </n-alert>

      <div class="table-frame">
        <n-spin :show="table.isLoading.value">
          <n-data-table
            remote
            :bordered="false"
            :columns="columns"
            :data="table.items.value"
            :max-height="tableMaxHeight"
            :pagination="false"
            :single-line="false"
            :sorter-state="table.sort.value ? { columnKey: table.sort.value.key, order: activeSortOrder } : null"
            @update:sorter="handleSorterChange"
          />
        </n-spin>
        <div v-if="table.isEmpty.value" class="empty-state">
          <n-empty description="No matching users for the current filters." />
        </div>
      </div>

      <div class="table-footer">
        <p class="footer-meta">
          Showing <strong>{{ table.items.value.length }}</strong> rows on this page · total
          <strong>{{ table.total.value }}</strong> matches
        </p>

        <n-pagination
          :item-count="table.total.value"
          :page="table.page.value"
          :page-size="table.pageSize.value"
          :page-sizes="[8, 16, 24]"
          show-size-picker
          @update:page="table.setPage"
          @update:page-size="table.setPageSize"
        />
      </div>
    </n-space>
  </n-card>
</template>
