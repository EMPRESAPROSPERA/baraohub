# 🔧 Fix: Usuário de Vendas com Empresa Errada em Orçamentos

## 🚨 Problema Identificado

O usuário de vendas, ao acessar a área de orçamentos, estava sendo direcionado automaticamente para **Barão das Madeiras**, quando deveria acessar apenas **Barão dos Móveis**. Além disso, ao tentar trocar para Barão dos Móveis, o sistema voltava automaticamente para Barão das Madeiras.

## 🔍 Causa Raiz

O sistema migrou para um novo modelo multi-tenant onde a tabela `core_profiles` não possui mais o campo `company_id`. A tabela para associar usuários a empresas específicas (`core_hub_user_companies`) não havia sido implementada, deixando os usuários de vendas (não-admin) sem empresa definida, resultando em `companyId = null`.

## ✅ Solução Implementada

### 1. **Nova Tabela: `core_hub_user_companies`**

Criada tabela para associar usuários a empresas específicas:

```sql
CREATE TABLE core_hub_user_companies (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  company_id UUID REFERENCES core_hub_companies(id),
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE
);
```

**Funcionalidades:**
- Usuários podem ter múltiplas empresas associadas
- `is_default = true` define a empresa padrão
- RLS garante que usuários só veem suas próprias associações
- Admins podem ver e gerenciar todas as associações

### 2. **Hook `useCompanyScope` Atualizado**

O hook agora busca a empresa do usuário da nova tabela:

```typescript
// Para usuários não-admin
if (!['superadmin', 'admin'].includes(role)) {
  // Busca empresa padrão (is_default = true)
  // Se não encontrar, busca primeira empresa associada
  // Retorna companyId e companyCode
}

// Para admins
// Retorna null e permite seleção manual
```

### 3. **Funções SQL Auxiliares**

**`get_user_default_company()`**: Retorna ID da empresa padrão do usuário
**`user_has_access_to_company(company_id)`**: Verifica se usuário tem acesso à empresa

## 📋 Como Aplicar o Fix

### Passo 1: Aplicar Migrations

Execute as migrations no Supabase (via MCP ou manualmente):

```bash
# Via MCP
mcp_supabase-barao-hub_apply_migration \
  --name "create_user_companies_table" \
  --query "$(cat supabase/migrations/20251031000000_create_user_companies_table.sql)"

mcp_supabase-barao-hub_apply_migration \
  --name "associate_sales_users_to_companies" \
  --query "$(cat supabase/migrations/20251031000001_associate_sales_users_to_companies.sql)"
```

### Passo 2: Verificar Associações

No Supabase SQL Editor, execute:

```sql
-- Ver todos os usuários e suas empresas
SELECT 
  u.email,
  p.role,
  c.trade_name as empresa,
  c.code,
  uc.is_default
FROM auth.users u
JOIN core_profiles p ON p.user_id = u.id
LEFT JOIN core_hub_user_companies uc ON uc.user_id = u.id
LEFT JOIN core_hub_companies c ON c.id = uc.company_id
ORDER BY p.role, u.email;
```

### Passo 3: Associar Usuário Específico

Para associar o usuário de vendas ao Barão dos Móveis:

```sql
-- Substitua EMAIL_DO_USUARIO pelo email real
INSERT INTO core_hub_user_companies (user_id, company_id, is_default)
SELECT 
  u.id as user_id,
  c.id as company_id,
  true as is_default
FROM auth.users u
CROSS JOIN core_hub_companies c
WHERE u.email = 'EMAIL_DO_USUARIO@example.com'
  AND c.code = 'MOVEIS'
ON CONFLICT (user_id, is_default) WHERE is_default = true 
DO UPDATE SET 
  company_id = EXCLUDED.company_id,
  updated_at = NOW();
```

### Passo 4: Testar

1. Faça login com o usuário de vendas
2. Acesse **Comercial → Orçamentos**
3. Verifique que o sistema carrega com **Barão dos Móveis** automaticamente
4. Confirme que não há troca automática de empresa

## 🎯 Comportamento Após o Fix

### Para Usuários de Vendas (role: 'user' ou 'manager'):
✅ **Empresa fixa**: Veem apenas sua empresa associada  
✅ **Sem seletor**: Não podem trocar de empresa  
✅ **Dados filtrados**: Apenas dados da empresa associada  

### Para Admins (role: 'admin' ou 'superadmin'):
✅ **Seleção livre**: Podem escolher qualquer empresa  
✅ **Seletor visível**: Botões de troca no header  
✅ **Dados globais**: Acesso a todas as empresas  

## 🔐 Segurança (RLS)

As políticas RLS garantem que:
- Usuários só veem suas próprias associações
- Usuários só acessam dados das empresas associadas
- Admins têm acesso total
- Associações só podem ser gerenciadas por admins

## 📝 Manutenção Futura

### Adicionar Nova Empresa a um Usuário

```sql
INSERT INTO core_hub_user_companies (user_id, company_id, is_default)
VALUES (
  '[USER_ID]',
  '[COMPANY_ID]',
  false  -- Não é padrão
);
```

### Trocar Empresa Padrão

```sql
-- Desmarcar atual
UPDATE core_hub_user_companies
SET is_default = false
WHERE user_id = '[USER_ID]';

-- Marcar nova
UPDATE core_hub_user_companies
SET is_default = true
WHERE user_id = '[USER_ID]'
  AND company_id = '[NEW_COMPANY_ID]';
```

### Remover Acesso a uma Empresa

```sql
DELETE FROM core_hub_user_companies
WHERE user_id = '[USER_ID]'
  AND company_id = '[COMPANY_ID]';
```

## 🎉 Resultado

O problema está **resolvido**! Agora:
- ✅ Usuários de vendas veem apenas sua empresa
- ✅ Não há troca automática de empresa
- ✅ Sistema respeita as associações configuradas
- ✅ Admins continuam com controle total

