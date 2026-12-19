import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import { AxiosError } from 'axios';
import BackupStatusOverviewComponent from '../components/BackupStatusOverviewComponent.vue';

vi.mock("../lib/BackupApiClient.ts", () => {
  const client = {
    getStatus: vi.fn(),
    triggerBackup: vi.fn(),
    triggerCleanup: vi.fn(),
    triggerBackupAll: vi.fn(),
    triggerCleanupAll: vi.fn(),
  };
  return { default: client, backupApiClient: client, BackupApiClient: class {} };
});

describe('BackupStatusOverviewComponent', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const mockBackupAlreadyRunningError = (host: string) =>
    new AxiosError(
      "Request failed with status code 409",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      {
        status: 409,
        statusText: "Conflict",
        headers: {},
        config: {},
        data: {
          error: {
            code: "BACKUP_ALREADY_RUNNING",
            message: `backup for ${host} is already running`,
          },
        },
      } as never,
    );

  const mockCleanupAlreadyRunningError = (host: string) =>
    new AxiosError(
      "Request failed with status code 409",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      {
        status: 409,
        statusText: "Conflict",
        headers: {},
        config: {},
        data: {
          error: {
            code: "CLEANUP_ALREADY_RUNNING",
            message: `cleanup for ${host} is already running`,
          },
        },
      } as never,
    );

  const mockInternalError = (message: string) =>
    new AxiosError(
      "Request failed with status code 500",
      "ERR_INTERNAL_SERVER_ERROR",
      undefined,
      undefined,
      {
        status: 500,
        statusText: "Internal Server Error",
        headers: {},
        config: {},
        data: {
          error: {
            code: "INTERNAL_ERROR",
            message,
          },
        },
      } as never,
    );

  const mockTextPlainError = () =>
    new AxiosError(
      "Request failed with status code 500",
      "ERR_INTERNAL_SERVER_ERROR",
      undefined,
      undefined,
      {
        status: 500,
        statusText: "Internal Server Error",
        headers: {},
        config: {},
        data: "request failed: something broke\n",
      } as never,
    );

  it('shows warning severity for BACKUP_ALREADY_RUNNING conflict on per-host trigger', async () => {
    const { backupApiClient } = await import('../lib/BackupApiClient.ts');
    vi.mocked(backupApiClient.getStatus).mockResolvedValue({ "host1.example.com": "2024-01-01" });
    vi.mocked(backupApiClient.triggerBackup).mockRejectedValue(mockBackupAlreadyRunningError("host1.example.com"));

    const wrapper = mount(BackupStatusOverviewComponent);
    await flushPromises();

    await wrapper.findAll(".card-actions button")[0].trigger("click");
    await flushPromises();

    const messageEl = wrapper.get(".action-message");
    const text = messageEl.text();
    const classes = messageEl.classes();

    expect(text).toContain("host1.example.com");
    expect(text).toContain("already running");
    expect(text).not.toContain("Request failed with status code");
    expect(text).not.toContain("500");
    expect(classes).toContain("status-warning");
    expect(classes).not.toContain("status-error");
  });

  it('shows warning severity for CLEANUP_ALREADY_RUNNING conflict on per-host trigger', async () => {
    const { backupApiClient } = await import('../lib/BackupApiClient.ts');
    vi.mocked(backupApiClient.getStatus).mockResolvedValue({ "host1.example.com": "2024-01-01" });
    vi.mocked(backupApiClient.triggerCleanup).mockRejectedValue(mockCleanupAlreadyRunningError("host1.example.com"));

    const wrapper = mount(BackupStatusOverviewComponent);
    await flushPromises();

    await wrapper.findAll(".card-actions button")[1].trigger("click");
    await flushPromises();

    const messageEl = wrapper.get(".action-message");
    const text = messageEl.text();
    const classes = messageEl.classes();

    expect(text).toContain("host1.example.com");
    expect(text).toContain("already running");
    expect(classes).toContain("status-warning");
    expect(classes).not.toContain("status-error");
  });

  it('shows error severity for INTERNAL_ERROR on per-host backup trigger', async () => {
    const { backupApiClient } = await import('../lib/BackupApiClient.ts');
    vi.mocked(backupApiClient.getStatus).mockResolvedValue({ "host1.example.com": "2024-01-01" });
    vi.mocked(backupApiClient.triggerBackup).mockRejectedValue(
      mockInternalError("backup test-target failed: disk on fire")
    );

    const wrapper = mount(BackupStatusOverviewComponent);
    await flushPromises();

    await wrapper.findAll(".card-actions button")[0].trigger("click");
    await flushPromises();

    const messageEl = wrapper.get(".action-message");
    const text = messageEl.text();
    const classes = messageEl.classes();

    expect(text).toBe("backup test-target failed: disk on fire");
    expect(classes).toContain("status-error");
    expect(classes).not.toContain("status-warning");
  });

  it('shows error severity and transport message for text/plain failure on per-host backup trigger', async () => {
    const { backupApiClient } = await import('../lib/BackupApiClient.ts');
    vi.mocked(backupApiClient.getStatus).mockResolvedValue({ "host1.example.com": "2024-01-01" });
    vi.mocked(backupApiClient.triggerBackup).mockRejectedValue(mockTextPlainError());

    const wrapper = mount(BackupStatusOverviewComponent);
    await flushPromises();

    await wrapper.findAll(".card-actions button")[0].trigger("click");
    await flushPromises();

    const messageEl = wrapper.get(".action-message");
    const text = messageEl.text();
    const classes = messageEl.classes();

    expect(text).toBe("Request failed with status code 500");
    expect(text).not.toContain("undefined");
    expect(text.length).toBeGreaterThan(0);
    expect(classes).toContain("status-error");
  });

  it('shows warning severity for BACKUP_ALREADY_RUNNING conflict on trigger-all backup', async () => {
    const { backupApiClient } = await import('../lib/BackupApiClient.ts');
    vi.mocked(backupApiClient.getStatus).mockResolvedValue({ "host1.example.com": "2024-01-01" });
    vi.mocked(backupApiClient.triggerBackupAll).mockRejectedValue(mockBackupAlreadyRunningError("host1.example.com"));

    const wrapper = mount(BackupStatusOverviewComponent);
    await flushPromises();

    await (wrapper.vm as unknown as { triggerBackupAll: () => Promise<void> }).triggerBackupAll();
    await flushPromises();

    const messageEl = wrapper.get(".action-message");
    const text = messageEl.text();
    const classes = messageEl.classes();

    expect(text).toContain("host1.example.com");
    expect(text).toContain("already running");
    expect(classes).toContain("status-warning");
    expect(classes).not.toContain("status-error");
  });

  it('shows warning severity for CLEANUP_ALREADY_RUNNING conflict on trigger-all cleanup', async () => {
    const { backupApiClient } = await import('../lib/BackupApiClient.ts');
    vi.mocked(backupApiClient.getStatus).mockResolvedValue({ "host1.example.com": "2024-01-01" });
    vi.mocked(backupApiClient.triggerCleanupAll).mockRejectedValue(mockCleanupAlreadyRunningError("host1.example.com"));

    const wrapper = mount(BackupStatusOverviewComponent);
    await flushPromises();

    await (wrapper.vm as unknown as { triggerCleanupAll: () => Promise<void> }).triggerCleanupAll();
    await flushPromises();

    const messageEl = wrapper.get(".action-message");
    const text = messageEl.text();
    const classes = messageEl.classes();

    expect(text).toContain("host1.example.com");
    expect(text).toContain("already running");
    expect(classes).toContain("status-warning");
    expect(classes).not.toContain("status-error");
  });

  it('keeps success presentation unchanged with neutral styling', async () => {
    const { backupApiClient } = await import('../lib/BackupApiClient.ts');
    vi.mocked(backupApiClient.getStatus).mockResolvedValue({ "host1.example.com": "2024-01-01" });
    vi.mocked(backupApiClient.triggerBackup).mockResolvedValue({
      success: true,
      message: "backup host1.example.com completed",
    });

    const wrapper = mount(BackupStatusOverviewComponent);
    await flushPromises();

    await wrapper.findAll(".card-actions button")[0].trigger("click");
    await flushPromises();

    const messageEl = wrapper.get(".action-message");
    const text = messageEl.text();
    const classes = messageEl.classes();

    expect(text).toBe("backup host1.example.com completed");
    expect(classes).not.toContain("status-warning");
    expect(classes).not.toContain("status-error");
  });

  describe('layout', () => {
    const localDate = (date: Date) =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const isoDaysAgo = (days: number) =>
      localDate(new Date(Date.now() - days * 24 * 60 * 60 * 1000));

    it('lists critical hosts first, then warning, then healthy, each by name', async () => {
      const { backupApiClient } = await import('../lib/BackupApiClient.ts');
      vi.mocked(backupApiClient.getStatus).mockResolvedValue({
        "a-healthy.example.com": isoDaysAgo(0),
        "z-critical.example.com": isoDaysAgo(6),
        "m-warning.example.com": isoDaysAgo(1),
        "b-critical.example.com": isoDaysAgo(6),
      });

      const wrapper = mount(BackupStatusOverviewComponent);
      await flushPromises();

      expect(wrapper.findAll(".host-short").map((el) => el.text())).toEqual([
        "b-critical",
        "z-critical",
        "m-warning",
        "a-healthy",
      ]);
    });

    it('splits the hostname into a short name and a muted domain', async () => {
      const { backupApiClient } = await import('../lib/BackupApiClient.ts');
      vi.mocked(backupApiClient.getStatus).mockResolvedValue({
        "nuke-k3s-kafka-0.hm.example.com": isoDaysAgo(0),
        "localhost": isoDaysAgo(0),
      });

      const wrapper = mount(BackupStatusOverviewComponent);
      await flushPromises();

      expect(wrapper.findAll(".host-short").map((el) => el.text())).toEqual(["localhost", "nuke-k3s-kafka-0"]);
      expect(wrapper.findAll(".host-domain").map((el) => el.text())).toEqual(["", ".hm.example.com"]);
      expect(wrapper.findAll(".host-name").map((el) => el.attributes("title"))).toEqual([
        "localhost",
        "nuke-k3s-kafka-0.hm.example.com",
      ]);
    });

    it('shows the relative age together with the calendar date', async () => {
      const { backupApiClient } = await import('../lib/BackupApiClient.ts');
      vi.mocked(backupApiClient.getStatus).mockResolvedValue({ "host1.example.com": "2024-01-01" });

      const wrapper = mount(BackupStatusOverviewComponent);
      await flushPromises();

      const meta = wrapper.get(".card-meta").text();
      expect(meta).toContain("days ago");
      expect(meta).toContain("Mon, Jan 1");
    });

    it('names the shared failure date when every critical host stopped on the same day', async () => {
      const { backupApiClient } = await import('../lib/BackupApiClient.ts');
      vi.mocked(backupApiClient.getStatus).mockResolvedValue({
        "a.example.com": isoDaysAgo(6),
        "b.example.com": isoDaysAgo(6),
        "c.example.com": isoDaysAgo(0),
      });

      const wrapper = mount(BackupStatusOverviewComponent);
      await flushPromises();

      expect(wrapper.get(".attention-headline").text()).toBe("2 of 3 hosts haven\u2019t backed up in 6 days");
      expect(wrapper.get(".attention-detail").text()).toContain("they stopped together");
    });

    it('reports the oldest backup and hosts without any when critical hosts differ', async () => {
      const { backupApiClient } = await import('../lib/BackupApiClient.ts');
      vi.mocked(backupApiClient.getStatus).mockResolvedValue({
        "old.example.com": isoDaysAgo(9),
        "newer.example.com": isoDaysAgo(3),
        "never.example.com": "",
      });

      const wrapper = mount(BackupStatusOverviewComponent);
      await flushPromises();

      expect(wrapper.get(".attention-headline").text()).toBe("3 of 3 hosts haven\u2019t backed up in the last 2 days");
      const detail = wrapper.get(".attention-detail").text();
      expect(detail).toContain("Oldest backup: 9 days ago (old,");
      expect(detail).toContain("1 has no backup at all.");
    });

    it('shows no attention banner while every host is healthy or warning', async () => {
      const { backupApiClient } = await import('../lib/BackupApiClient.ts');
      vi.mocked(backupApiClient.getStatus).mockResolvedValue({
        "a.example.com": isoDaysAgo(0),
        "b.example.com": isoDaysAgo(1),
      });

      const wrapper = mount(BackupStatusOverviewComponent);
      await flushPromises();

      expect(wrapper.find(".attention-banner").exists()).toBe(false);
    });

    it('asks the page to show only critical hosts, and hides the button once it does', async () => {
      const { backupApiClient } = await import('../lib/BackupApiClient.ts');
      vi.mocked(backupApiClient.getStatus).mockResolvedValue({
        "a.example.com": isoDaysAgo(6),
        "b.example.com": isoDaysAgo(0),
      });

      const wrapper = mount(BackupStatusOverviewComponent);
      await flushPromises();

      await wrapper.get(".attention-action").trigger("click");
      expect(wrapper.emitted("show-critical")).toHaveLength(1);

      await wrapper.setProps({ filters: { total: false, healthy: false, warning: false, critical: true } });
      expect(wrapper.find(".attention-action").exists()).toBe(false);
      expect(wrapper.findAll(".host-short").map((el) => el.text())).toEqual(["a"]);
    });

    it('keeps the host list on screen while a refresh is loading', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      try {
        const { backupApiClient } = await import('../lib/BackupApiClient.ts');
        vi.mocked(backupApiClient.getStatus).mockResolvedValue({ "a.example.com": isoDaysAgo(0) });

        const wrapper = mount(BackupStatusOverviewComponent);
        await flushPromises();
        expect(wrapper.findAll(".status-card")).toHaveLength(1);

        // The 30-second refresh never answers; the existing tiles stay visible.
        vi.mocked(backupApiClient.getStatus).mockReturnValue(new Promise(() => {}));
        vi.advanceTimersByTime(30000);
        await flushPromises();

        expect(wrapper.find(".loading").exists()).toBe(false);
        expect(wrapper.findAll(".status-card")).toHaveLength(1);
      } finally {
        vi.useRealTimers();
      }
    });

    it('does not report a negative day count when a critical backup date is in the future', async () => {
      const { backupApiClient } = await import('../lib/BackupApiClient.ts');
      vi.mocked(backupApiClient.getStatus).mockResolvedValue({
        "a.example.com": isoDaysAgo(-1),
      });

      const wrapper = mount(BackupStatusOverviewComponent);
      await flushPromises();

      const headline = wrapper.get(".attention-headline").text();
      expect(headline).toBe("1 of 1 host hasn\u2019t backed up with a backup date in the future");
      expect(headline).not.toContain("-1");
      expect(wrapper.get(".attention-detail").text()).toContain("in the future");
    });

    it('keeps existing tiles visible and shows an error banner when a background refresh fails', async () => {
      vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
      try {
        const { backupApiClient } = await import('../lib/BackupApiClient.ts');
        vi.mocked(backupApiClient.getStatus).mockResolvedValue({ "a.example.com": isoDaysAgo(0) });

        const wrapper = mount(BackupStatusOverviewComponent);
        await flushPromises();
        expect(wrapper.findAll(".status-card")).toHaveLength(1);

        vi.mocked(backupApiClient.getStatus).mockRejectedValue(new Error("network down"));
        vi.advanceTimersByTime(30000);
        await flushPromises();

        expect(wrapper.find(".error").exists()).toBe(false);
        expect(wrapper.findAll(".status-card")).toHaveLength(1);
        expect(wrapper.get(".action-message").text()).toContain("network down");
      } finally {
        vi.useRealTimers();
      }
    });

    it('treats a backup dated today as healthy just after local midnight', async () => {
      vi.useFakeTimers({ toFake: ['Date'] });
      try {
        vi.setSystemTime(new Date(2026, 11, 19, 0, 30, 0));
        const { backupApiClient } = await import('../lib/BackupApiClient.ts');
        vi.mocked(backupApiClient.getStatus).mockResolvedValue({ "a.example.com": "2026-12-19" });

        const wrapper = mount(BackupStatusOverviewComponent);
        await flushPromises();

        expect(wrapper.get(".card-meta").text()).toContain("Today");
        expect(wrapper.find(".attention-banner").exists()).toBe(false);
      } finally {
        vi.useRealTimers();
      }
    });

    it('treats an impossible calendar date as invalid instead of rolling it over', async () => {
      const { backupApiClient } = await import('../lib/BackupApiClient.ts');
      vi.mocked(backupApiClient.getStatus).mockResolvedValue({ "a.example.com": "2026-02-31" });

      const wrapper = mount(BackupStatusOverviewComponent);
      await flushPromises();

      expect(wrapper.get(".card-meta").text()).toContain("Invalid date");
    });

    it('groups critical backups on the same calendar day even when their date strings differ', async () => {
      const { backupApiClient } = await import('../lib/BackupApiClient.ts');
      const sixDaysAgo = isoDaysAgo(6);
      vi.mocked(backupApiClient.getStatus).mockResolvedValue({
        "a.example.com": sixDaysAgo,
        "b.example.com": `${sixDaysAgo}T00:00:00`,
      });

      const wrapper = mount(BackupStatusOverviewComponent);
      await flushPromises();

      expect(wrapper.get(".attention-headline").text()).toBe("2 of 2 hosts haven\u2019t backed up in 6 days");
      expect(wrapper.get(".attention-detail").text()).toContain("they stopped together");
    });
  });
});
