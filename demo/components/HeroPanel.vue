<script setup lang="ts">
import { computed } from 'vue';
import { useDemoTable } from '../tableContext';

const table = useDemoTable();
const requestSummary = computed(() => JSON.stringify(table.query.value, null, 2));

function refreshTable(): void {
  void table.refresh();
}
</script>

<template>
  <section class="hero-panel surface-card">
    <div class="hero-panel__copy">
      <p class="eyebrow">Remote state orchestration</p>
      <h1 class="hero-title">`useRemoteTable` lives at the root. Descendants just inject it.</h1>
      <p class="hero-text">
        The provider sits in the top-level app component, while this hero block and the table panel
        both consume the same state tree without prop drilling.
      </p>
      <div class="hero-actions">
        <n-button type="primary" secondary strong @click="refreshTable">Refresh request</n-button>
      </div>
    </div>

    <div class="hero-panel__snapshot glass-panel">
      <span class="snapshot-label">Live query</span>
      <pre class="snapshot-code">{{ requestSummary }}</pre>
    </div>
  </section>
</template>
