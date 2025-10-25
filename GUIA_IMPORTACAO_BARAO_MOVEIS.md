# 📥 GUIA DE IMPORTAÇÃO - BARÃO DOS MÓVEIS

## ✅ O QUE FOI IMPLEMENTADO

### 1. Estrutura de Banco de Dados
- ✅ Tabela `commission_rules` - Regras de comissão progressiva
- ✅ Tabela `order_installments` - Controle de parcelas de vendas
- ✅ Campos adicionados em `quotes`:
  - `document_number` - Número do pedido
  - `gross_amount` - Valor bruto
  - `discount_amount` - Desconto
  - `net_amount` - Valor líquido
  - `card_fee_amount` - Taxa de cartão
  - `amount_to_receive` - A receber
  - `received_amount` - Recebido
  - `salesperson_id` - ID do vendedor
  - `salesperson_name` - Nome do vendedor
  - `payment_method_id` - Forma de pagamento
  - `due_date` - Data de vencimento
  - `sale_date` - Data da venda
  - `sale_type` - Tipo de venda (PED)

### 2. Importador Inteligente
- ✅ Leitura de múltiplas abas de meses
- ✅ Detecção automática de parcelas (1x, 2x, até 15x)
- ✅ Criação automática de clientes
- ✅ Vinculação automática de vendedores
- ✅ Cálculo de taxas de cartão
- ✅ Controle de status de recebimento
- ✅ Preview dos dados antes da importação
- ✅ Validação de dados

## ✅ OTIMIZAÇÕES IMPLEMENTADAS (v1.1)

### Melhorias de Performance:
- ✅ **Cache de clientes e vendedores** - Reduz consultas repetidas ao banco
- ✅ **Detecção de duplicatas** - Evita importar vendas já existentes
- ✅ **Processamento em batch** - Importação mais rápida

### Melhorias de Parsing:
- ✅ **Detecção avançada de datas** - Suporta DD/MM/YYYY, DD/MM/YY e formatos Excel
- ✅ **Normalização de formas de pagamento** - Padroniza PIX, Crédito, Débito, etc.
- ✅ **Validação de anos** - Corrige automaticamente anos de 2 dígitos
- ✅ **Detecção de linhas de resumo** - Ignora totais e cabeçalhos

### Melhorias de Interface:
- ✅ **Estatísticas visuais** - Cards coloridos com números grandes
- ✅ **Preview aprimorado** - Destaque de erros com cores
- ✅ **Indicador de parcelas** - Mostra quantas parcelas cada venda tem
- ✅ **Status de recebimento** - Verde para pago, laranja para pendente
- ✅ **Truncamento de texto** - Nomes longos com tooltip

---

## 📋 COMO USAR O IMPORTADOR

### Passo 1: Preparar a Planilha
Use sua planilha Excel atual do Barão dos Móveis. **Não precisa modificar nada!**

A planilha deve ter as seguintes colunas (em qualquer ordem):
- Data
- Tipo (PED)
- Dcto (Número do documento/pedido)
- Cliente
- Vendedor(a)
- Vl Bruto
- Desc (Desconto)
- Vl.Líquido
- Forma Pgto
- Vencto
- Vl.a receber
- Tx Cartão
- Vl.Recebido

### Passo 2: Acessar o Módulo Financeiro
1. Faça login no sistema
2. Vá para o menu **Financeiro**
3. Clique na aba **"Importar Móveis"**

### Passo 3: Fazer o Upload
1. Clique em "Selecionar Planilha Excel"
2. Escolha o arquivo `.xlsx` ou `.xls`
3. Aguarde o processamento

### Passo 4: Revisar os Dados
O sistema mostrará:
- ✅ **Vendas válidas** - Prontas para importar
- ❌ **Vendas com erro** - Precisam de correção
- ⚠️ **Avisos** - Dados incompletos mas importáveis

Você verá um preview das primeiras 50 vendas.

### Passo 5: Importar
1. Revise as estatísticas
2. Clique em **"Importar X Vendas Válidas"**
3. Aguarde a conclusão (você verá uma barra de progresso)

---

## 🔄 O QUE O SISTEMA FAZ AUTOMATICAMENTE

### 1. Criação de Clientes
- Busca cliente existente pelo nome
- Se não encontrar, cria um novo
- Armazena histórico de compras

### 2. Vinculação de Vendedores
- Busca vendedor pelo nome na base
- Associa vendas ao vendedor correto
- Permite análise de performance

### 3. Detecção de Parcelas
O sistema reconhece automaticamente:
- "1x crédito" → 1 parcela
- "10x crédito" → 10 parcelas
- "5X crédito" → 5 parcelas
- Ignora espaços e maiúsculas
- Cria registro de cada parcela na tabela `order_installments`

### 4. Normalização de Pagamentos
Reconhece e padroniza:
- PIX (Itaú, Sicredi, etc.) → "PIX"
- Crédito/Credito → "Crédito"
- Débito/Debito → "Débito"
- Dinheiro/Espécie → "Dinheiro"
- Cheque → "Cheque"
- Boleto → "Boleto"
- Permuta → "Permuta"
- Vale Troca → "Vale Troca"
- Em Aberto → "Em Aberto"

