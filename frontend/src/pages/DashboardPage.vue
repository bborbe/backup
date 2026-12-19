<script setup lang="ts">
import { onMounted, ref, computed } from "vue";
import BackupStatusOverviewComponent from "../components/BackupStatusOverviewComponent.vue";
import ActionButtonComponent from "../components/ActionButtonComponent.vue";
// @ts-ignore
import backupApiClient from "../lib/BackupApiClient.ts";
import type { BackupStatus } from "../lib/types";

interface FilterState {
  total: boolean;
  healthy: boolean;
  warning: boolean;
  critical: boolean;
}

type StatusCategory = 'healthy' | 'warning' | 'critical';
type FilterKey = 'all' | StatusCategory;

const filterOptions: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'critical', label: 'Critical' },
  { key: 'warning', label: 'Warning' },
  { key: 'healthy', label: 'Healthy' },
];

const barOrder: StatusCategory[] = ['healthy', 'warning', 'critical'];

const currentTime = ref("");
const backupOverviewRef = ref<InstanceType<typeof BackupStatusOverviewComponent>>();
const status = ref<BackupStatus>({});
const selectedFilter = ref<FilterKey>('all');

const activeFilters = computed<FilterState>(() => {
  const all = selectedFilter.value === 'all';
  return {
    total: all,
    healthy: all || selectedFilter.value === 'healthy',
    warning: all || selectedFilter.value === 'warning',
    critical: all || selectedFilter.value === 'critical',
  };
});

onMounted(async () => {
  updateTime();
  setInterval(updateTime, 1000);
  await loadStatus();
  // Auto-refresh status every 30 seconds
  setInterval(loadStatus, 30000);
});

function updateTime() {
  currentTime.value = new Date().toLocaleTimeString("en-GB", { hour12: false });
}

async function loadStatus() {
  try {
    const result = await backupApiClient.getStatus();
    if (result && typeof result === 'object' && !Array.isArray(result)) {
      status.value = result;
    }
  } catch (err) {
    console.error("Failed to load backup status:", err);
  }
}

function getStatusCategory(date: string): 'healthy' | 'warning' | 'critical' {
  if (!date || date === "") return "critical";

  let backupDate: Date;
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]) - 1;
    const day = Number(dateOnly[3]);
    backupDate = new Date(year, month, day);
    if (backupDate.getFullYear() !== year || backupDate.getMonth() !== month || backupDate.getDate() !== day) {
      return "critical";
    }
  } else {
    backupDate = new Date(date);
    if (isNaN(backupDate.getTime())) return "critical";
  }

  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const backupUtc = Date.UTC(backupDate.getFullYear(), backupDate.getMonth(), backupDate.getDate());
  const daysDiff = Math.round((todayUtc - backupUtc) / (1000 * 60 * 60 * 24));

  if (daysDiff === 0) return "healthy";
  if (daysDiff === 1) return "warning";
  return "critical";
}

const metrics = computed(() => {
  const hosts = Object.entries(status.value);
  const total = hosts.length;

  const counts = hosts.reduce((acc, [, lastBackup]) => {
    const category = getStatusCategory(lastBackup);
    acc[category]++;
    return acc;
  }, { healthy: 0, warning: 0, critical: 0 });

  return {
    total,
    healthy: counts.healthy,
    warning: counts.warning,
    critical: counts.critical
  };
});

function countFor(key: FilterKey): number {
  return key === 'all' ? metrics.value.total : metrics.value[key];
}

function selectFilter(key: FilterKey) {
  selectedFilter.value = key;
}
</script>

<template>
  <div class="dashboard">
    <header class="dashboard-header">
      <h1>Backup Service Dashboard</h1>

      <div class="header-actions">
        <div class="action-buttons">
          <ActionButtonComponent
            label="Backup All"
            variant="primary"
            :disabled="backupOverviewRef?.actionState?.isBackingUp || backupOverviewRef?.actionState?.isCleaningUp"
            @click="backupOverviewRef?.triggerBackupAll()"
          />
          <ActionButtonComponent
            label="Cleanup All"
            variant="secondary"
            :disabled="backupOverviewRef?.actionState?.isBackingUp || backupOverviewRef?.actionState?.isCleaningUp"
            @click="backupOverviewRef?.triggerCleanupAll()"
          />
        </div>
        <div class="time" title="Local time">{{ currentTime }}</div>
      </div>
    </header>

    <main class="dashboard-content">
      <div class="metrics-section">
        <div class="summary-strip">
          <div class="summary-row">
            <p class="summary-total">
              <span class="summary-number">{{ metrics.total }}</span>
              {{ metrics.total === 1 ? 'host' : 'hosts' }}
            </p>
            <div
              class="filter-group"
              role="group"
              aria-label="Filter hosts by status"
            >
              <span class="filter-caption">Show</span>
              <button
                v-for="option in filterOptions"
                :key="option.key"
                type="button"
                class="filter-chip"
                :class="[option.key, { active: selectedFilter === option.key }]"
                :aria-pressed="selectedFilter === option.key"
                :aria-label="`${option.label}: ${countFor(option.key)} ${countFor(option.key) === 1 ? 'host' : 'hosts'}`"
                @click="selectFilter(option.key)"
              >
                <span
                  v-if="option.key !== 'all'"
                  class="filter-dot"
                />
                <span class="filter-label">{{ option.label }}</span>
                <span class="filter-count">{{ countFor(option.key) }}</span>
              </button>
            </div>
          </div>
          <div
            v-if="metrics.total > 0"
            class="distribution-bar"
            aria-hidden="true"
          >
            <template
              v-for="category in barOrder"
              :key="category"
            >
              <span
                v-if="metrics[category] > 0"
                class="distribution-segment"
                :class="category"
                :style="{ flexGrow: metrics[category] }"
              />
            </template>
          </div>
        </div>
      </div>
      
      <BackupStatusOverviewComponent
        ref="backupOverviewRef"
        :filters="activeFilters"
        @show-critical="selectFilter('critical')"
      />
    </main>
  </div>
