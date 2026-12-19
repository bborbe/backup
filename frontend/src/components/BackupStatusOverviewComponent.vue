<script setup lang="ts">
import { ref, onMounted, computed } from "vue";
// @ts-ignore
import backupApiClient from "../lib/BackupApiClient.ts";
// @ts-ignore
import { toActionFailure } from "../lib/ApiError.ts";
import type { ActionSeverity } from "../lib/ApiError";
import type { BackupStatus, LoadingState } from "../lib/types";

type StatusCategory = 'healthy' | 'warning' | 'critical';

interface FilterState {
  total: boolean;
  healthy: boolean;
  warning: boolean;
  critical: boolean;
}

interface Props {
  filters?: FilterState;
}

interface HostRow {
  host: string;
  shortName: string;
  domain: string;
  lastBackup: string;
  category: StatusCategory;
  statusClass: string;
  statusText: string;
  relative: string;
  absolute: string;
}

const props = withDefaults(defineProps<Props>(), {
  filters: () => ({
    total: true,
    healthy: true,
    warning: true,
    critical: true
  })
});

const emit = defineEmits<{
  "show-critical": [];
}>();

const status = ref<BackupStatus>({});
const loadingState = ref<LoadingState>({
  isLoading: false,
  error: null,
});

const actionState = ref({
  isBackingUp: false,
  isCleaningUp: false,
  message: null as string | null,
  severity: null as ActionSeverity | null,
});

const individualActionState = ref<Record<string, { isBackingUp: boolean; isCleaningUp: boolean }>>({});

const MS_PER_DAY = 1000 * 60 * 60 * 24;

const statusSeverity: Record<StatusCategory, number> = {
  critical: 0,
  warning: 1,
  healthy: 2,
};

const statusClassByCategory: Record<StatusCategory, string> = {
  critical: "status-error",
  warning: "status-warning",
  healthy: "status-success",
};

onMounted(async () => {
  await loadStatus();
  // Auto-refresh every 30 seconds
  setInterval(loadStatus, 30000);
});

async function loadStatus() {
  loadingState.value.isLoading = true;
  loadingState.value.error = null;
  
  try {
    const result = await backupApiClient.getStatus();
    
    // Ensure we have a proper object, not an array
    if (result && typeof result === 'object' && !Array.isArray(result)) {
      status.value = result;
      // Initialize individual action states for all hosts
      for (const host of Object.keys(result)) {
        if (!individualActionState.value[host]) {
          individualActionState.value[host] = { isBackingUp: false, isCleaningUp: false };
        }
      }
    } else {
      console.warn("API returned unexpected data format:", result);
      status.value = {};
    }
  } catch (err) {
    console.error("Failed to load backup status:", err);
    loadingState.value.error = err instanceof Error ? err.message : "Failed to load status";
  } finally {
    loadingState.value.isLoading = false;
  }
}

/** Parses a backup date as a local calendar date, or null when it is missing or invalid. */
function parseDate(date: string): Date | null {
  if (!date || date === "") return null;

  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (dateOnly) {
    const year = Number(dateOnly[1]);
    const month = Number(dateOnly[2]) - 1;
    const day = Number(dateOnly[3]);
    const parsed = new Date(year, month, day);
    if (parsed.getFullYear() !== year || parsed.getMonth() !== month || parsed.getDate() !== day) {
      return null;
    }
    return parsed;
  }

  const parsed = new Date(date);
  if (isNaN(parsed.getTime())) return null;
  return parsed;
}

/** UTC-midnight timestamp of the backup's local calendar day, or null when unusable. */
function calendarDayNumber(date: string): number | null {
  const backupDate = parseDate(date);
  if (!backupDate) return null;

  return Date.UTC(backupDate.getFullYear(), backupDate.getMonth(), backupDate.getDate());
}

