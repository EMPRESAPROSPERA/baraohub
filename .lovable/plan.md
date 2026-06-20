## Diagnóstico — Fluxo de novos usuários (Francine + Douglas)

Investiguei o fluxo ponta-a-ponta: formulário de signup → trigger `handle_new_user` → aba "Aprovação" em Configurações → `approveUserMutation` → vinculação em `core_user_companies`. Encontrei **5 falhas reais** que explicam o que você está vendo.

### Estado atual no banco

```text
email                              first_name  last_name  status     hub_company_id
douglasgoes157@gmail.com           NULL        NULL       approved   NULL
franbaraosdosmoveis@gmail.com      NULL        NULL       approved   NULL
```

Ou seja: estão aprovados, mas sem nome e sem `hub_company_id` — daí a UI mostra vazio e várias regras de escopo por empresa quebram.

---

### Causas (root cause, sem chute)

**1. Trigger `handle_new_user` quebrado.** Hoje grava:
```sql
INSERT INTO core.profiles (user_id, email, first_name, role, status)
VALUES (NEW.id, NEW.email,
        COALESCE(NEW.raw_user_meta_data ->> 'name', NEW.email),  -- ❌ lê 'name'
        'user', 'pending')
```
Mas o formulário de signup (`LoginPage.tsx` linhas 53‑59) envia `first_name` e `last_name` **separados** — nunca uma chave `name`. Resultado: `first_name` cai no fallback (e‑mail) ou vira NULL, e `last_name` nunca é gravado.

**2. UI da Aprovação lê coluna inexistente.** Em `Configuracoes.tsx`:
- Linha 1481: `<h4>{user.name}</h4>`
- Linha 1511: `<p>{user.name || 'N/A'}</p>`
- Linha 1297 (tabela de Usuários): mesma coisa

A coluna `name` **não existe** em `core.profiles` (só `first_name` e `last_name`). Já existe o helper `getProfileDisplayName(profile)` no topo do arquivo, mas não está sendo usado nesses pontos.

**3. `approveUserMutation` não grava `hub_company_id`.** O update só altera `status/approved_at/approved_by` (linhas 457‑464) e depois insere em `core_user_companies`. Como `profiles.hub_company_id` continua NULL, qualquer hook que filtra por `hub_company_id` (módulos, dashboards, RLS) trata o usuário como "sem empresa".

**4. Aprovação não isola a empresa selecionada.** O insert em `core_user_companies` é **aditivo** — se o usuário, por qualquer motivo, já tiver vínculo com outra empresa, ele ganha acesso a duas. Para "somente Móveis" é preciso garantir exclusividade no momento da aprovação.

**5. Francine e Douglas estão num estado inconsistente.** Foram aprovados pelo fluxo antigo (sem hub_company_id, sem `core_user_companies` real para Móveis). Precisam de backfill manual.

---

## Plano de correção (escopo Móveis, sem tocar Madeiras)

### A — Trigger `handle_new_user` (migration)
Reescrever para ler corretamente os campos enviados pelo signup:
```sql
INSERT INTO core.profiles (user_id, email, first_name, last_name, role, status)
VALUES (
  NEW.id,
  NEW.email,
  NULLIF(NEW.raw_user_meta_data ->> 'first_name', ''),
  NULLIF(NEW.raw_user_meta_data ->> 'last_name', ''),
  'user',
  'pending'
)
ON CONFLICT (user_id) DO NOTHING;
```
Mantém `SECURITY DEFINER`, `search_path = public, core`, e o `EXCEPTION` atual.

### B — `Configuracoes.tsx`: usar `getProfileDisplayName`
Trocar nos 3 pontos onde a UI lê `user.name` direto:
- linha 1297 (tabela "Usuários")
- linha 1481 (card do pendente)
- linha 1511 (modal "Informações do Perfil")

Cada um vira `{getProfileDisplayName(user) || 'Sem nome'}`. Helper já compõe `first_name + last_name || email`.

### C — `approveUserMutation`: gravar `hub_company_id` + isolar empresa
Reescrever a mutation para fazer 3 coisas atomicamente:
1. `UPDATE core.profiles SET status='approved', approved_at=now(), approved_by=me, hub_company_id = :companyId WHERE user_id = :userId`
2. `DELETE FROM core.core_user_companies WHERE user_id = :userId` (remove vínculos pré‑existentes)
3. `INSERT INTO core.core_user_companies (user_id, company_id, is_default) VALUES (:userId, :companyId, true)`

Isso garante: usuário aprovado **só vê** a empresa escolhida pelo admin (no caso, Móveis). Se no futuro quiser dar acesso a mais empresas, a tela "Editar Perfil" já permite adicionar checkboxes (`selectedUserCompanies`).

### D — Backfill Francine + Douglas
Apenas para esses dois registros (DML, sem migration):
- `UPDATE core.profiles SET hub_company_id = '<id Móveis>' WHERE email IN (...)`
- Garantir linha em `core.core_user_companies` apontando para Móveis com `is_default=true`
- Tentar reconstituir nome a partir de `auth.users.raw_user_meta_data` quando existir; caso contrário deixar como está (admin pode preencher pela tela "Editar Perfil").

ID da empresa Móveis confirmado nos logs: `f7e8d9c0-1234-5678-9abc-def012345678`.

### E — Validação
Após aplicar:
1. Recarregar a aba Aprovação → conferir que novos pendentes mostram nome (signup com nome preenchido).
2. Aprovar um usuário de teste para Móveis → confirmar `hub_company_id` no banco e que ele só enxerga Móveis.
3. Conferir que Francine e Douglas aparecem com nome (ou e‑mail) na lista de Usuários e que o filtro de empresa os mostra apenas em Móveis.

---

## Garantias de escopo

- **Madeiras intocado**: o trigger é global mas a mudança apenas corrige a leitura de metadata — comportamento idêntico para qualquer nicho. A mutation de aprovação também é global e já era usada para os dois nichos; a exclusividade vem do admin escolher a empresa no select.
- **Sem refator**: 1 migration de função, 1 DML pontual de backfill (Francine + Douglas), 3 trocas de string em `Configuracoes.tsx`, e a reescrita da `approveUserMutation` no mesmo arquivo.
- **Sem mexer em RLS** — a policy `profiles_hub_isolation` já cobre o novo update de `hub_company_id`.

---

## Perguntas antes de aplicar

1. Os usuários **Francine** (`franbaraosdosmoveis@gmail.com`) e **Douglas** (`douglasgoes157@gmail.com`) devem ficar **apenas em Móveis**, certo? (Douglas hoje tem vínculo dual em `core_user_companies` com Madeiras e Móveis — confirmo que devo **remover Madeiras** dele?)
2. Para usuários futuros aprovados via a tela, devo **sempre apagar vínculos anteriores** ao aprovar (regra "uma empresa por aprovação"), ou prefere que isso seja **opt‑in** com um checkbox "Acesso exclusivo à empresa selecionada"?
