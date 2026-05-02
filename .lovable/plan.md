
## Auditoria do fluxo de Recursos Humanos (Madeiras + Móveis)

Esta é uma auditoria estritamente de leitura. Nenhum arquivo, banco ou função foi alterado. Abaixo está o que está realmente acontecendo, com evidências, e o plano de correção a executar **após sua aprovação**.

---

### 1. O que existe hoje no RH

**Rota e UI**
- Rota: `/rh` → `src/modules/gestao/rh/nicho/madereira/pages/RH.tsx` (mesma página atende Madeiras e Móveis).
- Abas: Pipeline, Controle de Ponto, Novo Registro, Funcionários, Banco de Talentos, Entrevistas, Processo Seletivo, Relatórios.
- Componentes principais (ativos):
  - `EmployeeForm.tsx`, `EmployeeDetails.tsx`, `TalentPool.tsx`, `CandidateForm.tsx`, `CandidateDetails.tsx`, `InterviewManager.tsx`, `InterviewForm.tsx`, `InterviewEvaluation.tsx`, `SelectionProcess.tsx`, `HRReports.tsx`, `InterviewPipeline.tsx`, `PipelineStats.tsx`, `CredentialsMonitorPanel.tsx`.
- Existe uma versão `RHAlt.tsx` apontando para `.../rh/components/*` (caminho que não existe mais). Ela **não está em uso** pela rota (`routes.ts` aponta só para `RH.tsx`), mas continua no repositório como código morto.

**Edge Functions**
- `create-employee-user` — cria/vincula auth user + `core.profiles` + `core.core_user_companies` + `core.user_roles_legacy`. Código está coerente com o schema atual.
- `user-management` — ações `approve_user`, `reject_user`, `create_user`, `delete_user`. Foi reescrita para usar `supabase.schema('core')` e `supabase.schema('mod_rh')`. **Esta é a raiz do erro 500 atual** (ver §3).
- `resend-employee-credentials` — chamada em RH.tsx, mas **não existe pasta** em `supabase/functions/`. Botão “Reenviar Credenciais” quebra com 404 quando clicado.

**Tabelas e views (estado real do banco)**
- Base real: `mod_rh.employees`, `mod_rh.candidates`, `mod_rh.interviews` (existem).
- Views públicas: `public.vw_mod_rh_funcionarios`, `public.vw_mod_rh_candidatos`, `public.vw_mod_rh_entrevistas`, `public.vw_mod_rh_controle_ponto`, `public.vw_mod_rh_historico_funcionario`.
- Tabela legada `public.hr_employees` (criada em migrations de out/2025) ainda existe no histórico de migrations, mas **não é usada por nenhum componente atual** — todos usam `TABLES.RH_EMPLOYEES = 'vw_mod_rh_funcionarios'`. Não é “tabela duplicada” do ponto de vista do app, é resíduo histórico.
- `mod_rh.candidates` tem `hub_company_id` (nullable) e **não tem** `company_id`. A view `vw_mod_rh_candidatos` também só expõe `hub_company_id`.
- `mod_rh.employees.id` tem `DEFAULT gen_random_uuid()`. A regra `rule_vw_mod_rh_funcionarios_insert` no banco hoje **já usa** `COALESCE(NEW.id, gen_random_uuid())` (confirmado em `pg_rewrite`). O fix anterior está aplicado.

---

### 2. PostgREST — schemas expostos (descoberta crítica)

O cliente Supabase REST só pode usar os schemas listados em `config.toml` → `[api].schemas`. Hoje:

```text
schemas        = ["public", "storage", "graphql_public", "core"]
```

Mas a mensagem de erro em runtime das Edge Functions diz:

```text
The schema must be one of the following:
public, mod_finance, storage, graphql_public, mod_stock
```

Ou seja: o ambiente em produção (PostgREST do Supabase Cloud) **NÃO tem `core` exposto**, apesar do `config.toml` no repo dizer o contrário. E `mod_rh` também não está exposto. O `config.toml` local diverge do projeto remoto.

Consequência direta:
- Qualquer chamada `supabase.schema('core').from(...)` ou `supabase.schema('mod_rh').from(...)` em Edge Function falha com `PGRST106`.
- Por isso TODOS os passos de limpeza do `delete_user` são silenciosamente abortados, e o `auth.admin.deleteUser` quebra com 500 por FK pendente em `core.profiles.approved_by` (e outras).

---

### 3. Erros confirmados, com causa raiz

