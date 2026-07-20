export const requiresPasswordChange = (
  userMetadata: Record<string, unknown> | null | undefined,
  profileFlag: unknown,
) => userMetadata?.must_change_password === true || profileFlag === true;
