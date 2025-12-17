# 🔍 ANÁLISE: DELETE EM CASCATA DE ORÇAMENTOS

**Data:** 21/12/2025  
**Sistema:** Baron Uni Nexus  
**Módulo:** Comercial > Orçamentos

---

## 📊 RESUMO EXECUTIVO

⚠️ **ATENÇÃO:** Ao deletar um orçamento, **NEM TUDO** será deletado automaticamente em cascata.

Algumas tabelas relacionadas **NÃO** têm `ON DELETE CASCADE` configurado, o que pode causar:

- Erros ao tentar deletar orçamentos com dependências
- Dados órfãos (referências quebradas)
- Inconsistências no sistema

---

## ✅ TABELAS COM DELETE CASCADE (Serão deletadas automaticamente)

### 1. `mod_comercial_orcamentos_itens`

- **Foreign Key:** `quote_id → mod_comercial_orcamentos_propostas(id)`
- **Regra:** `ON DELETE CASCADE` ✅
- **Comportamento:** Todos os itens do orçamento serão **deletados automaticamente**

```sql
-- Configuração atual:
quote_id UUID NOT NULL REFERENCES mod_comercial_orcamentos_propostas(id) ON DELETE CASCADE
```

---

## ⚠️ TABELAS SEM DELETE CASCADE (NÃO serão deletadas automaticamente)

### 1. `mod_estoque_produto_movimentacoes`

- **Coluna:** `reference_id` (UUID)
- **Foreign Key:** ❌ **NÃO TEM** (apenas referência)
- **Comportamento:** Movimentações **NÃO serão deletadas**
- **Risco:** Dados órfãos (movimentações sem orçamento)

**Impacto:**

- Movimentações de estoque criadas quando orçamento foi ganho permanecerão no sistema
- Campo `reference_id` ficará com UUID de orçamento inexistente
- Histórico de estoque será mantido (pode ser desejável para auditoria)

**Recomendação:**

- Se desejar manter histórico: deixar como está
- Se desejar limpar: criar trigger ou função para deletar movimentações relacionadas

---

### 2. `mod_erp_stock_dof_saidas`

- **Coluna:** `movement_id` (UUID) → referencia `mod_estoque_produto_movimentacoes`
- **Foreign Key:** ✅ TEM (mas não direto ao orçamento)
- **Regra:** `ON DELETE NO ACTION` ⚠️
- **Comportamento:** Saídas DOF **NÃO serão deletadas automaticamente**

**Cadeia de dependência:**

```
Orçamento → Movimentação (reference_id) → Saída DOF (movement_id)
```

**Impacto:**

- Se deletar orçamento, movimentação permanece
- Se deletar movimentação, saída DOF **bloqueará** a deleção (NO ACTION)
- Saídas DOF são registros críticos de rastreabilidade e **não devem ser deletadas**

**Recomendação:**

- ⚠️ **NÃO deletar** orçamentos que já foram ganhos e processaram DOF
- Manter saídas DOF para rastreabilidade legal/compliance

---

### 3. `mod_producao_ordens`

- **Coluna:** `mod_quote_id` (UUID)
- **Foreign Key:** ✅ TEM
- **Regra:** `ON DELETE NO ACTION` ⚠️
- **Comportamento:** Ordens de produção **bloquearão** a deleção do orçamento

**Impacto:**

- Se houver ordem de produção vinculada, **não será possível deletar** o orçamento
- Erro: `ERROR: update or delete on table "mod_comercial_orcamentos_propostas" violates foreign key constraint`

**Recomendação:**

- ⚠️ **NÃO deletar** orçamentos que geraram ordens de produção
- Se necessário deletar, primeiro deletar/desvincular ordens de produção

---

### 4. `mod_financeiro_lancamentos_caixa`

- **Coluna:** `source_ref` (TEXT) - formato: `'quote:UUID'`
- **Foreign Key:** ❌ **NÃO TEM** (apenas referência textual)
- **Comportamento:** Lançamentos financeiros **NÃO serão deletados**

**Impacto:**

- Lançamentos financeiros permanecerão no sistema
- Campo `source_ref` ficará com referência a orçamento inexistente
- Histórico financeiro será mantido (geralmente desejável)

**Recomendação:**

- Manter como está (histórico financeiro não deve ser deletado)

---

## 🔗 CADEIA DE DEPENDÊNCIAS

