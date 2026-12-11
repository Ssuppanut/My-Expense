import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MIN_ITEMS,
  REMIND_AFTER_DAYS,
  SNOOZE_DAYS,
  saveBackupFile,
  shouldRemindBackup,
  snoozeUntil,
} from '@/lib/backup';

const today = '2026-12-10';
const base = { txCount: 20, today };

describe('backup reminder rule', () => {
  it('reminds when there has never been a backup and there is data', () => {
    expect(shouldRemindBackup(base)).toBe(true);
  });
  it('does not remind when there is little data', () => {
    expect(shouldRemindBackup({ ...base, txCount: MIN_ITEMS - 1 })).toBe(false);
    expect(shouldRemindBackup({ ...base, txCount: MIN_ITEMS })).toBe(true);
  });
  it('does not remind when turned off', () => {
    expect(shouldRemindBackup({ ...base, off: true })).toBe(false);
  });
  it('waits until the last backup is old enough', () => {
    expect(shouldRemindBackup({ ...base, lastBackup: '2026-12-09' })).toBe(false);
    expect(shouldRemindBackup({ ...base, lastBackup: '2026-11-11' })).toBe(false); // 29 days
    expect(shouldRemindBackup({ ...base, lastBackup: '2026-11-10' })).toBe(true); // 30 days
    expect(REMIND_AFTER_DAYS).toBe(30);
  });
  it('stays hidden while snoozed, and returns on the snooze day', () => {
    const until = snoozeUntil(today);
    expect(until).toBe('2026-12-17');
    expect(SNOOZE_DAYS).toBe(7);
    expect(shouldRemindBackup({ ...base, snoozedUntil: until })).toBe(false);
    expect(shouldRemindBackup({ ...base, snoozedUntil: until, today: '2026-12-16' })).toBe(false);
    expect(shouldRemindBackup({ ...base, snoozedUntil: until, today: '2026-12-17' })).toBe(true);
  });
});

describe('saveBackupFile', () => {
  const realShare = Object.getOwnPropertyDescriptor(navigator, 'share');
  const realCanShare = Object.getOwnPropertyDescriptor(navigator, 'canShare');
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    for (const [k, d] of [
      ['share', realShare],
      ['canShare', realCanShare],
    ] as const) {
      if (d) Object.defineProperty(navigator, k, d);
      else delete (navigator as unknown as Record<string, unknown>)[k];
    }
  });

  const setup = (opts: { touch: boolean; share?: () => Promise<void>; canShare?: boolean }) => {
    vi.stubGlobal(
      'matchMedia',
      vi
        .fn()
        .mockReturnValue({ matches: opts.touch, addEventListener() {}, removeEventListener() {} }),
    );
    Object.defineProperty(navigator, 'share', { value: opts.share, configurable: true });
    Object.defineProperty(navigator, 'canShare', {
      value: opts.share ? () => opts.canShare !== false : undefined,
      configurable: true,
    });
    const click = vi.fn();
    vi.stubGlobal('URL', { ...URL, createObjectURL: () => 'blob:x', revokeObjectURL() {} });
    const create = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const el = create(tag);
      if (tag === 'a') el.click = click;
      return el;
    });
    return click;
  };

  it('opens the share sheet on a touch device', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const click = setup({ touch: true, share });
    expect(await saveBackupFile('b.json', '{}')).toBe('shared');
    expect(share).toHaveBeenCalledOnce();
    expect(click).not.toHaveBeenCalled();
  });
  it('treats closing the share sheet as a cancel, not a failure', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('x', 'AbortError'));
    const click = setup({ touch: true, share });
    expect(await saveBackupFile('b.json', '{}')).toBe('cancelled');
    expect(click).not.toHaveBeenCalled();
  });
  it('downloads when sharing fails for another reason', async () => {
    const share = vi.fn().mockRejectedValue(new DOMException('x', 'NotAllowedError'));
    const click = setup({ touch: true, share });
    expect(await saveBackupFile('b.json', '{}')).toBe('downloaded');
    expect(click).toHaveBeenCalledOnce();
  });
  it('downloads on a desktop even when sharing exists', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const click = setup({ touch: false, share });
    expect(await saveBackupFile('b.json', '{}')).toBe('downloaded');
    expect(share).not.toHaveBeenCalled();
    expect(click).toHaveBeenCalledOnce();
  });
  it('downloads when files cannot be shared', async () => {
    const share = vi.fn();
    const click = setup({ touch: true, share, canShare: false });
    expect(await saveBackupFile('b.json', '{}')).toBe('downloaded');
    expect(click).toHaveBeenCalledOnce();
  });
});
