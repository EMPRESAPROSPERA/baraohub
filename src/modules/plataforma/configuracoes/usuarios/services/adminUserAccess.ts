export const TEMPORARY_PASSWORD_MIN_LENGTH = 8;

export type CreatePanelUserInput = {
  name: string;
  email: string;
  password: string;
  companyId: string;
  role: string;
};

export type UpdatePanelUserAccessInput = {
  userId: string;
  role: string;
  companyIds: string[];
};

export const createInternalLoginIdentifier = (
  name: string,
  uniqueToken = crypto.randomUUID().replace(/-/g, ""),
) => {
  const slug = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/^\.|\.$/g, "") || "colaborador";

  return `${slug}.${uniqueToken.toLowerCase()}@acesso.grupoobarao.com.br`;
};

const requireTemporaryPassword = (password: string) => {
  if (password.length < TEMPORARY_PASSWORD_MIN_LENGTH) {
    throw new Error(
      `A senha temporária deve ter ao menos ${TEMPORARY_PASSWORD_MIN_LENGTH} caracteres.`,
    );
  }
};

export const buildCreatePanelUserRequest = (input: CreatePanelUserInput) => {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();

  if (!name) throw new Error("Informe o nome do colaborador.");
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    throw new Error("Informe um identificador de acesso no formato de e-mail.");
  }
  if (!input.companyId) throw new Error("Selecione a empresa do colaborador.");
  if (!input.role) throw new Error("Selecione a função do colaborador.");
  requireTemporaryPassword(input.password);

  return {
    action: "create_user",
    userData: {
      name,
      email,
      password: input.password,
      company_id: input.companyId,
      role: input.role,
      status: "approved",
      allow_existing: false,
    },
  } as const;
};

export const buildTemporaryPasswordRequest = (
  userId: string,
  password: string,
) => {
  if (!userId) throw new Error("Selecione um usuário.");
  requireTemporaryPassword(password);

  return {
    action: "set_temporary_password",
    userId,
    userData: { password },
  } as const;
};

export const buildUpdatePanelUserAccessRequest = (
  input: UpdatePanelUserAccessInput,
) => {
  const companyIds = [...new Set(input.companyIds.filter(Boolean))];
  if (!input.userId) throw new Error("Selecione um usuário.");
  if (!input.role) throw new Error("Selecione a função do colaborador.");
  if (companyIds.length === 0) {
    throw new Error("Selecione ao menos uma empresa para o colaborador.");
  }

  return {
    action: "update_user_access",
    userId: input.userId,
    userData: {
      role: input.role,
      company_ids: companyIds,
    },
  } as const;
};

export const getUserManagementErrorMessage = async (
  error: unknown,
  data?: { error?: string } | null,
) => {
  if (data?.error) return data.error;

  const fallback = error instanceof Error ? error.message : "Operação não concluída.";
  const context = (error as { context?: Response } | null)?.context;
  if (!context || typeof context.clone !== "function") return fallback;

  try {
    const body = (await context.clone().json()) as { error?: string };
    return body.error || fallback;
  } catch {
    return fallback;
  }
};
