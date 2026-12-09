import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { DESKTOP_QUERY, useIsDesktop } from '@/hooks/useIsDesktop';

function mockMatchMedia(initial: boolean) {
  let matches = initial;
  const listeners = new Set<() => void>();
  const mq = {
    get matches() {
      return matches;
    },
    media: DESKTOP_QUERY,
    addEventListener: (_: string, cb: () => void) => listeners.add(cb),
    removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
  };
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => mq),
  );
  return {
    set(next: boolean) {
      matches = next;
      listeners.forEach((l) => l());
    },
    listeners,
  };
}

afterEach(() => vi.unstubAllGlobals());

describe('useIsDesktop', () => {
  it('reads the value synchronously on the first render', () => {
    mockMatchMedia(true);
    const seen: boolean[] = [];
    renderHook(() => seen.push(useIsDesktop()));
    expect(seen[0]).toBe(true);
  });

  it('is false below 768 px and updates when the viewport changes', () => {
    const media = mockMatchMedia(false);
    const { result, unmount } = renderHook(() => useIsDesktop());
    expect(result.current).toBe(false);
    act(() => media.set(true));
    expect(result.current).toBe(true);
    act(() => media.set(false));
    expect(result.current).toBe(false);
    unmount();
    expect(media.listeners.size).toBe(0);
  });

  it('uses the md breakpoint', () => {
    expect(DESKTOP_QUERY).toBe('(min-width: 768px)');
  });
});
