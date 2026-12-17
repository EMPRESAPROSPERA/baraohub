export const MIN_PASSWORD_LENGTH = 8;

const OFFICIAL_PROFILE_TYPES = new Set([
  "superadmin",
  "admin_grupo",
  "gerente_geral",
  "gerente_comercial",
  "gerente_financeiro",
  "gerente_marketing",
  "gerente_rh",
  "gerente_producao",
  "gerente_logistica",
  "vendedor",
  "colaborador",
]);

export const isValidTemporaryPassword = (
  password: unknown,
): password is string =>
  typeof password === "string" && password.length >= MIN_PASSWORD_LENGTH;

export const isSupportedOfficialProfileType = (
  profileType: unknown,
): profileType is string =>
  typeof profileType === "string" && OFFICIAL_PROFILE_TYPES.has(profileType);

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
