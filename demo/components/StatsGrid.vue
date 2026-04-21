<script setup lang="ts">
import { computed } from 'vue';
import { useDemoTable } from '../tableContext';

const table = useDemoTable();
const enabledCount = computed(() => table.items.value.filter((item) => item.status === 'enabled').length);
const disabledCount = computed(() => table.items.value.length - enabledCount.value);
</script>

<template>
  <section class="stats-grid">
    <n-card class="metric-card" :bordered="false">
      <n-statistic label="Returned rows" :value="table.items.value.length" />
    </n-card>
    <n-card class="metric-card" :bordered="false">
      <n-statistic label="Total matches" :value="table.total.value" />
    </n-card>
    <n-card class="metric-card" :bordered="false">
      <n-statistic label="Enabled on page" :value="enabledCount" />
    </n-card>
    <n-card class="metric-card" :bordered="false">
      <n-statistic label="Disabled on page" :value="disabledCount" />
    </n-card>
  </section>
</template>
