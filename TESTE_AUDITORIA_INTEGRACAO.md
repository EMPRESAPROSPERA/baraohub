# 🧪 PLANO DE TESTES - INTEGRAÇÃO ESTOQUE → ORÇAMENTOS → FINANCEIRO

**Data da Implementação:** 2025-01-22  
**Versão:** 1.0  
**Status:** ✅ Implementado - Aguardando Testes

---

## ✅ RESUMO DA IMPLEMENTAÇÃO

### Backend (Triggers SQL)
1. ✅ `auto_deduct_stock_on_quote_won()` - Baixa automática de estoque
2. ✅ `create_cogs_on_revenue()` - Criação automática de COGS
3. ✅ `prevent_negative_stock()` - Prevenção de estoque negativo
4. ✅ `validate_min_mc_on_quote()` - Validação de margem mínima (18%)

### Frontend
1. ✅ Hook `useFinancialIntegration` conectado ao QuotationModule
2. ✅ Hook `usePricingCalculation` para cálculos de preço
3. ✅ Campo `calc_snapshot` adicionado em `quote_items`
4. ✅ Integração produto → cálculo → snapshot ao criar orçamento
5. ✅ Módulo de Precificação Inteligente funcional

---

## 🧪 TESTES A EXECUTAR

### **T1 — Orçamento Simples (Produto sem BOM)**

**Pré-requisitos:**
- 1 produto cadastrado no estoque (ex: "Deck Ipê 20x90mm")
- Custo do produto preenchido
- Estoque disponível (ex: 100 unidades)

**Passos:**
1. Acessar "Comercial" → "Orçamentos"
2. Criar novo orçamento
3. Selecionar produto do estoque
4. Verificar se preço foi calculado automaticamente
5. Adicionar item ao orçamento
6. Verificar indicador de MC% no item
7. Criar orçamento (salvar)
8. Marcar status como **"Ganho"**

**Resultados Esperados:**
```sql
-- 1. Verificar receita criada no financeiro
SELECT * FROM cash_entries 
WHERE type = 'receita' 
  AND source_ref LIKE 'quote:%'
ORDER BY created_at DESC LIMIT 1;

-- 2. Verificar COGS criado automaticamente
SELECT * FROM cash_entries 
WHERE type = 'despesa' 
  AND account = 'COGS'
  AND source_ref LIKE '%:cogs'
ORDER BY created_at DESC LIMIT 1;

-- 3. Verificar baixa de estoque
SELECT * FROM stock_movements 
WHERE movement_type = 'out' 
  AND reason LIKE '%Baixa automática%'
ORDER BY created_at DESC LIMIT 1;

-- 4. Verificar estoque do produto diminuiu
SELECT name, stock_quantity FROM products 
WHERE id = '[product_id]';

-- 5. Verificar calc_snapshot persistido
SELECT calc_snapshot FROM quote_items 
WHERE quote_id = '[quote_id]';
```

**Critérios de Sucesso:**
- ✅ Receita criada (status = 'efetivado')
- ✅ COGS criado com valor correto
- ✅ Estoque diminuiu em X unidades
- ✅ Movimento de estoque registrado
- ✅ `calc_snapshot` não é NULL
- ✅ MC% no snapshot >= 18%

---

### **T2 — Verificar Prevenção de Estoque Negativo**

**Passos:**
1. Identificar produto com estoque baixo (ex: 5 unidades)
2. Criar orçamento com quantidade > estoque disponível (ex: 10 unidades)
3. Tentar marcar como "Ganho"

**Resultado Esperado:**
```
ERRO: Estoque não pode ficar negativo. 
Produto: [nome], Quantidade tentada: -5
```

**Critério de Sucesso:**
- ❌ Orçamento NÃO deve ser marcado como ganho
- ⚠️ Mensagem de erro exibida ao usuário

---

### **T3 — Verificar Alerta de Margem Baixa**

**Passos:**
1. Criar orçamento com desconto alto
2. Configurar preço final que resulte em MC% < 18%
3. Tentar marcar como "Ganho"

**Resultado Esperado:**
```
WARNING: ATENÇÃO: Produto "[nome]" com MC de 15.00% 
está abaixo do mínimo de 18.00%
```

**Critério de Sucesso:**
- ⚠️ Warning exibido no console/logs
- ✅ Orçamento ainda pode ser marcado como ganho (apenas alerta)

---

### **T4 — Teste de Múltiplos Itens**

**Passos:**
1. Criar orçamento com 3 produtos diferentes
2. Cada um com quantidades e preços distintos
3. Marcar como "Ganho"

**Resultado Esperado:**
- ✅ 3 movimentos de estoque criados
- ✅ COGS total = soma dos custos dos 3 produtos
- ✅ Receita total = soma dos preços de venda
- ✅ MC% calculada corretamente por item

---

### **T5 — Cálculo de Precificação Manual**

**Passos:**
1. Acessar "Precificação" → "Simulador"
2. Selecionar produto
3. Definir quantidade, canal, margem alvo
4. Clicar em "Calcular Preço"

**Resultado Esperado:**
```
✅ Preço Sugerido: R$ [valor]
✅ Custo Direto: R$ [valor]
✅ MC%: [porcentagem] >= 18%
✅ Impostos, Taxas, Comissão exibidos
✅ Preço Mínimo (MC 18%): R$ [valor]
```

