## Objetivo

Formalizar 3 fluxos de acesso no sistema Barão:
1. **Solicitação de acesso** por auto-cadastro no /auth (usuário fica pendente até admin aprovar).
2. **Aprovação granular pelo admin**: define role (incluindo nova **Vendedor**) + módulos específicos que o usuário pode acessar.
3. **Recuperação de senha por senha temporária** enviada por email (usuário troca no 1º login).

Escopo restrito a auth/usuários — **sem alterar** módulos de Móveis (congelados) nem lógica de negócio Madeiras.

---

## 1. Nova role "Vendedor" (11ª role oficial)

**Alterações:**
- Adicionar `VENDEDOR = 'vendedor'` no enum `OfficialRole` em `src/core/modules/users/types/officialRoles.ts`.
- Adicionar metadata: label "Vendedor", accessLevel 6, permissões padrão vazias (`canManageModules: []`) — porque **quem define o que ele acessa é o admin** na aprovação.
- Mapear para core role `'user'` no `mapOfficialRoleToCoreRole`.
- Atualizar `OFFICIAL_ROLES_ARRAY` e `mapLegacyRoleToOfficial` (legado 'vendedor' passa a apontar para 'vendedor' oficial em vez de 'colaborador').
- Nenhuma alteração no enum do banco (`core_user_role`) — mapeamento continua via camada frontend, como já é feito para os outros gerentes.

**Impacto:** o admin ao aprovar escolhe "Vendedor" no dropdown de roles e depois usa o `ModuleAccessConfigModal` (já existente) para marcar exatamente quais módulos/páginas o vendedor enxerga.

---

## 2. Fluxo de solicitação (auto-signup pendente)

**Estado atual:** `/auth` já tem signup; `AuthContext` já bloqueia login quando `status !== 'approved'` (exceto superadmin).

**Ajustes:**
- Confirmar que o trigger que cria linha em `core.profiles` no signup insere `status = 'pending'` (verificar via migration; se estiver `active`/`approved` por padrão, alterar default do trigger `handle_new_user`).
- Ajustar tela de login para, quando o signup for concluído, mostrar mensagem clara: **"Sua solicitação foi enviada. Aguarde a aprovação do administrador — você receberá um email quando o acesso for liberado."**
- Bloqueio de login pendente já retorna `AccessDenied`; adicionar mensagem específica "Aguardando aprovação" quando `status='pending'`.
- **Notificar admins**: nova edge function `notify-admin-new-signup` acionada pelo trigger `handle_new_user` (via `pg_net` ou chamada frontend após signup) que envia email para todos usuários com role admin_grupo/superadmin avisando "Novo pedido de acesso: <nome> <email> — aprovar em /gestao/usuarios".

---

## 3. Aprovação granular pelo admin

**Estado atual:** `UserApprovalModal` já aprova + define role. `UserPermissionsPanel` + `ModuleAccessConfigModal` já permitem marcar módulos.

**Ajustes:**
- No `UserApprovalModal`, após "Aprovar" com role selecionada, abrir automaticamente o `ModuleAccessConfigModal` para o admin marcar os módulos/páginas antes de finalizar (fluxo em 2 passos numa mesma modal).
- Ao concluir a aprovação, disparar edge function `notify-user-approved` que envia email ao usuário: **"Seu acesso foi aprovado como <role>. Faça login em <url>."**
- Se admin **rejeitar**, enviar email "Seu pedido de acesso foi recusado" (opcional — motivo digitado pelo admin).

---

## 4. Recuperação de senha por senha temporária

**Mudança de comportamento:** substituir o fluxo atual (link para `/reset-password`) por **geração de senha temporária enviada por email**, com obrigatoriedade de troca no 1º login.

**Backend (edge function nova `reset-password-temp`):**
- Recebe `{ email }`.
- Valida que o usuário existe em `core.profiles` e está `approved`.
- Gera senha aleatória forte (12 caracteres, alfanumérica + símbolos).
- Chama `supabase.auth.admin.updateUserById(userId, { password: novaSenha })` (usa `SERVICE_ROLE_KEY`).
- Marca flag `must_change_password = true` em `core.profiles` (nova coluna boolean default false).
- Envia email transacional com a senha temporária e instrução.
- Retorna sempre 200 genérico (não vazar existência de email).

**Schema:**
- Adicionar coluna `must_change_password boolean not null default false` em `core.profiles` via migration.

**Frontend:**
- Substituir o botão "Esqueci minha senha" em `Auth.tsx` para chamar a nova edge function em vez de `resetPasswordForEmail`.
- No `AuthContext`, após login bem-sucedido, se `must_change_password === true`, redirecionar imediatamente para `/reset-password` (já existente) e não permitir navegação para o app até trocar.
- Ao trocar com sucesso no `/reset-password`, setar `must_change_password = false`.

**Admin também pode disparar reset:** botão "Resetar senha" em `UserManagementPage` que chama a mesma edge function.

---

## 5. Emails (usar domínio já configurado)

Vou usar `email_domain--check_email_domain_status` para confirmar o domínio ativo e depois criar 4 templates transacionais em `supabase/functions/_shared/transactional-email-templates/`:

- `password-temp.tsx` — senha temporária + aviso de trocar.
- `signup-request-admin.tsx` — para admins, novo pedido de acesso.
- `access-approved.tsx` — para usuário aprovado.
- `access-rejected.tsx` — para usuário recusado (opcional).

Todos com **paleta verde Madeiras** (padrão do projeto).

Edge functions envolvidas usam o `send-transactional-email` já existente (setup_email_infra se necessário).

---

## Detalhes técnicos

**Migrations:**
```sql
-- 1. must_change_password
ALTER TABLE core.profiles ADD COLUMN must_change_password boolean NOT NULL DEFAULT false;

-- 2. trigger handle_new_user default 'pending' (se não estiver)
-- verificar e ajustar se necessário
```

**Novas edge functions:**
- `reset-password-temp` (verify_jwt=false; usa service role).
- `notify-admin-new-signup` (verify_jwt=false; disparada via trigger ou webhook pós-signup).
- `notify-user-approved` (verify_jwt=true; chamada do frontend após aprovação).

**Arquivos frontend a alterar:**
- `src/core/modules/users/types/officialRoles.ts` — nova role vendedor.
- `src/core/pages/Auth.tsx` — troca `resetPasswordForEmail` pela nova função + mensagem de signup.
- `src/core/systems/auth/context/AuthContext.tsx` — check `must_change_password` pós-login.
- `src/core/pages/ResetPassword.tsx` — ao salvar, limpar flag `must_change_password`.
- `src/core/modules/users/components/UserApprovalModal.tsx` — abrir `ModuleAccessConfigModal` em sequência + disparar email.
- `src/core/modules/users/pages/UserManagementPage.tsx` — botão "Resetar senha".

**Fora do escopo (explícito):**
- Nenhuma alteração em módulos Móveis (congelado 26/04/2026).
- Nenhuma alteração em Atendimento (congelado).
- Nenhuma alteração no enum `core_user_role` do banco.
- Sem refatoração global de auth.

---

## Checklist de entrega

1. Verificar status domínio email.
2. Migration: `must_change_password` + ajuste trigger signup.
3. Adicionar role `vendedor` no enum frontend.
4. Criar 3 edge functions + 4 templates.
5. Ajustar `Auth.tsx`, `AuthContext`, `ResetPassword`, `UserApprovalModal`, `UserManagementPage`.
6. Deploy edge functions.
7. Teste: signup → email admin → aprovação → email usuário → login → esqueci senha → email com senha temp → login → troca obrigatória.