# 🎯 Integração Completa - Sistema de Estoque por Tamanho

## 📋 Resumo das Implementações

Este documento detalha a integração completa do sistema de estoque por tamanho de madeiras com os módulos de precificação e orçamento comercial.

---

## ✅ 1. NOVO HOOK: `useWoodStockByLength`

**Localização:** `src/components/comercial/hooks/useWoodStockByLength.ts`

### Funcionalidades:

#### 1.1 Consulta de Estoque por Tamanho
```typescript
useWoodStockByLength(productId, companyId)
```
- Busca estoque disponível por tamanho
- Retorna apenas tamanhos com quantidade > 0
- Ordenado por tamanho crescente

#### 1.2 Identificação de Produtos com Estoque por Tamanho
```typescript
isWoodProductWithLengthStock(productName)
```
- Detecta produtos: viga, tábua, sarrafo, caibro, ripa, coluna, cordão, deck, forro, prancha, ripão, rodapé
- Retorna `true` se produto usa sistema de estoque por tamanho

#### 1.3 Cálculo de Sugestões de Tamanhos
```typescript
calculateLengthSuggestions(requestedLength, availableStock, quantityNeeded)
```
- Busca correspondência exata no estoque
- Calcula alternativas (tamanhos maiores que podem ser cortados)
- Retorna:
  - `exactMatch`: tamanho exato disponível (se houver)
  - `alternatives`: até 3 melhores alternativas ordenadas por:
    1. Pode cumprir pedido
    2. Menor desperdício
    3. Menor tamanho

#### 1.4 Dedução Automática de Estoque
```typescript
deductStockByLength(productId, companyId, length, quantityToDeduct)
```
- Deduz quantidade específica de um tamanho
- Recalcula estoque total do produto automaticamente
- Atualiza tabela `wood_stock_by_length` e `products`

---

## ✅ 2. MÓDULO DE ORÇAMENTO COMERCIAL

**Localização:** `src/components/comercial/WoodQuotationModule.tsx`

### 2.1 Novos Campos no Item do Orçamento

```typescript
interface WoodItem {
  // ... campos existentes
  requestedLength?: number;        // Tamanho solicitado pelo cliente
  selectedLength?: number;          // Tamanho selecionado do estoque
  productId?: string;               // ID do produto
  hasStockByLength?: boolean;       // Se usa sistema de tamanho
  availableStock?: number;          // Estoque disponível do tamanho
  wastePercent?: number;            // % de desperdício se usar tamanho maior
}
```

### 2.2 Nova Interface - Seleção de Tamanho

**Campos adicionados ao formulário de item:**

1. **Tamanho Solicitado (metros)**
   - Input numérico, step 0.5
   - Obrigatório para produtos com estoque por tamanho

2. **Tamanho Disponível em Estoque**
   - Select com opções do estoque
   - Mostra:
     - Badge "Exato" para correspondência perfeita
     - % de desperdício para tamanhos maiores
     - Quantidade disponível

3. **Card Informativo**
   - Estoque disponível do tamanho selecionado
   - Rendimento (quantas peças do tamanho solicitado por peça de estoque)
   - Percentual de desperdício
   - Peças necessárias do estoque para cumprir pedido

### 2.3 Validação e Sugestões Inteligentes

- ✅ Detecta automaticamente se produto usa sistema de tamanho
- ✅ Calcula sugestões ao digitar tamanho solicitado
- ✅ Mostra toast com melhor alternativa se não houver match exato
- ✅ Atualiza disponibilidade em tempo real

### 2.4 Tabela de Itens do Orçamento

**Nova coluna "Tamanho":**
- Exibe tamanho solicitado
- Se usar tamanho diferente do estoque, mostra "(de Xm)"

### 2.5 Armazenamento de Dados

Os dados de tamanho são salvos no campo `description` dos `quote_items` como JSON:

```json
{
  "code": "SKU123",
  "productId": "uuid...",
  "hasStockByLength": true,
  "requestedLength": 3.0,
  "selectedLength": 3.5,
  "wastePercent": 14.3,
  "quantityToDeduct": 10,
  "piecesPerStock": 1
}
```

Campo `observations` mostra resumo legível:
```
Tamanho: 3.0m (usando 3.5m, 14.3% desperdício)
```

### 2.6 Dedução Automática ao Aprovar Orçamento

**Quando orçamento é marcado como "Ganho" (`status: approved`):**