```
mod_comercial_orcamentos_propostas (ORÇAMENTO)
    │
    ├─→ mod_comercial_orcamentos_itens ✅ CASCADE (deletado automaticamente)
    │
    ├─→ mod_estoque_produto_movimentacoes ⚠️ SEM FK (não deletado)
    │       │
    │       └─→ mod_erp_stock_dof_saidas ⚠️ NO ACTION (bloqueia deleção de movimentação)
    │
    ├─→ mod_producao_ordens ⚠️ NO ACTION (bloqueia deleção de orçamento)
    │
    └─→ mod_financeiro_lancamentos_caixa ⚠️ SEM FK (não deletado, apenas referência textual)
```

---

## 🚨 CENÁRIOS DE RISCO

### Cenário 1: Orçamento WON com DOF processado

**Ação:** Tentar deletar orçamento que foi ganho e processou saídas DOF

**Resultado:**

- ✅ Itens serão deletados (CASCADE)
- ⚠️ Movimentações permanecerão (sem FK)
- ⚠️ Saídas DOF permanecerão (NO ACTION)
- ⚠️ **Risco:** Perda de rastreabilidade (orçamento deletado mas saídas DOF permanecem)

**Recomendação:** ⛔ **NÃO DELETAR** orçamentos WON que processaram DOF

---

### Cenário 2: Orçamento com Ordem de Produção

**Ação:** Tentar deletar orçamento que gerou ordem de produção

**Resultado:**

- ❌ **ERRO:** Foreign key constraint violation
- ⚠️ Deleção será **bloqueada** pelo banco de dados

**Recomendação:**

- Primeiro deletar/desvincular ordem de produção
- Ou usar soft delete (marcar como deletado sem remover do banco)

---

### Cenário 3: Orçamento DRAFT/PENDING

**Ação:** Deletar orçamento em rascunho ou pendente

**Resultado:**

- ✅ Itens serão deletados (CASCADE)
- ✅ Sem movimentações (não foi ganho)
- ✅ Sem ordens de produção (não foi aprovado)
- ✅ **Seguro para deletar**

**Recomendação:** ✅ **OK DELETAR** orçamentos em rascunho/pendente

---

## 📋 RECOMENDAÇÕES

### ✅ O QUE PODE SER DELETADO COM SEGURANÇA

1. **Orçamentos DRAFT** (rascunho)
2. **Orçamentos PENDING** (pendente)
3. **Orçamentos REJECTED** (rejeitados)
4. **Orçamentos LOST** (perdidos)

### ⚠️ O QUE NÃO DEVE SER DELETADO

1. **Orçamentos WON** (especialmente com DOF processado)
2. **Orçamentos APPROVED** (com ordens de produção)
3. **Orçamentos com movimentações de estoque**
4. **Orçamentos com lançamentos financeiros**

### 🔧 MELHORIAS SUGERIDAS

1. **Implementar Soft Delete:**
   - Adicionar campo `deleted_at TIMESTAMPTZ`
   - Ao invés de deletar, marcar como deletado
   - Filtrar em queries: `WHERE deleted_at IS NULL`

2. **Criar Trigger de Proteção:**
   - Bloquear deleção de orçamentos WON/APPROVED
   - Ou exigir confirmação explícita

3. **Adicionar Foreign Key para Movimentações:**
   - Se desejar deletar movimentações em cascata
   - Criar FK: `reference_id → mod_comercial_orcamentos_propostas(id) ON DELETE CASCADE`

4. **Documentar Política de Retenção:**
   - Definir quanto tempo manter orçamentos
   - Criar processo de arquivamento ao invés de deleção

---

## 📊 RESUMO VISUAL

| Tabela Relacionada | Tipo de Relação | Delete Cascade | Comportamento |
|-------------------|-----------------|----------------|---------------|
| `mod_comercial_orcamentos_itens` | FK Direta | ✅ SIM | Deletado automaticamente |
| `mod_estoque_produto_movimentacoes` | Referência (sem FK) | ❌ NÃO | Permanece (dados órfãos) |
| `mod_erp_stock_dof_saidas` | FK Indireta (via movimentação) | ❌ NÃO | Permanece (bloqueia deleção de movimentação) |
| `mod_producao_ordens` | FK Direta | ❌ NÃO | Bloqueia deleção do orçamento |
| `mod_financeiro_lancamentos_caixa` | Referência textual | ❌ NÃO | Permanece (histórico financeiro) |

---

## ✅ CONCLUSÃO

**Resposta direta:** ❌ **NÃO**, nem tudo será deletado em cascata.

Apenas os **itens do orçamento** (`mod_comercial_orcamentos_itens`) serão deletados automaticamente.

**Recomendação principal:** Implementar **soft delete** ao invés de deleção física para manter integridade e rastreabilidade dos dados.

---

**Análise realizada em:** 21/12/2025  
**Responsável:** Sistema Automatizado  
**Status:** ⚠️ ATENÇÃO NECESSÁRIA - Revisar política de deleção