#### A) Excluir funcionário → “Edge Function returned a non-2xx status code”
- Logs (`user-management`) mostram 5 warnings PGRST106 + `AuthApiError: Database error deleting user (500)`.
- **Causa real**: a função tenta acessar `core.*` e `mod_rh.*` pelo PostgREST, mas esses schemas não estão expostos no projeto remoto. Limpeza não acontece e o auth.admin.deleteUser quebra por FK.
- O fix anterior (ordem de limpeza) é correto **conceitualmente**, mas a execução nunca acontece pelo motivo acima.

#### B) Cadastrar funcionário → “null value in column id of relation employees”
- A regra atual no banco já tem `COALESCE(NEW.id, gen_random_uuid())` (verifiquei em `pg_rewrite`).
- Hipóteses para o erro continuar aparecendo:
  1. Cache do PostgREST não recarregou após a migration (precisa `NOTIFY pgrst, 'reload schema'` ou redeploy).
  2. O usuário testou antes do deploy efetivo terminar.
  3. (Improvável) Algum trigger/rule paralelo em outra rota grava direto na tabela.
- Plano: forçar reload do PostgREST e revalidar com 1 cadastro real; se persistir, inspecionar triggers/rules adicionais.

#### C) Cadastrar candidato → erro
- `CandidateForm.tsx` faz:
  ```ts
  supabase.from('mod_rh_candidatos').insert({
    ...formData, skills, company_id: companyId, created_by: profile.id
  })
  ```
  Três problemas:
  1. **Tabela errada**: `mod_rh_candidatos` não existe no `public` exposto. A view correta é `vw_mod_rh_candidatos` (alias `TABLES.RH_CANDIDATES`).
  2. **Coluna inexistente**: `company_id` não existe na tabela base nem na view; o correto é `hub_company_id`.
  3. **created_by**: hoje passa `profile.id` (PK de `core.profiles`). A coluna `mod_rh.candidates.created_by` é `uuid NOT NULL` sem default e historicamente é `auth.users.id` (igual aos demais módulos). Se a FK apontar para `auth.users`, vai quebrar.

#### D) Listar candidatos / Pipeline / Processo Seletivo
- `TalentPool.tsx`, `SelectionProcess.tsx`, `InterviewManager.tsx` consultam `mod_rh_candidatos` / `mod_rh_entrevistas` filtrando por `company_id`. Pelos motivos acima (tabela inexistente em public + coluna errada), **todas as listagens estão quebradas em ambas as empresas**.
- `InterviewManager` ainda usa join `interviewer:core_profiles(name)` — `core_profiles` também não é exposta no PostgREST do projeto; precisa ir via `vw_core_profiles`.

#### E) “Reenviar credenciais”
- Botão em `RH.tsx` chama `supabase.functions.invoke('resend-employee-credentials', ...)`, mas a função **não existe** em `supabase/functions/`. Status 404 quando acionado. (No backend NestJS existe um service homônimo, mas não há edge function correspondente.)

#### F) Componentes alternativos quebrados
- `RHAlt.tsx` importa de `@/modules/gestao/rh/nicho/madereira/rh/components/...` — esse subdiretório `rh/` não existe. Não está em uso pela rota, mas é “arquivo morto” no projeto.

---

### 4. Tabelas “duplicadas” — diagnóstico
- **Não há duplicidade ativa**. O que existe é resíduo histórico:
  - `public.hr_employees` (criada em migrations de out/2025) — sem uso atual no código.
  - `mod_rh.employees` + `vw_mod_rh_funcionarios` — caminho único do app.
  - `mod_rh.candidates` + `vw_mod_rh_candidatos` — caminho oficial; o app está usando o nome errado (`mod_rh_candidatos` sem `vw_`).
- Recomendação: manter `mod_rh.*` + `vw_mod_rh_*` como única fonte; tratar `public.hr_employees` como deprecated (não apagar agora).

---

### 5. Plano de correção (a executar após aprovação)

Tudo abaixo é cirúrgico, restrito a RH e edge functions, sem tocar Móveis nem outros módulos.

**5.1 Edge Function `user-management` (corrige exclusão)**
- Trocar `supabase.schema('core').from('profiles')` etc. por chamadas via views públicas existentes:
  - `core.profiles` → `public.vw_core_profiles` (UPDATE/DELETE/SELECT já suportados pelas regras existentes).
  - `core.core_user_companies` → `public.vw_core_user_companies`.
  - `core.user_roles_legacy` → `public.vw_core_user_roles` (ou criar uma view dedicada se necessário).
  - `mod_rh.employees` → `public.vw_mod_rh_funcionarios` (DELETE já suportado pela `rule_vw_mod_rh_funcionarios_delete`).