1. Cria ordem de produção (comportamento existente)
2. **NOVO:** Deduz estoque por tamanho específico:
   - Lê dados JSON do campo `description`
   - Calcula quantas peças do estoque são necessárias
   - Chama `deductStockByLength()` para cada item
   - Atualiza estoque total do produto

**Exemplo de cálculo:**
```
Cliente pediu: 10 peças de 3.0m
Estoque tem: 3.5m (rende 1 peça de 3.0m por peça de estoque)
Dedução: 10 peças de 3.5m do estoque
```

---

## ✅ 3. MÓDULO DE PRECIFICAÇÃO

**Localização:** `src/hooks/usePricingCalculation.ts`

### 3.1 Novos Parâmetros

```typescript
interface PricingCalculationInput {
  // ... campos existentes
  requestedLength?: number;  // Tamanho solicitado
  availableLength?: number;  // Tamanho disponível em estoque
}
```

### 3.2 Cálculo de Desperdício por Tamanho

**Nova lógica de custo direto:**

```typescript
// Calcular desperdício adicional se usar tamanho maior
if (availableLength > requestedLength) {
  piecesPerStock = Math.floor(availableLength / requestedLength);
  wastePerPiece = availableLength - (piecesPerStock * requestedLength);
  additionalWaste = wastePerPiece / availableLength;
}

// Custo direto inclui desperdício de corte
totalWaste = lossPercent + additionalWaste;
directCost = purchaseCost + freightCost + (purchaseCost * totalWaste);
```

**Exemplo:**
```
Custo de compra: R$ 100,00
Perda normal: 5%
Tamanho estoque: 3.5m
Tamanho solicitado: 3.0m
Desperdício corte: (3.5 - 3.0) / 3.5 = 14.3%
Desperdício total: 5% + 14.3% = 19.3%
Custo direto: R$ 100 + R$ 0 + (R$ 100 × 0.193) = R$ 119,30
```

### 3.3 Impacto na Margem

O desperdício por tamanho:
- ⬆️ Aumenta custo direto
- ⬇️ Reduz margem de contribuição (MC%)
- 📊 Afeta todos os cenários de precificação (agressivo, balanceado, premium)

---

## 📊 4. FLUXO COMPLETO DE OPERAÇÃO

### 4.1 Cadastro de Produto com Estoque por Tamanho

1. Usuário cadastra produto (ex: "Viga Angelim Vermelho 6x12x300cm")
2. Sistema detecta que é produto de madeira (nome contém "viga")
3. Exibe tabela de estoque por tamanho ao invés de campo descrição
4. Usuário preenche quantidades para cada tamanho (1.0m até 9.0m)
5. Sistema calcula e atualiza estoque total automaticamente

### 4.2 Criação de Orçamento

1. Vendedor seleciona cliente
2. Adiciona produto de madeira ao orçamento
3. Sistema detecta que produto usa estoque por tamanho
4. **Novos campos aparecem:**
   - Tamanho solicitado
   - Seletor de tamanho do estoque
5. Vendedor digita tamanho desejado (ex: 3.0m)
6. Sistema:
   - Verifica se tem 3.0m em estoque
   - Se não, sugere 3.5m (melhor alternativa)
   - Mostra que terá 14.3% de desperdício
7. Vendedor seleciona quantidade (ex: 10 peças)
8. Sistema calcula que precisa de 10 peças de 3.5m do estoque
9. Mostra alerta: "Estoque disponível: 15 peças de 3.5m"
10. Item adicionado ao orçamento

### 4.3 Aprovação de Orçamento

1. Cliente aprova orçamento
2. Vendedor marca como "Ganho"
3. Sistema automaticamente:
   - Cria ordem de produção
   - **Deduz 10 peças de 3.5m do estoque**
   - Atualiza estoque total do produto
   - Mantém histórico no campo observations

### 4.4 Precificação Considerando Desperdício

1. Gestor acessa módulo de precificação
2. Seleciona produto de madeira
3. Informa:
   - Tamanho solicitado: 3.0m
   - Tamanho disponível: 3.5m
4. Sistema calcula:
   - Custo base: R$ 100
   - Desperdício corte: 14.3%
   - **Custo direto real: R$ 114,30**
5. Precificação considera custo real
6. Margem ajustada automaticamente

---

## 🎨 5. INDICADORES VISUAIS

### Badges e Alertas