### 5. Cálculo de Taxas
- Extrai taxa de cartão da coluna "Tx Cartão"
- Calcula valor líquido recebido
- Registra na venda

### 5. Status de Pagamento
- Se **Recebido = A Receber** → Status: `won` (ganha/paga)
- Se **Recebido < A Receber** → Status: `pending` (pendente)
- Permite controle de inadimplência

---

## 📊 DADOS IMPORTADOS POR VENDA

Cada venda terá:
```
✓ Número do Pedido
✓ Data da Venda
✓ Cliente (criado ou vinculado)
✓ Vendedor(a) (vinculado)
✓ Valor Bruto
✓ Desconto
✓ Valor Líquido
✓ Forma de Pagamento
✓ Data de Vencimento
✓ Valor a Receber
✓ Taxa de Cartão
✓ Valor Recebido
✓ Status (pago/pendente)
✓ Parcelas (se aplicável)
```

---

## ⚠️ VALIDAÇÕES E ERROS COMUNS

### Erros que Impedem a Importação:
1. **Data inválida** - Formato não reconhecido
2. **Cliente não informado** - Linha sem nome do cliente
3. **Valor zerado** - Venda sem valor líquido

### Avisos (Importa mesmo assim):
1. **Vendedor não encontrado** - Venda importada sem vendedor
2. **Data de vencimento ausente** - Usa data da venda
3. **Forma de pagamento não reconhecida** - Importa como "Outros"

---

## 📈 PRÓXIMOS PASSOS APÓS IMPORTAÇÃO

### 1. Verificar Importação
```sql
-- Ver vendas importadas
SELECT 
  document_number,
  sale_date,
  customer_name,
  salesperson_name,
  net_amount,
  received_amount,
  status
FROM quotes
WHERE company_id = 'seu-company-id'
ORDER BY sale_date DESC;
```

### 2. Conferir Clientes Criados
```sql
-- Ver novos clientes
SELECT name, created_at
FROM customers
WHERE company_id = 'seu-company-id'
ORDER BY created_at DESC;
```

### 3. Verificar Parcelas
```sql
-- Ver parcelas criadas
SELECT 
  q.document_number,
  i.installment_number,
  i.due_date,
  i.amount,
  i.status
FROM order_installments i
JOIN quotes q ON q.id = i.quote_id
WHERE i.company_id = 'seu-company-id'
ORDER BY i.due_date;
```

---

## 🎯 REGRAS DE COMISSÃO (PRÓXIMA ETAPA)

Para ativar o cálculo automático de comissões, cadastre as regras:

```sql
-- Exemplo: Regras do Barão dos Móveis
INSERT INTO commission_rules (company_id, min_sales_amount, max_sales_amount, base_commission_percent, bonus_amount, effective_commission_percent)
VALUES
  ('seu-company-id', 60000, 119999, 1.0, 0, 1.00),
  ('seu-company-id', 120000, 199999, 1.0, 200, 1.17),
  ('seu-company-id', 200000, 279999, 1.0, 1000, 1.50),
  ('seu-company-id', 280000, NULL, 1.0, 1800, 1.64);
```

---

## 📞 SUPORTE

### Problemas Comuns:

**1. "Nenhuma venda identificada"**
- Verifique se a planilha tem as colunas corretas
- Confira se há dados nas linhas
- Certifique-se de que não é uma aba de categorias

**2. "Muitas vendas com erro"**
- Baixe a planilha de exemplo
- Compare o formato
- Verifique datas e valores

**3. "Clientes duplicados"**
- O sistema busca por nome exato
- "João Silva" ≠ "Joao Silva"
- Padronize nomes na planilha antes de importar

---

## ✅ CHECKLIST DE SUCESSO

Antes de importar:
- [ ] Planilha no formato Excel (.xlsx ou .xls)
- [ ] Colunas com nomes corretos
- [ ] Datas no formato DD/MM/YYYY
- [ ] Valores numéricos (sem "R$" ou outros símbolos)
- [ ] Nomes de vendedores cadastrados no sistema
- [ ] Company ID correto selecionado

Após importar:
- [ ] Conferir total de vendas importadas
- [ ] Verificar clientes criados
- [ ] Validar valores totais
- [ ] Testar geração de relatórios
- [ ] Cadastrar regras de comissão

---

## 🚀 PRÓXIMAS FUNCIONALIDADES

Em desenvolvimento:
- [ ] Relatório de comissões por vendedor
- [ ] Dashboard de vendas por período
- [ ] Controle de metas mensais
- [ ] Alerta de contas a receber
- [ ] Integração com DRE
- [ ] Exportação de relatórios em PDF

---

**Versão:** 1.1 (Otimizada)  
**Data:** 2025-01-22  
**Sistema:** Barão Hub - Módulo Financeiro

### Changelog v1.1:
- ✅ Performance: Cache de clientes/vendedores
- ✅ Prevenção de duplicatas
- ✅ Parsing avançado de datas
- ✅ Normalização de formas de pagamento
- ✅ UI aprimorada com cards visuais
- ✅ Melhor feedback de progresso
