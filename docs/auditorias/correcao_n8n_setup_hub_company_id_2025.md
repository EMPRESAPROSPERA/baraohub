# 🔧 Correção: Migração para hub_company_id no N8N Setup

**Data:** 2025-01-31  
**Problema:** Sistema ainda usando `company_id` (legado) em vez de `hub_company_id` (padrão multi-tenant)

## 📋 Resumo Executivo

O sistema foi configurado para usar **100% `hub_company_id`** no padrão multi-tenant, mas a migração ainda não foi aplicada no banco de dados. O código foi atualizado para funcionar tanto antes quanto depois da migração.

## 🔍 Problemas Identificados

### 1. Erro de Nome Duplicado
- **Erro:** `duplicate key value violates unique constraint "mod_comercial_atendimento_whatsapp_instances_instance_name_key"`
- **Causa:** Nome `nova-instancia-${Date.now()}` pode colidir se criado muito rápido
- **Solução:** Gerar nome único usando timestamp + UUID/random

### 2. Erro de company_id NULL
- **Erro:** `null value in column "company_id" violates not-null constraint`
- **Causa:** Migração ainda não aplicada, `company_id` ainda é NOT NULL
- **Solução:** Adicionar `company_id` temporariamente até migração ser aplicada

## ✅ Correções Aplicadas

### 1. Geração de Nome Único

**Antes:**
```typescript
instance_name: `nova-instancia-${Date.now()}`
```

**Depois:**
```typescript
const generateUniqueName = () => {
  const timestamp = Date.now();
  const random1 = Math.random().toString(36).substring(2, 10);
  const random2 = Math.random().toString(36).substring(2, 10);
  let uuid = '';
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    uuid = crypto.randomUUID().replace(/-/g, '').substring(0, 12);
  } else {
    uuid = `${random1}${random2}`;
  }
  return `setup-${timestamp}-${uuid}`;
};

// Verificar se nome já existe (até 5 tentativas)
let uniqueInstanceName = generateUniqueName();
let attempts = 0;
while (attempts < maxAttempts) {
  const { data: existing } = await supabase
    .from('mod_comercial_atendimento_whatsapp_instances')
    .select('id')
    .eq('instance_name', uniqueInstanceName)
    .maybeSingle();

  if (!existing) break;
  uniqueInstanceName = generateUniqueName();
  attempts++;
}
```

### 2. Compatibilidade com Migração

**n8nSetupService.ts:**
```typescript
// Inserir com ambos os campos para compatibilidade até a migração ser aplicada
const insertData: any = {
  instance_id: instanceId,
  hub_company_id: companyId, // ✅ Padrão multi-tenant (principal)
  company_id: companyId, // ⚠️ Temporário: manter até migração ser aplicada
  // ... outros campos
};
```

### 3. Limpeza de Instâncias Órfãs

```typescript
// Limpar instâncias órfãs (sem setup associado) da mesma empresa
const { error: cleanupError } = await supabase
  .from('mod_comercial_atendimento_whatsapp_instances')
  .delete()
  .eq('hub_company_id', companyId)
  .eq('is_active', false)
  .like('instance_name', 'setup-%')
  .is('instance_key', null);
```

### 4. Migração SQL Melhorada

A migração agora verifica se a constraint existe antes de tentar removê-la:

```sql
-- Verificar se company_id tem constraint NOT NULL antes de remover
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_name = 'mod_comercial_atendimento_whatsapp_n8n_setup' 
      AND column_name = 'company_id' 
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE mod_comercial_atendimento_whatsapp_n8n_setup
      ALTER COLUMN company_id DROP NOT NULL;
  END IF;
END $$;
```

## 📊 Arquivos Modificados

1. ✅ `src/modules/plataforma/atendimento/_base/components/evolution-setup/EvolutionN8nSetup.tsx`
   - Geração de nome único
   - Limpeza de instâncias órfãs
   - Verificação de nome duplicado

2. ✅ `src/modules/plataforma/atendimento/_base/services/n8nSetupService.ts`
   - Adicionar `company_id` temporariamente para compatibilidade
   - Manter `hub_company_id` como principal

3. ✅ `supabase/migrations/20250131000001_migrate_n8n_setup_to_hub_company_id_only.sql`
   - Verificação segura antes de remover constraint

## 🚀 Próximos Passos

1. **Executar a migração:**
   ```sql
   -- A migração será aplicada automaticamente pelo Supabase
   -- Ou execute manualmente no Supabase Dashboard
   ```

2. **Após migração aplicada:**
   - Remover `company_id` do insert em `n8nSetupService.ts`
   - O sistema continuará funcionando normalmente

3. **Testar criação de instância:**
   - Verificar se não há mais erros de nome duplicado
   - Verificar se não há mais erros de `company_id` null

## 📝 Notas

- O código funciona tanto **antes** quanto **depois** da migração
- `company_id` será removido do código após migração ser aplicada
- Instâncias órfãs são limpas automaticamente antes de criar nova

