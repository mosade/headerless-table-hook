<script setup lang="ts">
import HeroPanel from './components/HeroPanel.vue';
import RemoteTablePanel from './components/RemoteTablePanel.vue';
import StatsGrid from './components/StatsGrid.vue';
import { demoTableOptions, provideDemoTable } from './tableContext';

provideDemoTable(demoTableOptions);
</script>

<template>
  <n-config-provider>
    <main class="demo-shell">
      <HeroPanel />
      <StatsGrid />
      <RemoteTablePanel />
    </main>
  </n-config-provider>
</template>

<style>
.demo-shell {
  width: min(var(--layout-width), calc(100vw - var(--space-10)));
  margin: 0 auto;
  padding: var(--space-9) 0 var(--space-10);
  display: grid;
  gap: var(--space-7);
}

.surface-card {
  background: var(--surface-elevated);
  border: 1px solid var(--border-strong);
  box-shadow: var(--shadow-soft);
}

.glass-panel {
  background: var(--surface-glass);
  border: 1px solid var(--border-subtle);
  box-shadow: var(--shadow-inset);
  backdrop-filter: blur(var(--blur-soft));
}

.hero-panel {
  display: grid;
  grid-template-columns: minmax(0, 1.4fr) minmax(var(--snapshot-min-width), 1fr);
  gap: var(--space-7);
  align-items: stretch;
  overflow: hidden;
}

.hero-panel__copy,
.hero-panel__snapshot {
  position: relative;
  padding: var(--space-8);
}

.hero-panel__copy::before {
  content: '';
  position: absolute;
  inset: auto auto calc(var(--space-8) * -1) calc(var(--space-8) * -1);
  width: var(--orb-size);
  height: var(--orb-size);
  border-radius: var(--radius-round);
  background: radial-gradient(circle, var(--accent-primary-soft) 0%, transparent 68%);
  pointer-events: none;
}

.eyebrow {
  margin: 0 0 var(--space-3);
  color: var(--text-accent);
  font: var(--font-label);
  letter-spacing: var(--tracking-wide);
  text-transform: uppercase;
}

.hero-title {
  margin: 0;
  max-width: var(--hero-copy-width);
  color: var(--text-primary);
  font: var(--font-display);
}

.hero-text {
  margin: var(--space-4) 0 0;
  max-width: var(--body-copy-width);
  color: var(--text-secondary);
  font: var(--font-body-lg);
}

.hero-actions {
  margin-top: var(--space-6);
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.snapshot-label {
  display: inline-flex;
  margin-bottom: var(--space-3);
  color: var(--text-inverse-muted);
  font: var(--font-label);
  letter-spacing: var(--tracking-wide);
  text-transform: uppercase;
}

.snapshot-code {
  margin: 0;
  color: var(--color-paper-strong);
  font: var(--font-code);
  white-space: pre-wrap;
  word-break: break-word;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--space-4);
}

.metric-card {
  background: var(--surface-elevated);
  border: 1px solid var(--border-subtle);
  box-shadow: var(--shadow-soft);
}

.section-heading {
  display: flex;
  justify-content: space-between;
  gap: var(--space-3);
  align-items: center;
  color: var(--text-primary);
  font: var(--font-heading-sm);
}

.section-heading__meta {
  color: var(--text-muted);
  font: var(--font-body-sm);
}

.filter-form {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--space-4);
}

.filter-form :deep(.n-form-item) {
  margin-right: 0;
}

.filter-form__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
}

.table-frame {
  position: relative;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.empty-state {
  padding: var(--space-6);
  border-top: 1px solid var(--border-subtle);
  background: var(--surface-muted);
}

.table-footer {
  display: flex;
  justify-content: space-between;
  gap: var(--space-4);
  align-items: center;
  flex-wrap: wrap;
}

.footer-meta {
  margin: 0;
  color: var(--text-secondary);
  font: var(--font-body-md);
}

.name-cell {
  display: grid;
  gap: var(--space-1);
}

.name-cell__title {
  color: var(--text-primary);
  font: var(--font-body-strong);
}

.name-cell__meta,
.contact-cell {
  color: var(--text-muted);
  font: var(--font-body-sm);
}

.status-tag {
  text-transform: capitalize;
}

@media (max-width: 1120px) {
  .hero-panel,
  .filter-form,
  .stats-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 720px) {
  .demo-shell {
    width: min(var(--layout-width), calc(100vw - var(--space-6)));
    padding-top: var(--space-7);
  }

  .hero-panel__copy,
  .hero-panel__snapshot {
    padding: var(--space-6);
  }
}
</style>
