export type IdleHandle = number;

export function scheduleIdle(fn: () => void, timeoutMs = 0): IdleHandle {
  const anyWin = window as unknown;
  if (typeof anyWin.requestIdleCallback === 'function') {
    return anyWin.requestIdleCallback(fn, { timeout: timeoutMs });
  }
  const h = window.setTimeout(fn, timeoutMs || 1) as unknown as number;
  return h;
}

export function cancelIdle(handle: IdleHandle) {
  const anyWin = window as unknown;
  if (typeof anyWin.cancelIdleCallback === 'function') {
    anyWin.cancelIdleCallback(handle);
    return;
  }
  window.clearTimeout(handle as unknown as number);
}


