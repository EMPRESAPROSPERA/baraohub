## Objetivo
Concluir a promoção da Thalia (`thaliaberna@gmail.com`, `user_id 9b805071-1a73-4f3e-82de-4cd1f2537e3f`) a admin do grupo Barão dos Móveis, corrigindo inconsistências de dados que estão fazendo `/configuracoes` cair no ErrorBoundary.

## Escopo
- **Somente dados** em `core.profiles` (Thalia) — nenhuma alteração de código, RLS, schema, layout ou nicho.
- Não toca Madeiras. Não toca outros usuários. Respeita o congelamento do Móveis (alteração pontual de dado de usuário, autorizada pelo pedido).

## Mudanças propostas

### 1. Migration (data-only)
```sql
-- 1) Vincular Thalia à empresa MOVEIS no hub_company_id do perfil
UPDATE core.profiles
   SET hub_company_id = 'f7e8d9c0-1234-5678-9abc-def012345678',  -- Barão dos Móveis
       updated_at = now()
 WHERE user_id = '9b805071-1a73-4f3e-82de-4cd1f2537e3f'
   AND hub_company_id IS NULL;

-- 2) Alinhar role_id ao papel "admin" (hoje aponta para manager)
UPDATE core.profiles
   SET role = 'admin',
       role_id = (SELECT id FROM core.user_roles WHERE name = 'admin' LIMIT 1),
       status  = 'approved',
       is_active = true,
       updated_at = now()
 WHERE user_id = '9b805071-1a73-4f3e-82de-4cd1f2537e3f';
```

### 2. Validação pós-migration (SELECT)
```sql
SELECT p.user_id, p.email, p.role, ur.name AS role_name,
       p.hub_company_id, c.code AS company_code, p.status, p.is_active
  FROM core.profiles p
  LEFT JOIN core.user_roles ur ON ur.id = p.role_id
  LEFT JOIN core.core_companies c ON c.id = p.hub_company_id
 WHERE p.user_id = '9b805071-1a73-4f3e-82de-4cd1f2537e3f';
```
Esperado: `role='admin'`, `role_name='admin'`, `company_code='MOVEIS'`, `status='approved'`, `is_active=true`.

### 3. Verificação funcional
Pedir à Thalia que faça **logout + login** em `app.grupoobarao.com.br` (sessão precisa reler o perfil) e abra `/configuracoes`. Se a tela continuar caindo no ErrorBoundary mesmo com os dados corretos, abrir nova investigação — provável build defasado em produção vs fixes recentes do singleton supabase (memória `stale-build-discrepancy`). Essa investigação seria escopo separado.

## O que NÃO será feito
- Sem mudanças em código frontend/edge functions.
- Sem mudanças em RLS, views, triggers.
- Sem mexer em Madeiras nem em outros usuários.
- Sem alterar a tabela `core.core_user_companies` (vínculo a MOVEIS já existe e está correto).

## Riscos
- Baixo. Update pontual em 1 linha de `core.profiles`. Não há FK quebrando: o `role_id` "admin" já existe em `core.user_roles` (verificado).
