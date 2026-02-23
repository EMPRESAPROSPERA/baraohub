# Auditoria de Schema - Vendas (Propostas e Orçamentos)

**Data**: 23 de Fevereiro de 2026
**Responsável**: @data-engineer
**Status**: Concluído

## 1. Mapeamento de Tabelas e Relacionamentos

As tabelas associadas ao módulo de vendas (propostas) foram identificadas nos schemas `mod_comercial`, `mod_crm` e `mod_finance`. O sistema parece estar em transição para o schema `mod_comercial`.

### Tabelas Identificadas
| Schema | Tabela | Descrição |
|--------|--------|-----------|
| `mod_comercial` | `orcamentos_propostas` | Tabela principal de propostas (Proposals) |
| `mod_comercial` | `orcamentos_itens` | Itens vinculados às propostas (Proposal Items) |
| `mod_finance` | `installments` | Parcelas de pagamento vinculadas (Payments/Installments) |

## 2. Auditoria de Foreign Keys (FK) e Cascata

| Origem (Tabela) | Coluna | Destino (Tabela) | ON DELETE | Status |
|-----------------|--------|------------------|-----------|--------|
| `mod_comercial.orcamentos_itens` | `quote_id` | `mod_comercial.orcamentos_propostas` | `CASCADE` | ✅ OK |
| `mod_finance.installments` | `mod_quote_id` | `mod_crm.orcamentos` | `NO ACTION` | ❌ Bloqueia Delete |
| `mod_finance.installments` | `mod_quote_id` | `mod_comercial.orcamentos_propostas` | N/A | ❌ Sem FK física |

> [!WARNING]
> A relação entre `installments` e `orcamentos_propostas` não possui uma Foreign Key definida no banco de dados, embora esteja mapeada no Prisma. Isso pode resultar em parcelas órfãs após a exclusão de uma proposta.

## 3. Auditoria de Integridade de Dados (Órfãos)

Executado script de verificação de consistência em 23/02/2026:

*   **Total de Itens Órfãos (`orcamentos_itens`)**: 0
*   **Total de Parcelas Órfãs (`installments`)**: 0
*   **Total de Inconsistências de Status**: 0

## 4. Constraints e Restrições

*   **UNIQUE**: `mod_comercial.orcamentos_propostas` possui apenas a PK como restrição de unicidade mapeada via SQL. Não foram encontradas restrições UNIQUE para `document_number` no nível do banco (possivelmente tratada na aplicação).
*   **NOT NULL**: Campos críticos como `customer_id` e `hub_company_id` estão corretamente marcados como NOT NULL.
*   **CHECK**: Não foram encontradas restrições CHECK específicas na tabela `orcamentos_propostas` via inspeção SQL.

## 5. Recomendações (Próximos Passos)

1.  **Adicionar Cascade**: Implementar `ON DELETE CASCADE` na relação entre `installments` e `orcamentos_propostas`.
2.  **Sanear Relações**: Corrigir a FK de `installments` para apontar corretamente para o novo schema (`mod_comercial.orcamentos_propostas`) com cascade.
3.  **Cleanup Script**: Gerar script para remover quaisquer referências mortas antes de aplicar as novas constraints (Story 8.43).