</template>

<style scoped>
.dashboard {
  min-height: 100vh;
  background-color: var(--bg-primary);
}

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--spacing-md) var(--spacing-xl);
  background-color: var(--bg-secondary);
  border-bottom: 1px solid var(--border-primary);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: var(--spacing-lg);
}

.action-buttons {
  display: flex;
  gap: var(--element-gap);
}

.dashboard-header h1 {
  margin: 0;
  color: var(--text-primary);
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
}

.time {
  font-family: monospace;
  font-size: var(--font-size-base);
  color: var(--text-secondary);
  background-color: var(--bg-tertiary);
  padding: var(--spacing-xs) var(--spacing-md);
  border-radius: var(--radius-md);
  border: 1px solid var(--border-primary);
  font-weight: var(--font-weight-medium);
}

.dashboard-content {
  padding: 0;
  max-width: none;
  margin: 0;
}

.metrics-section {
  padding: var(--spacing-md) var(--spacing-xl) 0;
  background-color: var(--bg-primary);
}

.summary-strip {
  padding: 0.625rem var(--spacing-md) 0.75rem;
  background-color: var(--bg-tertiary);
  border: 1px solid var(--border-primary);
  border-radius: 10px;
}

.summary-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--spacing-sm) var(--spacing-lg);
  margin-bottom: 0.625rem;
}

.summary-total {
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
}

.summary-number {
  margin-right: 0.25rem;
  font-size: var(--font-size-2xl);
  font-weight: var(--font-weight-bold);
  line-height: var(--line-height-tight);
  color: var(--text-primary);
}

.filter-group {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.375rem;
}

.filter-caption {
  margin-right: 0.25rem;
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-medium);
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--text-muted);
}

.filter-chip {
  --chip-color: var(--accent-primary);
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.25rem 0.75rem;
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  color: var(--text-secondary);
  background-color: transparent;
  border: 1px solid var(--border-primary);
  border-radius: 999px;
  cursor: pointer;
  user-select: none;
  transition: var(--transition-fast);
}

.filter-chip.healthy {
  --chip-color: var(--status-success);
}

.filter-chip.warning {
  --chip-color: var(--status-warning);
}

.filter-chip.critical {
  --chip-color: var(--status-error);
}

.filter-chip:hover {
  color: var(--text-primary);
  background-color: var(--bg-hover);
  border-color: var(--border-accent);
}

.filter-chip:focus-visible {
  outline: 2px solid var(--accent-primary);
  outline-offset: 2px;
}

.filter-chip.active {
  color: var(--text-primary);
  background-color: color-mix(in srgb, var(--chip-color) 14%, transparent);
  border-color: var(--chip-color);
}

.filter-dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background-color: var(--chip-color);
}

.filter-count {
  font-weight: var(--font-weight-bold);
  color: var(--text-primary);
}

.distribution-bar {
  display: flex;
  gap: 3px;
  height: 6px;
}

.distribution-segment {
  flex-grow: 0;
  flex-basis: 0;
  min-width: 4px;
  border-radius: 999px;
}

.distribution-segment.healthy {
  background-color: var(--status-success);
}

.distribution-segment.warning {
  background-color: var(--status-warning);
}

.distribution-segment.critical {
  background-color: var(--status-error);
}

@media (max-width: 768px) {
  .dashboard-header {
    flex-direction: column;
    gap: var(--spacing-md);
    text-align: center;
    padding: var(--spacing-md);
  }

  .header-actions {
    flex-direction: column;
    gap: var(--spacing-md);
  }

  .metrics-section {
    padding: var(--spacing-md) var(--spacing-md) 0;
  }

  .dashboard-content {
    padding: 0;
  }
}
</style>
