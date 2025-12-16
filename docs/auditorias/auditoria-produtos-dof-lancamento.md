# Auditoria: Lançamento de Produtos ao Criar DOF

**Data:** 16 de dezembro de 2025  
**Objetivo:** Verificar se os produtos cadastrados junto ao DOF estão sendo lançados corretamente no sistema

## Resumo Executivo

A auditoria identificou um **problema crítico**: a maioria dos DOFs criados não possui produtos associados (cargas), e mesmo quando há cargas, as movimentações de estoque não estão sendo criadas.

## Resultados da Auditoria

### 1. DOFs Criados Recentemente

Foram encontrados **10 DOFs** criados recentemente:

| DOF Number | Data Entrada | Quantidade Inicial | Status | Total Cargas |
|------------|--------------|-------------------|--------|--------------|
| 3434343434 | 2025-12-16 | 3 m³ | ativo | **0** ❌ |
| 10101010101 | 2025-12-16 | 3 m³ | ativo | **0** ❌ |
| 21233456789 | 2025-12-16 | 3 m³ | ativo | **1** ✅ |
| teste | 2025-12-15 | 100 m³ | ativo | **0** ❌ |
| Teste 02 | 2025-12-05 | 33 m³ | ativo | **0** ❌ |
| Teste 01 | 2025-12-05 | 33 m³ | ativo | **0** ❌ |
| 1234567891234567 | 2025-11-27 | 6 m³ | encerrado | **0** ❌ |
| 123456789 | 2025-11-25 | 6 m³ | ativo | **0** ❌ |
| 1234567890 | 2025-11-25 | 4 m³ | ativo | **0** ❌ |
| 123 | 2025-11-17 | 34 m³ | ativo | **0** ❌ |

**Problema Identificado:** 9 de 10 DOFs (90%) não possuem cargas associadas.

### 2. Cargas (Produtos) Associadas aos DOFs

Apenas **1 carga** foi encontrada:

| Carga ID | DOF Number | Produto | Quantidade | Volume (m³) | Movimentações |
|----------|------------|---------|------------|-------------|---------------|
| b87e0257... | 21233456789 | Forro mesclado | 99 peças | 2.97 m³ | **0** ❌ |

**Problema Identificado:** A única carga existente não possui movimentação de estoque associada.

### 3. Movimentações de Estoque

**Resultado:** Nenhuma movimentação com `reason = 'entrada_dof'` ou `dof_carga_id` foi encontrada no banco de dados.

Isso confirma que mesmo quando há cargas criadas, as movimentações de estoque não estão sendo registradas.

## Análise do Problema

### Causa Raiz

Analisando o código em `useCreateDofLote.ts` (linhas 273-419), o processo de criação de DOF deveria:

1. ✅ Criar o registro em `mod_erp_stock_dof_lotes` - **FUNCIONANDO**
2. ❌ Criar registros em `mod_erp_stock_dof_cargas` - **NÃO ESTÁ FUNCIONANDO** (apenas 1 de 10)
3. ❌ Criar movimentações em `mod_estoque_produto_movimentacoes` - **NÃO ESTÁ FUNCIONANDO**

### Possíveis Causas

1. **Campo `stockDistribution` não está sendo preenchido:**
   - O código só cria cargas se `stockDistribution && stockDistribution.length > 0`
   - Se o usuário não preencher a seção de distribuição de estoque, nenhuma carga é criada

2. **Erro silencioso na criação de cargas:**
   - O código tem tratamento de erro, mas pode estar falhando silenciosamente
   - Verificar logs do console do navegador

3. **Problema na criação de movimentações:**
   - Mesmo quando há carga, a movimentação não está sendo criada
   - Verificar se há erro na inserção em `mod_estoque_produto_movimentacoes`

## Recomendações

### Imediatas

1. **Verificar logs do console** ao criar um novo DOF para identificar erros
2. **Validar se a seção de distribuição de estoque está sendo preenchida** no formulário
3. **Adicionar validação obrigatória** para garantir que pelo menos um produto seja associado ao DOF

### Correções Necessárias

1. **Tornar a distribuição de estoque obrigatória:**
   - Adicionar validação no schema `createDofLoteSchema`
   - Exigir pelo menos um produto na distribuição

2. **Melhorar tratamento de erros:**
   - Adicionar logs mais detalhados
   - Exibir erros ao usuário de forma mais clara
   - Verificar se há problemas de RLS (Row Level Security)

3. **Adicionar verificação de integridade:**
   - Após criar DOF, verificar se as cargas foram criadas
   - Após criar cargas, verificar se as movimentações foram criadas
   - Implementar rollback se alguma etapa falhar

### Verificações Adicionais

1. **Verificar RLS policies:**
   ```sql
   SELECT * FROM pg_policies 
   WHERE tablename IN ('mod_erp_stock_dof_cargas', 'mod_estoque_produto_movimentacoes');
   ```

2. **Verificar se há erros nos logs do Supabase:**
   - Acessar logs da API no dashboard do Supabase
   - Verificar se há erros de permissão ou validação

3. **Testar criação manual:**
   - Criar um DOF com distribuição de estoque
   - Monitorar o console do navegador
   - Verificar se as queries estão sendo executadas

## Correções Implementadas

### 1. Captura do ID da Carga Criada
- **Antes:** A carga era criada mas o ID não era capturado
- **Depois:** Agora captura o ID retornado usando `.select().single()`
- **Arquivo:** `useCreateDofLote.ts` (linha 337-359)

### 2. Correção dos Campos da Movimentação
- **Antes:** Tentava inserir campos inexistentes (`type`, `unit`, `notes`, `created_by`)
- **Depois:** Usa apenas campos que existem na tabela:
  - `user_id` (ao invés de `created_by`)
  - Remove `type`, `unit`, `notes`
  - Adiciona `dof_carga_id` para vincular à carga
- **Arquivo:** `useCreateDofLote.ts` (linha 402-420)

### 3. Tratamento de Erros Melhorado
- Adicionado tratamento de erro específico para movimentações
- Logs mais detalhados para debug
- Validação se a carga foi criada antes de criar movimentação

## Próximos Passos

1. ✅ Auditoria concluída
2. ✅ Correção do código de criação de movimentações
3. ⏳ Testar criação de DOF com distribuição de estoque
4. ⏳ Verificar se `stockDistribution` está sendo preenchido no formulário
5. ⏳ Adicionar validações obrigatórias (tornar distribuição obrigatória)
6. ⏳ Implementar verificação de integridade pós-criação

## Conclusão

O sistema está criando os DOFs corretamente, mas **não está associando os produtos (cargas)** e **não está criando as movimentações de estoque**. Isso significa que:

- ❌ Os produtos não estão sendo rastreados por DOF
- ❌ O estoque não está sendo atualizado
- ❌ As movimentações não estão sendo registradas

**Ação Urgente:** Corrigir o fluxo de criação de DOF para garantir que produtos e movimentações sejam sempre criados quando houver distribuição de estoque.