**Critério de Sucesso:**
- ✅ Todos os campos calculados corretamente
- ⚠️ Alerta vermelho se MC% < 18%

---

## 📊 MATRIZ DE RASTREABILIDADE (EXEMPLO)

### Exemplo de Orçamento T1:

| Campo | Valor Esperado | Valor Obtido | Status |
|-------|----------------|--------------|--------|
| **quote_id** | `abc-123...` | - | ⏳ |
| **Produto** | Deck Ipê 20x90mm | - | ⏳ |
| **Quantidade** | 10 pc | - | ⏳ |
| **Preço Unitário** | R$ 150,00 | - | ⏳ |
| **Total Orçamento** | R$ 1.500,00 | - | ⏳ |
| **calc_snapshot.mc_percent** | >= 18% | - | ⏳ |
| **Receita (cash_entries)** | R$ 1.500,00 | - | ⏳ |
| **COGS (cash_entries)** | R$ 900,00 | - | ⏳ |
| **MC$ Realizada** | R$ 600,00 | - | ⏳ |
| **Estoque Antes** | 100 | - | ⏳ |
| **Estoque Depois** | 90 | - | ⏳ |
| **Movimento Estoque** | -10 (out) | - | ⏳ |

---

## 🔍 QUERIES DE AUDITORIA RÁPIDA

### 1. Verificar orçamentos ganhos sem receita
```sql
SELECT q.id, q.number, q.total, q.status
FROM quotes q
LEFT JOIN cash_entries ce ON ce.source_ref = 'quote:' || q.id::text
WHERE q.status = 'won' 
  AND ce.id IS NULL;
```
**Esperado:** 0 resultados ✅

---

### 2. Verificar receitas sem COGS
```sql
SELECT ce1.id, ce1.amount, ce1.source_ref
FROM cash_entries ce1
WHERE ce1.type = 'receita' 
  AND ce1.source_ref LIKE 'quote:%'
  AND NOT EXISTS (
    SELECT 1 FROM cash_entries ce2 
    WHERE ce2.source_ref = ce1.source_ref || ':cogs'
  );
```
**Esperado:** 0 resultados ✅

---

### 3. Verificar calc_snapshot nulo
```sql
SELECT qi.id, qi.quote_id, qi.product_name, qi.calc_snapshot
FROM quote_items qi
JOIN quotes q ON q.id = qi.quote_id
WHERE q.status = 'won' 
  AND qi.calc_snapshot IS NULL;
```
**Esperado:** 0 resultados ✅

---

### 4. Verificar estoque negativo
```sql
SELECT id, name, sku, stock_quantity
FROM products
WHERE stock_quantity < 0;
```
**Esperado:** 0 resultados ✅

---

### 5. Verificar MC% < 18%
```sql
SELECT 
  qi.quote_id,
  qi.product_name,
  (qi.calc_snapshot->>'mc_percent')::NUMERIC as mc_percent
FROM quote_items qi
JOIN quotes q ON q.id = qi.quote_id
WHERE q.status = 'won'
  AND qi.calc_snapshot IS NOT NULL
  AND (qi.calc_snapshot->>'mc_percent')::NUMERIC < 18
ORDER BY (qi.calc_snapshot->>'mc_percent')::NUMERIC;
```
**Esperado:** Apenas casos com justificativa ⚠️

---

## ✅ ACCEPTANCE CRITERIA - STATUS

| AC | Descrição | Status |
|----|-----------|--------|
| **AC-01** | Rastreabilidade do orçamento até financeiro + estoque | 🟡 Aguardando Teste |
| **AC-02** | Preço nasce do módulo de precificação com snapshot | 🟡 Aguardando Teste |
| **AC-03** | BOM/processo consistente (N/A para móveis simples) | ⚪ N/A |
| **AC-04** | COGS ≈ custo de estoque (< 1% diff) | 🟡 Aguardando Teste |
| **AC-05** | Impostos/taxas/comissão provisionados | 🟡 Aguardando Teste |
| **AC-06** | Estoque impede saldo negativo | 🟡 Aguardando Teste |
| **AC-07** | Logs de eventos completos | 🟡 Aguardando Teste |

---

## 🚀 PRÓXIMOS PASSOS

1. ✅ **Executar T1-T5** com dados reais em DEV
2. 📸 **Capturar screenshots** dos resultados
3. 📊 **Preencher matriz de rastreabilidade** com IDs reais
4. 🐛 **Corrigir bugs** encontrados
5. ✅ **Re-testar** após correções
6. 🚢 **Deploy em PRODUÇÃO**
7. 📅 **Auditar novamente** após 1 semana de uso

---

## 📝 NOTAS IMPORTANTES

⚠️ **Warnings de Segurança Pré-Existentes:**
- Os 10 warnings do linter são **anteriores** a esta implementação
- Não foram introduzidos por esta feature
- Devem ser corrigidos separadamente

🔧 **Configurações Necessárias:**
- Produtos devem ter campo `cost` preenchido
- Tabela `cost_profiles` pode estar vazia (usa custo do produto como fallback)
- Canal padrão = 'balcao'

📦 **Dependências:**
- Supabase triggers criados
- Coluna `calc_snapshot` em `quote_items`
- Hooks React implementados

---

**Última Atualização:** 2025-01-22 19:45 BRT  
**Implementado por:** IA Assistant  
**Aprovado por:** [Pendente]