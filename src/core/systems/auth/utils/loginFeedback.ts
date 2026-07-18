export const SIGN_IN_TIMEOUT_MS = 15_000;

export const getLoginErrorMessage = (error: unknown): string => {
  const message = error instanceof Error
    ? error.message
    : String((error as { message?: unknown } | null)?.message ?? error ?? '');
  const normalizedMessage = message.toLowerCase();

  if (normalizedMessage.includes('invalid login')) {
    return "Email ou senha incorretos. Se é seu primeiro acesso, clique em 'Esqueci minha senha' para receber uma senha temporária.";
  }

  if (normalizedMessage.includes('email not confirmed')) {
    return 'Seu email ainda não foi confirmado. Verifique sua caixa de entrada.';
  }

  if (normalizedMessage.includes('timeout') || normalizedMessage.includes('timed out')) {
    return 'O servidor demorou para responder. Verifique sua conexão e tente novamente.';
  }

  if (/failed to fetch|network|load failed|connection/.test(normalizedMessage)) {
    return 'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.';
  }

  return message || 'Não foi possível concluir o login. Tente novamente.';
};

export const signInWithDeadline = async <T>(
  operation: () => PromiseLike<T>,
  timeoutMs = SIGN_IN_TIMEOUT_MS,
): Promise<T> => {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      Promise.resolve().then(operation),
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(
          () => reject(new Error(`[AUTH] signIn timeout (${timeoutMs}ms)`)),
          timeoutMs,
        );
      }),
    ]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
};
