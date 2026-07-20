export const MIN_PASSWORD_LENGTH = 8;

export const isValidTemporaryPassword = (
  password: unknown,
): password is string =>
  typeof password === "string" && password.length >= MIN_PASSWORD_LENGTH;

export const canAssignCoreRole = (
  callerRole: string | null | undefined,
  targetRole: string,
) =>
  callerRole === "superadmin" ||
  (targetRole !== "superadmin" && targetRole !== "admin");

export const canManageTargetCoreRole = (
  callerRole: string | null | undefined,
  targetRole: string | null | undefined,
) =>
  callerRole === "superadmin" ||
  ((callerRole === "admin" || callerRole === "admin_grupo") &&
    targetRole !== "superadmin" &&
    targetRole !== "admin" &&
    targetRole !== "admin_grupo");
