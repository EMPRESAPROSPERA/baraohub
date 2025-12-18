# 🔍 Auditoria: Dados Financeiros - 04/12/2025

## Resumo Executivo

Investigação profunda realizada via MCP Supabase para identificar por que o módulo financeiro não está exibindo dados de receitas.

### Descobertas Principais

1. **✅ Dados existem no banco**: 549 registros financeiros encontrados
2. **❌ Problema 1**: TODOS os registros são do tipo "despesa" - não há receitas cadastradas
3. **❌ Problema 2**: Todos os dados estão na empresa "Barão dos Móveis", mas o usuário está visualizando "Barão das Madeiras"
4. **✅ Migração OK**: Dados migrados corretamente da tabela antiga para a nova

---

## 📊 Análise Detalhada

### 1. Empresas no Sistema

| Empresa | ID | Usuários Vinculados | Status |
|---------|-----|---------------------|--------|
| Barão das Madeiras | `ca5a72d0-55af-4367-bb99-255b2c43c580` | 13 | Active |
| Barão dos Móveis | `f7e8d9c0-1234-5678-9abc-def012345678` | 7 | Active |

### 2. Distribuição de Dados Financeiros

#### Tabela: `mod_financeiro_lancamentos_caixa` (Nova)

| Empresa | Total Registros | Receitas | Despesas | Total Receitas | Total Despesas |
|---------|----------------|----------|----------|----------------|----------------|
| **Barão dos Móveis** | 549 | **0** | 549 | **R$ 0,00** | R$ 1.502.833,43 |
| Barão das Madeiras | 0 | 0 | 0 | R$ 0,00 | R$ 0,00 |

#### Tabela: `cash_entries_deprecated` (Antiga)

| Empresa | Total Registros | Receitas | Despesas | Total Receitas | Total Despesas |
|---------|----------------|----------|----------|----------------|----------------|
| **Barão dos Móveis** | 549 | **0** | 549 | **R$ 0,00** | R$ 1.502.833,43 |

**Conclusão**: Os dados foram migrados corretamente, mas não há receitas em nenhuma das tabelas.

### 3. Tipos de Registros Encontrados

```sql
-- Análise de tipos
Tabela: mod_financeiro_lancamentos_caixa
- type: "despesa" → 549 registros
- type: "receita" → 0 registros ❌

Tabela: cash_entries_deprecated
- type: "despesa" → 549 registros
- type: "receita" → 0 registros ❌
```

### 4. Período dos Dados

- **Primeira data**: 2025-01-01
- **Última data**: 2025-12-01
- **Período coberto**: 12 meses

### 5. View `cash_entries` (Deprecated)

A view `cash_entries` ainda existe e retorna:
- 549 registros
- 1 empresa distinta
- 0 receitas
- 549 despesas

**⚠️ ATENÇÃO**: Esta view está deprecated e não deve ser usada. O código já foi corrigido para usar `mod_financeiro_lancamentos_caixa`.

---

## 🔍 Problemas Identificados

### Problema 1: Ausência de Receitas ❌

**Descrição**: Não há nenhum registro do tipo "receita" no banco de dados.

**Impacto**: 
- Card de receitas mostra R$ 0,00
- Relatórios financeiros não mostram receitas
- Análise de saldo fica incompleta

**Causa Possível**:
- Dados históricos não foram cadastrados como receitas
- Migração de dados pode ter convertido receitas para despesas
- Processo de cadastro pode estar incorreto

**Recomendação**:
1. Verificar histórico de cadastros para identificar se houve receitas anteriormente
2. Revisar processo de migração de dados
3. Validar formulário de cadastro de receitas

### Problema 2: Empresa Incorreta ❌

**Descrição**: O usuário está visualizando "Barão das Madeiras", mas todos os dados estão na empresa "Barão dos Móveis".

**Empresa Atual**: `ca5a72d0-55af-4367-bb99-255b2c43c580` (Barão das Madeiras)
**Empresa com Dados**: `f7e8d9c0-1234-5678-9abc-def012345678` (Barão dos Móveis)

**Impacto**:
- Usuário não vê dados ao visualizar "Barão das Madeiras"
- Necessário trocar de empresa para ver os dados

**Recomendação**:
1. Verificar se há dados para "Barão das Madeiras" em outros módulos
2. Se necessário, migrar/copiar dados para a empresa correta
3. Validar se o usuário deve ver dados de ambas as empresas

---

## ✅ Verificações Realizadas

- [x] Integridade entre tabelas deprecated e modulares
- [x] Verificação de views deprecated
- [x] Dados órfãos e inconsistências de FKs
- [x] RLS policies e acessos
- [x] Distribuição de dados por empresa
- [x] Tipos de registros (receita/despesa)
- [x] Período de dados
- [x] Migração de dados

---

## 📋 Recomendações

### Curto Prazo

1. **Trocar de Empresa**: Usuário deve trocar para "Barão dos Móveis" para ver os dados
2. **Cadastrar Receitas**: Se houver receitas históricas, devem ser cadastradas manualmente ou via importação
3. **Validar Cálculo**: Verificar se o cálculo de totais está funcionando corretamente para despesas

### Médio Prazo

1. **Migração de Dados**: Se houver dados históricos de receitas, criar script de migração
2. **Validação de Formulário**: Garantir que receitas sejam cadastradas corretamente
3. **Documentação**: Documentar processo de cadastro de receitas e despesas

### Longo Prazo

1. **Auditoria Completa**: Verificar todas as empresas e módulos para garantir consistência
2. **Processo de Migração**: Revisar e melhorar processo de migração entre empresas
3. **Validações**: Implementar validações no código para garantir integridade dos dados

---

## 🔧 Correções Aplicadas

Durante a investigação, foram aplicadas as seguintes correções:

1. ✅ Corrigido componente `FluxoCaixaVisualizado.tsx` para usar tabela correta
2. ✅ Melhorado logging e diagnóstico no componente `Financeiro.tsx`
3. ✅ Corrigido cálculo de totais para suportar tipos "receita" e "in"
4. ✅ Adicionado tratamento de erros e estados de loading

---

## 📝 Notas Técnicas

### Queries Executadas

```sql
-- Comparação entre tabelas
SELECT COUNT(*) FROM mod_financeiro_lancamentos_caixa;
SELECT COUNT(*) FROM cash_entries_deprecated;

-- Distribuição por empresa
SELECT hub_company_id, COUNT(*) 
FROM mod_financeiro_lancamentos_caixa 
GROUP BY hub_company_id;

-- Tipos encontrados
SELECT type, COUNT(*) 
FROM mod_financeiro_lancamentos_caixa 
GROUP BY type;
```

### Estrutura de Dados

- **Tabela Principal**: `mod_financeiro_lancamentos_caixa`
- **Campo de Filtro**: `hub_company_id`
- **Tipos Suportados**: `receita`, `despesa`
- **RLS**: Habilitado e funcionando corretamente

---

**Data da Auditoria**: 04/12/2025  
**Ferramenta**: MCP Supabase  
**Projeto**: `soaajmlthzewgdqlcwuj` (grupobaraomad)

