import { afterEach, describe, expect, it, vi } from 'vitest';
import { getLoginErrorMessage, signInWithDeadline } from './loginFeedback';

describe('login feedback', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('translates invalid credentials and network failures', () => {
    expect(getLoginErrorMessage(new Error('Invalid login credentials'))).toContain('Email ou senha incorretos');
    expect(getLoginErrorMessage(new Error('Failed to fetch'))).toContain('conectar ao servidor');
  });

  it('rejects a stalled authentication request within the configured deadline', async () => {
    vi.useFakeTimers();
    const request = signInWithDeadline(() => new Promise(() => undefined), 1_000);
    const rejection = expect(request).rejects.toThrow('signIn timeout (1000ms)');

    await vi.advanceTimersByTimeAsync(1_000);

    await rejection;
  });
});
