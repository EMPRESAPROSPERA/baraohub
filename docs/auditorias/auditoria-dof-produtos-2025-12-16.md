# Auditoria: Associação de Produtos aos DOFs
**Data:** 16 de dezembro de 2025  
**Método:** Supabase MCP (Management Console Protocol)  
**Projeto:** grupbaraomad (soaajmlthzewgdqlcwuj)

## 📊 Resumo Executivo

### Estatísticas Gerais
- **Total de DOFs criados:** 11
- **DOFs com produtos associados:** 1 (9,1%)
- **DOFs sem produtos associados:** 10 (90,9%)
- **Total de cargas (produtos associados):** 1
- **Produtos únicos associados:** 1
- **Quantidade total de peças:** 99
- **Volume total distribuído:** 2,97 m³

### ⚠️ Problemas Identificados

1. **DOF 3434343434 (Preto) - SEM PRODUTOS ASSOCIADOS**
   - Data de entrada: 16/12/2025
   - Volume inicial: 3 m³
   - Volume atual: 3 m³
   - Status: Ativo
   - **Produtos associados: 0**
   - **Problema:** O DOF foi criado, mas nenhum produto foi lançado junto com ele

2. **DOF 10101010101 (Rosa) - SEM PRODUTOS ASSOCIADOS**
   - Data de entrada: 16/12/2025
   - Volume inicial: 3 m³
   - Volume atual: 3 m³
   - Status: Ativo
   - **Produtos associados: 0**

3. **DOF teste (Vermelho) - SEM PRODUTOS ASSOCIADOS**
   - Data de entrada: 15/12/2025
   - Volume inicial: 100 m³
   - Volume atual: 100 m³
   - Status: Ativo
   - **Produtos associados: 0**

### ✅ DOF com Produtos Associados

**DOF 21233456789 (Amarelo)**
- Data de entrada: 16/12/2025
- Volume inicial: 3 m³
- Volume atual: 0,03 m³
- Status: Ativo
- **Produtos associados: 1**
- **Volume distribuído: 2,97 m³ (99%)**
- **Produto:** Forro mesclado (SKU: FORRO761774)
- **Quantidade de peças:** 99
- **Volume por peça:** 2,97 m³

## 🔍 Detalhamento por DOF

### DOF 3434343434 (Preto) - Investigado
- **ID:** e43d84c3-f3ab-4c3b-a7f5-f1a2f24f0702
- **Espécie:** Cedrinho (Erisma uncinatum)
- **Fornecedor:** madeira teste (CNPJ: 02034758698696060)
- **Produtos associados:** 0
- **Conclusão:** O DOF foi criado corretamente, mas nenhum produto foi lançado na criação. Isso pode indicar que:
  1. O usuário não preencheu a distribuição de estoque ao criar o DOF
  2. Houve um erro durante o processo de criação que impediu o lançamento dos produtos
  3. Os produtos foram lançados posteriormente através de outro fluxo

## 🔐 Integridade dos Dados

### Verificações Realizadas

1. **Cargas sem DOF válido:** ✅ Nenhuma carga órfã encontrada
2. **Cargas sem produto válido:** ✅ Nenhuma carga com produto inválido encontrada
3. **DOFs sem fornecedor:** ⚠️ Alguns DOFs não têm fornecedor associado (permitido, mas não ideal)

## 📋 Recomendações

### Imediatas
1. **Investigar o DOF 3434343434:** Verificar se os produtos deveriam ter sido lançados na criação
2. **Revisar o fluxo de criação:** Verificar se há algum problema no hook `useCreateDofLote` que impede o lançamento de produtos
3. **Adicionar validação:** Implementar validação para alertar quando um DOF é criado sem produtos associados (se aplicável)

### Melhorias
1. **Dashboard de auditoria:** Criar uma view ou relatório que mostre DOFs sem produtos associados
2. **Alertas:** Implementar alertas quando DOFs são criados sem distribuição de estoque
3. **Histórico:** Registrar quando produtos são associados após a criação do DOF

## 📊 Queries Utilizadas

### 1. Total de DOFs
```sql
SELECT COUNT(*) as total_dofs
FROM mod_erp_stock_dof_lotes;
```

### 2. Total de Cargas
```sql
SELECT 
  COUNT(*) as total_cargas,
  COUNT(DISTINCT dof_lote_id) as dofs_com_produtos,
  COUNT(DISTINCT product_id) as produtos_unicos,
  SUM(quantity) as quantidade_total_pecas,
  SUM(volume_m3) as volume_total_m3
FROM mod_erp_stock_dof_cargas;
```

### 3. DOFs sem Produtos
```sql
SELECT 
  l.id, l.dof_number, l.color_tag, l.entry_date,
  l.initial_quantity, l.current_quantity, l.status
FROM mod_erp_stock_dof_lotes l
LEFT JOIN mod_erp_stock_dof_cargas c ON c.dof_lote_id = l.id
WHERE c.id IS NULL;
```

### 4. DOFs com Produtos (Detalhado)
```sql
SELECT 
  l.dof_number, l.color_tag, l.entry_date,
  l.initial_quantity, l.current_quantity,
  COUNT(c.id) as total_produtos_associados,
  SUM(c.quantity) as total_pecas,
  SUM(c.volume_m3) as volume_total_produtos_m3
FROM mod_erp_stock_dof_lotes l
LEFT JOIN mod_erp_stock_dof_cargas c ON c.dof_lote_id = l.id
GROUP BY l.id, l.dof_number, l.color_tag, l.entry_date, l.initial_quantity, l.current_quantity
ORDER BY l.entry_date DESC;
```

## 🎯 Conclusão

A auditoria revelou que **a maioria dos DOFs (90,9%) não tem produtos associados**. Isso pode ser:
- **Comportamento esperado:** Se os produtos são lançados posteriormente através de outro fluxo
- **Problema no fluxo:** Se os produtos deveriam ser lançados na criação do DOF

**Recomendação principal:** Investigar o fluxo de criação do DOF 3434343434 para entender por que os produtos não foram associados, e verificar se isso é um problema sistemático ou um caso isolado.

---

**Auditoria realizada por:** AI Assistant (Cursor)  
**Ferramentas utilizadas:** Supabase MCP, SQL Queries  
**Status:** ✅ Concluída

