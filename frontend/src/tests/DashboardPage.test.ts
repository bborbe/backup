import { describe, it, expect, vi, beforeEach } from 'vitest';
import { mount, flushPromises } from '@vue/test-utils';
import DashboardPage from '../pages/DashboardPage.vue';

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

describe('DashboardPage', () => {
  const localDate = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const isoDaysAgo = (days: number) =>
    localDate(new Date(Date.now() - days * 24 * 60 * 60 * 1000));

  const mountWithHosts = async () => {
    const { backupApiClient } = await import('../lib/BackupApiClient.ts');
    vi.mocked(backupApiClient.getStatus).mockResolvedValue({
      "crit-a.example.com": isoDaysAgo(6),
      "crit-b.example.com": isoDaysAgo(6),
      "warn-a.example.com": isoDaysAgo(1),
      "ok-a.example.com": isoDaysAgo(0),
    });
    const wrapper = mount(DashboardPage);
    await flushPromises();
    return wrapper;
  };

  const shownHosts = (wrapper: Awaited<ReturnType<typeof mountWithHosts>>) =>
    wrapper.findAll(".host-short").map((el) => el.text());

  const chip = (wrapper: Awaited<ReturnType<typeof mountWithHosts>>, key: string) =>
    wrapper.get(`.filter-chip.${key}`);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows one labelled filter per status with its host count', async () => {
    const wrapper = await mountWithHosts();

    expect(wrapper.findAll(".filter-label").map((el) => el.text())).toEqual(["All", "Critical", "Warning", "Healthy"]);
    expect(wrapper.findAll(".filter-count").map((el) => el.text())).toEqual(["4", "2", "1", "1"]);
    expect(wrapper.findAll(".filter-chip").map((el) => el.attributes("aria-label"))).toEqual([
      "All: 4 hosts",
      "Critical: 2 hosts",
      "Warning: 1 host",
      "Healthy: 1 host",
    ]);
  });

  it('starts on All and shows every host', async () => {
    const wrapper = await mountWithHosts();

    expect(chip(wrapper, "all").attributes("aria-pressed")).toBe("true");
    expect(shownHosts(wrapper)).toEqual(["crit-a", "crit-b", "warn-a", "ok-a"]);
  });

  it('shows only the hosts of the selected status, one status at a time', async () => {
    const wrapper = await mountWithHosts();

    await chip(wrapper, "warning").trigger("click");
    expect(shownHosts(wrapper)).toEqual(["warn-a"]);
    expect(chip(wrapper, "warning").attributes("aria-pressed")).toBe("true");
    expect(chip(wrapper, "all").attributes("aria-pressed")).toBe("false");

    await chip(wrapper, "healthy").trigger("click");
    expect(shownHosts(wrapper)).toEqual(["ok-a"]);
    expect(chip(wrapper, "warning").attributes("aria-pressed")).toBe("false");

    await chip(wrapper, "all").trigger("click");
    expect(shownHosts(wrapper)).toEqual(["crit-a", "crit-b", "warn-a", "ok-a"]);
  });

  it('selects the Critical filter from the attention banner', async () => {
    const wrapper = await mountWithHosts();

    await wrapper.get(".attention-action").trigger("click");

    expect(shownHosts(wrapper)).toEqual(["crit-a", "crit-b"]);
    expect(chip(wrapper, "critical").attributes("aria-pressed")).toBe("true");
  });

  it('counts a backup dated today as healthy just after local midnight', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(new Date(2026, 11, 19, 0, 30, 0));
      const { backupApiClient } = await import('../lib/BackupApiClient.ts');
      vi.mocked(backupApiClient.getStatus).mockResolvedValue({ "ok.example.com": "2026-12-19" });

      const wrapper = mount(DashboardPage);
      await flushPromises();

      expect(chip(wrapper, "healthy").attributes("aria-label")).toBe("Healthy: 1 host");
      expect(shownHosts(wrapper)).toEqual(["ok"]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('counts an impossible calendar date as critical', async () => {
    const { backupApiClient } = await import('../lib/BackupApiClient.ts');
    vi.mocked(backupApiClient.getStatus).mockResolvedValue({ "bad.example.com": "2026-02-31" });

    const wrapper = mount(DashboardPage);
    await flushPromises();

    expect(chip(wrapper, "critical").attributes("aria-label")).toBe("Critical: 1 host");
  });
});
