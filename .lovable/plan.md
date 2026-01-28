
# Plano de Correção: Erro de RLS ao Criar Cliente

## Resumo do Problema

Ao criar um novo cliente no orçamento do Barão dos Móveis, ocorre o erro:
```
"new row violates row-level security policy for table 'audit_logs'"
```

## Causa Raiz Identificada

1. A tabela `mod_crm.customers` tem um trigger `audit_company_access_customers` que é executado em todo INSERT
2. Este trigger chama a função `audit_company_access()` que sempre insere um registro na tabela `core.audit_logs`
3. A tabela `core.audit_logs` tem uma política RLS muito restritiva que só permite operações para usuários com role `superadmin`
4. Usuários normais não conseguem inserir na tabela de audit logs, causando o erro

## Solução Proposta

Criar uma nova política RLS para permitir INSERT na tabela `core.audit_logs` para todos os usuários autenticados. A auditoria deve registrar todas as ações, independente do role do usuário.

## Detalhes Técnicos

### Alteração no Banco de Dados

Executar a seguinte migração SQL:

```sql
-- Criar política para permitir INSERT em audit_logs para todos usuários autenticados
CREATE POLICY "Authenticated users can insert audit logs" 
ON core.audit_logs
FOR INSERT
TO authenticated
WITH CHECK (true);
```

### Justificativa

- A política existente `Superadmin only audit logs` é `FOR ALL` (SELECT, INSERT, UPDATE, DELETE)
- Precisamos apenas adicionar permissão de INSERT para usuários autenticados
- SELECT/UPDATE/DELETE podem permanecer restritos a superadmin
- A função de trigger `audit_company_access()` precisa conseguir inserir logs para qualquer usuário

### Arquivos Modificados

Nenhum arquivo de código será alterado. Apenas uma migração SQL será aplicada no banco de dados.

### Impacto

- Usuários normais poderão criar clientes sem erro
- Logs de auditoria continuarão sendo registrados corretamente
- SELECT nos logs permanece restrito a superadmin
- Não afeta outras funcionalidades do sistema