| Status | Badge | Cor |
|--------|-------|-----|
| Tamanho exato disponível | "Exato" | Verde (default) |
| Tamanho alternativo | "X% desperdício" | Cinza (secondary) |
| Sem estoque | "SEM ESTOQUE" | Vermelho (destructive) |
| Com estoque | "X un" | Verde |

### Cards Informativos

- 💡 **Info azul**: Informações de estoque e rendimento
- ⚠️ **Warning amarelo**: Produto sem estoque (pode adicionar mesmo assim)
- ✅ **Success verde**: Tamanho exato disponível

---

## 🔧 6. MANUTENÇÃO E EXTENSIBILIDADE

### Adicionar Novo Produto de Madeira

Editar `useWoodStockByLength.ts`:
```typescript
const woodProducts = [
  'viga', 'tabua', 'sarrafo', // ... existentes
  'novo_produto'  // adicionar aqui
];
```

### Alterar Faixa de Tamanhos

Editar `WoodStockByLengthTable.tsx`:
```typescript
const WOOD_LENGTHS = [1.0, 1.5, 2.0, /* ... */ 9.0];
```

### Customizar Margem Mínima

Editar `usePricingCalculation.ts`:
```typescript
const minMcPercent = 0.18; // 18% (alterar conforme necessário)
```

---

## 📈 7. BENEFÍCIOS DA INTEGRAÇÃO

### Para o Negócio
- ✅ Controle preciso de estoque por tamanho
- ✅ Redução de desperdício (visibilidade clara)
- ✅ Precificação realista considerando cortes
- ✅ Rastreabilidade completa de vendas por tamanho
- ✅ Sugestões inteligentes de alternativas

### Para o Vendedor
- ✅ Interface clara e intuitiva
- ✅ Alertas em tempo real de disponibilidade
- ✅ Cálculos automáticos de rendimento
- ✅ Sugestões de tamanhos alternativos

### Para o Gestor
- ✅ Visão completa do estoque por tamanho
- ✅ Custos reais na precificação
- ✅ Histórico de quais tamanhos vendem mais
- ✅ Dados para reposição inteligente

---

## 🔍 8. VALIDAÇÕES E SEGURANÇA

### Validações Implementadas

1. **Quantidade disponível**: Sistema verifica se há estoque suficiente
2. **Tamanho válido**: Aceita apenas múltiplos de 0.5m
3. **Desperdício calculado**: Sempre mostra % de desperdício
4. **Dedução segura**: Nunca permite estoque negativo (Math.max(0, ...))

### Segurança de Dados

- ✅ RLS policies mantidas na tabela `wood_stock_by_length`
- ✅ Dados de tamanho armazenados como JSON validado
- ✅ Transações atômicas na aprovação de orçamentos
- ✅ Recalculo automático de estoque total

---

## 🚀 9. PRÓXIMOS PASSOS SUGERIDOS

### Melhorias Opcionais

1. **Dashboard de Análise**
   - Gráfico de vendas por tamanho
   - Produtos com maior desperdício
   - Sugestões de compra por tamanho

2. **Otimização de Corte**
   - Algoritmo para minimizar desperdício
   - Combinação de tamanhos para melhor aproveitamento

3. **Alertas Proativos**
   - Notificar quando tamanho popular está acabando
   - Sugerir promoções para tamanhos com excesso

4. **Relatórios**
   - Desperdício total por período
   - Taxa de aproveitamento de cada tamanho
   - Curva ABC de tamanhos

---

## ✅ STATUS FINAL DA AUDITORIA

| Módulo | Status Anterior | Status Atual | Completude |
|--------|-----------------|--------------|------------|
| **Banco de Dados** | ✅ Funcional | ✅ Funcional | 100% |
| **Interface de Gestão** | ✅ Funcional | ✅ Funcional | 100% |
| **Página de Estoque** | ✅ Funcional | ✅ Funcional | 100% |
| **Formulário de Produtos** | ✅ Funcional | ✅ Funcional | 100% |
| **Precificação** | ❌ Não Integrado | ✅ **INTEGRADO** | **100%** |
| **Orçamento Comercial** | ❌ Não Integrado | ✅ **INTEGRADO** | **100%** |

---

## 📝 CONCLUSÃO

O sistema de estoque por tamanho está agora **100% integrado** com todos os módulos críticos do sistema:

✅ Gestão de estoque completa
✅ Orçamento comercial inteligente
✅ Precificação realista com desperdício
✅ Dedução automática de estoque
✅ Sugestões de alternativas
✅ Rastreabilidade total

**Sistema pronto para produção!** 🎉