- Alternativa preferida (mais robusta): criar uma RPC `security definer` `core.delete_user_full(uuid)` que faz toda a limpeza ordenada num único call e retorna ok/err. Edge function só chama a RPC e depois `auth.admin.deleteUser`.
- Manter as travas de auto-deleção e proteção do superadmin.

**5.2 Migration / config: expor schemas certos (opcional, recomendado)**
- Atualizar `supabase/config.toml` para refletir a realidade e, no projeto remoto, expor `core` e `mod_rh` em PostgREST (ou aceitar a estratégia de só usar views públicas — preferida porque mantém RLS/security_invoker padronizados).
- Após qualquer mudança, emitir `NOTIFY pgrst, 'reload schema'`.

**5.3 `CandidateForm.tsx` (corrige cadastro de candidato)**
- Trocar `from('mod_rh_candidatos')` por `from(TABLES.RH_CANDIDATES)` (`vw_mod_rh_candidatos`).
- Trocar `company_id` por `hub_company_id`.
- Para `created_by`, usar `user.id` (auth user) — alinhado com o padrão do módulo.
- Validar `companyId` antes do insert (mostrar erro amigável se ausente).

**5.4 `TalentPool.tsx`, `SelectionProcess.tsx`, `InterviewManager.tsx` (corrige listagens)**
- Trocar `mod_rh_candidatos` → `vw_mod_rh_candidatos` (`TABLES.RH_CANDIDATES`).
- Trocar `mod_rh_entrevistas` → `vw_mod_rh_entrevistas` (`TABLES.RH_INTERVIEWS`).
- Trocar filtro `company_id` por `hub_company_id`.
- No `InterviewManager`, trocar embed `interviewer:core_profiles(name)` por `interviewer:vw_core_profiles(name)` ou buscar interviewer separadamente via `vw_core_profiles`.

**5.5 `CandidateDetails.tsx`**
- Trocar `from('candidates')` por `from(TABLES.RH_CANDIDATES)` (atualmente usa nome legado).

**5.6 Botão “Reenviar Credenciais” em `RH.tsx`**
- Decidir: (a) criar a edge function `resend-employee-credentials` espelhando a lógica do `ResendEmployeeCredentialsService` do backend NestJS, ou (b) ocultar/desabilitar o botão até a função existir.
- Recomendado: criar a edge function (pequena), pois o backend NestJS pode estar desligado em produção (ver core memory `backend-connection-guard`).

**5.7 Confirmar cadastro de funcionário sem erro de id**
- Após (5.1) deployar, executar `NOTIFY pgrst, 'reload schema'` via migration.
- Testar cadastro com e sem e-mail nas duas empresas.

**5.8 Limpeza de código morto (opcional, só com aprovação)**
- Marcar `RHAlt.tsx` e `RHPage.tsx` como deprecated ou removê-los, e referenciar isso em memória.

---

### 6. Testes manuais (depois das correções)

Para Madeiras **e** Móveis (alternar empresa no seletor):
1. Cadastrar funcionário sem e-mail → aparece na lista, sem erro.
2. Cadastrar funcionário com e-mail novo → cria auth user + vínculo.
3. Cadastrar funcionário com e-mail já existente → adiciona vínculo extra.
4. Excluir funcionário sem `user_id` → some sem chamar edge function.
5. Excluir funcionário com `user_id` → edge function 200 e auth user removido.
6. Reenviar credenciais (após criar a edge function) → toast verde + e-mail recebido.
7. Cadastrar candidato → aparece em Banco de Talentos.
8. Listar Banco de Talentos / Processo Seletivo / Entrevistas → carregam sem erro.
9. Pipeline e Relatórios → renderizam sem console errors.

Logs a observar: `user-management`, `create-employee-user`, `resend-employee-credentials`, postgres logs.

---

### 7. Fora de escopo (não tocar)
- Móveis (congelado em 26/04/2026) — apenas as correções compartilhadas (edge functions + views) terão efeito colateral positivo, sem mudar UX.
- Atendimento (frozen).
- Schemas e RLS de outros módulos.
- Tabela legada `public.hr_employees` (manter como está).