/** Whole local calendar days since the backup date, or null when there is no usable date. */
function daysSince(date: string): number | null {
  const backupDay = calendarDayNumber(date);
  if (backupDay === null) return null;

  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((todayUtc - backupDay) / MS_PER_DAY);
}

function getStatusCategory(date: string): StatusCategory {
  const days = daysSince(date);
  if (days === 0) return "healthy";
  if (days === 1) return "warning";
  return "critical";
}

function getStatusText(date: string): string {
  const days = daysSince(date);
  if (days === null) return "Failed";
  if (days === 0) return "Healthy";
  if (days === 1) return "Warning";
  return "Critical";
}

function formatDate(dateString: string): string {
  if (!dateString || dateString === "") return "No backup yet";

  const days = daysSince(dateString);
  if (days === null) return "Invalid date";
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 0) return "Future date (error)";
  return `${days} days ago`;
}

/** Calendar date of the backup, e.g. "Sun, Dec 13". Empty when there is none. */
function formatAbsoluteDate(dateString: string): string {
  const backupDate = parseDate(dateString);
  if (!backupDate) return "";

  return backupDate.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function toHostRow(host: string, lastBackup: string): HostRow {
  const category = getStatusCategory(lastBackup);
  const dot = host.indexOf(".");
  return {
    host,
    shortName: dot === -1 ? host : host.slice(0, dot),
    domain: dot === -1 ? "" : host.slice(dot),
    lastBackup,
    category,
    statusClass: statusClassByCategory[category],
    statusText: getStatusText(lastBackup),
    relative: formatDate(lastBackup),
    absolute: formatAbsoluteDate(lastBackup),
  };
}

function bySeverityThenName(a: HostRow, b: HostRow): number {
  const severityDiff = statusSeverity[a.category] - statusSeverity[b.category];
  if (severityDiff !== 0) return severityDiff;
  return a.host.localeCompare(b.host);
}

const allRows = computed<HostRow[]>(() =>
  Object.entries(status.value).map(([host, lastBackup]) => toHostRow(host, lastBackup))
);

const filteredRows = computed<HostRow[]>(() =>
  allRows.value.filter((row) => props.filters[row.category]).sort(bySeverityThenName)
);

const attention = computed(() => {
  const critical = allRows.value.filter((row) => row.category === "critical");
  if (critical.length === 0) return null;

  const total = allRows.value.length;
  const verb = critical.length === 1 ? "hasn\u2019t" : "haven\u2019t";
  const subject = `${critical.length} of ${total} ${total === 1 ? "host" : "hosts"} ${verb} backed up`;
  const dated = critical
    .map((row) => ({ row, day: calendarDayNumber(row.lastBackup) }))
    .filter((entry): entry is { row: HostRow; day: number } => entry.day !== null && entry.row.absolute !== "");
  const never = critical.length - dated.length;
  const dates = new Set(dated.map((entry) => entry.day));

  if (never === 0 && dates.size === 1) {
    const first = dated[0].row;
    const days = daysSince(first.lastBackup);
    if (days !== null && days < 0) {
      return {
        headline: `${subject} with a backup date in the future`,
        detail: `The last backup is dated ${first.absolute}, which is in the future.`,
      };
    }
    return {
      headline: `${subject} in ${days} days`,
      detail:
        critical.length === 1
          ? `Last succeeded on ${first.absolute}.`
          : `All of them last succeeded on ${first.absolute} \u2014 they stopped together, which points at one shared cause rather than ${critical.length} separate failures.`,
    };
  }

  const parts: string[] = [];
  if (dated.length > 0) {
    const oldest = dated.reduce((a, b) => (a.day <= b.day ? a : b)).row;
    parts.push(`Oldest backup: ${oldest.relative} (${oldest.shortName}, ${oldest.absolute}).`);
  }
  if (never > 0) {
    parts.push(`${never} ${never === 1 ? "has" : "have"} no backup at all.`);
  }
  return {
    headline: `${subject} in the last 2 days`,
    detail: parts.join(" "),
  };
});

const showsOnlyCritical = computed(
  () => props.filters.critical && !props.filters.healthy && !props.filters.warning
);

function isBusy(host: string): boolean {
  const own = individualActionState.value[host];
  return (
    Boolean(own?.isBackingUp || own?.isCleaningUp) ||
    actionState.value.isBackingUp ||
    actionState.value.isCleaningUp
  );
}

async function triggerBackupAll() {
  actionState.value.isBackingUp = true;
  actionState.value.message = null;
  actionState.value.severity = null;
  
  try {
    const result = await backupApiClient.triggerBackupAll();
    actionState.value.message = result.message;
    setTimeout(() => {
      actionState.value.message = null;
    }, 5000);
  } catch (err) {
    const failure = toActionFailure(err, "Failed to trigger backup");
    actionState.value.message = failure.message;
    actionState.value.severity = failure.severity;
    setTimeout(() => {
      actionState.value.message = null;
      actionState.value.severity = null;
    }, 5000);
  } finally {
    actionState.value.isBackingUp = false;
  }
}

async function triggerCleanupAll() {
  actionState.value.isCleaningUp = true;
  actionState.value.message = null;
  actionState.value.severity = null;
  
  try {
    const result = await backupApiClient.triggerCleanupAll();
    actionState.value.message = result.message;
    setTimeout(() => {
      actionState.value.message = null;
    }, 5000);
  } catch (err) {
    const failure = toActionFailure(err, "Failed to trigger cleanup");
    actionState.value.message = failure.message;
    actionState.value.severity = failure.severity;
    setTimeout(() => {
      actionState.value.message = null;
      actionState.value.severity = null;
    }, 5000);
  } finally {
    actionState.value.isCleaningUp = false;
  }
}

async function triggerBackup(host: string) {
  if (!individualActionState.value[host]) {
    individualActionState.value[host] = { isBackingUp: false, isCleaningUp: false };
  }
  
  individualActionState.value[host].isBackingUp = true;
  actionState.value.message = null;
  actionState.value.severity = null;
  
  try {
    const result = await backupApiClient.triggerBackup(host);
    actionState.value.message = result.message;
    setTimeout(() => {
      actionState.value.message = null;
    }, 5000);
  } catch (err) {
    const failure = toActionFailure(err, `Failed to trigger backup for ${host}`);
    actionState.value.message = failure.message;
    actionState.value.severity = failure.severity;
    setTimeout(() => {
      actionState.value.message = null;
      actionState.value.severity = null;
    }, 5000);
  } finally {
    individualActionState.value[host].isBackingUp = false;
  }
}

async function triggerCleanup(host: string) {
  if (!individualActionState.value[host]) {
    individualActionState.value[host] = { isBackingUp: false, isCleaningUp: false };
  }
  
  individualActionState.value[host].isCleaningUp = true;
  actionState.value.message = null;
  actionState.value.severity = null;
  
  try {
    const result = await backupApiClient.triggerCleanup(host);
    actionState.value.message = result.message;
    setTimeout(() => {
      actionState.value.message = null;
    }, 5000);
  } catch (err) {
    const failure = toActionFailure(err, `Failed to trigger cleanup for ${host}`);
    actionState.value.message = failure.message;
    actionState.value.severity = failure.severity;
    setTimeout(() => {
      actionState.value.message = null;
      actionState.value.severity = null;
    }, 5000);
  } finally {
    individualActionState.value[host].isCleaningUp = false;
  }
}

// Expose functions and state for parent component
defineExpose({
  triggerBackupAll,
  triggerCleanupAll,
  actionState
});
</script>

<template>
  <div class="status-overview">
    <div
      v-if="attention"
      class="attention-banner"
      role="status"
    >
      <svg
        class="attention-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M12 3 2 20h20L12 3z" />
        <path d="M12 10v4M12 17.5v.5" />
      </svg>
      <div class="attention-text">
        <p class="attention-headline">
          {{ attention.headline }}
        </p>
        <p class="attention-detail">
          {{ attention.detail }}
        </p>
      </div>
      <button
        v-if="!showsOnlyCritical"
        type="button"
        class="attention-action"
        @click="emit('show-critical')"
      >
        Show only these
      </button>
    </div>

    <div
      v-if="actionState.message"
      :class="['action-message', actionState.severity ? `status-${actionState.severity}` : '']"
    >
      {{ actionState.message }}
    </div>
    
    <div
      v-if="loadingState.error && allRows.length > 0"
      class="action-message status-error"
    >
      Error: {{ loadingState.error }}
      <button
        class="retry-btn"
        @click="loadStatus"
      >
        Retry
      </button>
    </div>

    <div
      v-if="loadingState.isLoading && allRows.length === 0"
      class="loading"
    >
      Loading backup status...
    </div>
    
    <div
      v-else-if="loadingState.error && allRows.length === 0"
      class="error"
    >
      Error: {{ loadingState.error }}
      <button
        class="retry-btn"
        @click="loadStatus"
      >
        Retry
      </button>
    </div>
    
    <div
      v-else-if="allRows.length === 0"
      class="empty"
    >
      No backup targets found or no backups have been created yet
    </div>
    
    <div
      v-else-if="filteredRows.length === 0"
      class="empty"
    >
      No backup targets match the current filter
    </div>
    
    <div
      v-else
      class="status-grid"
    >
      <article
        v-for="row in filteredRows"
        :key="row.host"
        :class="['status-card', row.statusClass]"
      >
        <div class="card-main">
          <h2
            class="host-name"
            :title="row.host"
          >
            <span class="host-short">{{ row.shortName }}</span><span class="host-domain">{{ row.domain }}</span>
          </h2>
          <p class="card-meta">
            <span class="sr-only">{{ row.statusText }}: last backup </span>
            <span :class="['detail-value', row.statusClass]">{{ row.relative }}</span>
            <span
              v-if="row.absolute"
              class="detail-date"
            > · {{ row.absolute }}</span>
          </p>
        </div>

        <div class="card-actions">
          <button
            type="button"
            class="icon-btn icon-btn-backup"
            :disabled="isBusy(row.host)"
            :title="`Back up ${row.shortName}`"
            :aria-label="`Back up ${row.host}`"
            @click="triggerBackup(row.host)"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M21 12a9 9 0 1 1-3-6.7" />
              <path d="M21 4v5h-5" />
            </svg>
          </button>
          <button
            type="button"
            class="icon-btn icon-btn-cleanup"
            :disabled="isBusy(row.host)"
            :title="`Clean up ${row.shortName}`"
            :aria-label="`Clean up ${row.host}`"
            @click="triggerCleanup(row.host)"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M4 7h16" />
              <path d="M10 11v6M14 11v6" />
              <path d="M6 7l1 13h10l1-13" />
              <path d="M9 7V4h6v3" />
            </svg>
          </button>
        </div>
      </article>
    </div>
  </div>
</template>

<style scoped>
.status-overview {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
  padding: var(--spacing-md) var(--spacing-xl) var(--spacing-xl);
  background-color: var(--bg-primary);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.attention-banner {
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  padding: 0.75rem var(--spacing-md);
  border-radius: 10px;
  background-color: var(--status-error-bg);
  border: 1px solid var(--status-error-border);
}

.attention-icon {
  width: 1.25rem;
  height: 1.25rem;
  flex-shrink: 0;
  color: var(--status-error);
}

.attention-text {
  flex: 1;
  min-width: 0;
}

.attention-headline {
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.attention-detail {
  font-size: var(--font-size-sm);
  color: var(--text-secondary);
}

.attention-action {
  flex-shrink: 0;
  padding: 0.375rem 0.75rem;
  font: inherit;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
  background-color: transparent;
  border: 1px solid var(--border-accent);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: var(--transition-fast);
}

.attention-action:hover {
  background-color: var(--bg-hover);
}

.action-message {
  padding: var(--spacing-sm) var(--spacing-md);
  background-color: var(--bg-secondary);
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  font-size: var(--font-size-sm);
  line-height: var(--line-height-normal);
}

.action-message.status-warning {
  background-color: var(--status-warning-bg);
  color: var(--status-warning);
  border: 1px solid var(--status-warning-border);
}

.action-message.status-error {
  background-color: var(--status-error-bg);
  color: var(--status-error);
  border: 1px solid var(--status-error-border);
}

.loading, .error, .empty {
  padding: var(--spacing-xl);
  text-align: center;
  background-color: var(--bg-tertiary);
  border-radius: 10px;
  border: 1px solid var(--border-secondary);
  color: var(--text-secondary);
  font-size: var(--font-size-base);
  line-height: var(--line-height-normal);
}

.error {
  color: var(--status-error);
}

.retry-btn {
  margin-left: var(--spacing-md);
  padding: var(--spacing-xs) var(--spacing-sm);
  background-color: var(--accent-primary);
  color: var(--text-on-accent);
  border: none;
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  transition: var(--transition-fast);
}

.retry-btn:hover {
  background-color: var(--accent-primary-hover);
}

.status-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(330px, 1fr));
  gap: var(--spacing-sm);
}

.status-card {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  min-height: 4.75rem;
  padding: var(--spacing-sm) var(--spacing-md);
  border: 1px solid var(--border-primary);
  border-left: 3px solid var(--border-primary);
  border-radius: 8px;
  background-color: var(--bg-tertiary);
  transition: background-color var(--transition-fast);
}

.status-card:hover {
  background-color: var(--bg-quaternary);
}

.status-card.status-success {
  border-left-color: var(--status-success);
}

.status-card.status-warning {
  border-left-color: var(--status-warning);
}

.status-card.status-error {
  border-left-color: var(--status-error);
}

.card-main {
  flex: 1;
  min-width: 0;
}

.host-name {
  margin: 0;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-normal);
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.host-short {
  font-weight: var(--font-weight-semibold);
  color: var(--text-primary);
}

.host-domain {
  display: inline-block;
  font-size: var(--font-size-xs);
  color: var(--text-muted);
}

.card-meta {
  margin-top: 2px;
  font-size: 0.8125rem;
}

.detail-value.status-success {
  color: var(--status-success);
}

.detail-value.status-warning {
  color: var(--status-warning);
}

.detail-value.status-error {
  color: var(--status-error);
}

.detail-date {
  color: var(--text-muted);
}

.card-actions {
  display: flex;
  gap: var(--spacing-xs);
  flex-shrink: 0;
}

.icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.875rem;
  height: 1.875rem;
  padding: 0;
  color: var(--text-muted);
  background-color: transparent;
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: var(--transition-fast);
}

.icon-btn svg {
  width: 0.9375rem;
  height: 0.9375rem;
}

.icon-btn:focus-visible,
.attention-action:focus-visible {
  outline: 2px solid var(--accent-primary);
  outline-offset: 2px;
}

.icon-btn-backup:hover:not(:disabled) {
  color: var(--accent-primary);
  border-color: var(--accent-primary);
  background-color: var(--bg-selected);
}

.icon-btn-cleanup:hover:not(:disabled) {
  color: var(--status-error);
  border-color: var(--status-error-border);
  background-color: var(--status-error-bg);
}

.icon-btn:disabled {
  cursor: not-allowed;
  opacity: 0.4;
}

@media (max-width: 768px) {
  .status-overview {
    padding: var(--spacing-md);
  }

  .status-grid {
    grid-template-columns: 1fr;
  }

  .attention-banner {
    flex-wrap: wrap;
  }

  .attention-text {
    flex-basis: calc(100% - 3rem);
  }

  .attention-action {
    margin-left: 2.25rem;
  }
}
</style>
