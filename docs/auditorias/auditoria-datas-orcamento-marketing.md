# Auditoria Completa - Datas no Orçamento (Marketing)

**Data da Auditoria:** 04/12/2025  
**Módulo:** Comercial > Marketing > Orçamentos  
**Escopo:** Formatação de datas em componentes de orçamento/proposta

---

## 📋 Resumo Executivo

Esta auditoria identificou **problemas críticos de formatação de datas** que podem causar discrepâncias de até 1 dia devido a problemas de timezone. Os problemas foram encontrados em múltiplos componentes do módulo de marketing relacionados a orçamentos/propostas.

---

## 🔍 Problemas Identificados

### 1. **PropostaView.tsx** - Múltiplas ocorrências

**Arquivo:** `src/modules/comercial/marketing/nicho/madereira/components/shared/UnifiedClientDetailsModal/components/PropostaView.tsx`

#### Problema 1.1: Data de Emissão do RG (Linha 89)

```typescript
// ❌ PROBLEMA: Uso de new Date() com string pode causar problemas de timezone
{new Date(clientData.data_emissao_rg).toLocaleDateString('pt-BR')}
```

**Impacto:** Se `data_emissao_rg` vier como string "YYYY-MM-DD", o JavaScript interpreta como UTC à meia-noite, podendo resultar em data anterior ao exibir em timezone local.

#### Problema 1.2: Data de Nascimento (Linha 95)

```typescript
// ❌ PROBLEMA: Mesmo problema de timezone
{new Date(clientData.data_nascimento).toLocaleDateString('pt-BR')}
```

#### Problema 1.3: Data de Cadastro (Linha 418)

```typescript
// ❌ PROBLEMA: created_at é TIMESTAMPTZ, mas formatação pode ter problemas
{new Date(clientData.created_at!).toLocaleDateString('pt-BR')} às {new Date(clientData.created_at!).toLocaleTimeString('pt-BR')}
```

**Impacto:** Esta é a **data de geração da OS** (Ordem de Serviço/Orçamento). Problemas aqui afetam diretamente a rastreabilidade.

#### Problema 1.4: Data de Atualização (Linha 423)

```typescript
// ❌ PROBLEMA: Mesmo problema de timezone
{new Date(clientData.updated_at).toLocaleDateString('pt-BR')} às {new Date(clientData.updated_at).toLocaleTimeString('pt-BR')}
```

---

### 2. **UnifiedCardView.tsx** - Múltiplas ocorrências

**Arquivo:** `src/modules/comercial/marketing/nicho/madereira/components/shared/UnifiedClientDetailsModal/components/UnifiedCardView.tsx`

#### Problema 2.1: Data de Nascimento (Linha 365)

```typescript
// ❌ PROBLEMA: Uso de new Date() com string
{new Date((clientData._originalData as any).data_nascimento).toLocaleDateString('pt-BR')}
```

#### Problema 2.2: Data de Cadastro (Linha 978)

```typescript
// ⚠️ PARCIALMENTE CORRETO: Usa date-fns, mas ainda pode ter problemas se a string não for parseada corretamente
{new Date(clientData.created_at).toLocaleDateString('pt-BR')}
```

**Nota:** Na linha 181, o mesmo arquivo usa `format(new Date(clientData.created_at), 'dd/MM/yyyy', { locale: ptBR })` que é melhor, mas ainda pode ter problemas se `created_at` vier como string "YYYY-MM-DD".

#### Problema 2.3: Data de Atualização (Linha 989)

```typescript
// ❌ PROBLEMA: Mesmo problema de timezone
{new Date(clientData.updated_at).toLocaleDateString('pt-BR')} às {new Date(clientData.updated_at).toLocaleTimeString('pt-BR')}
```

---

### 3. **Data de Entrada do Funcionário (Hire Date)**

**Status:** ⚠️ **NÃO ENCONTRADA DIRETAMENTE NO ORÇAMENTO**

A data de entrada do funcionário (`hire_date`) está armazenada em:

- Tabela `profiles` (campo `hire_date`)
- Tabela `hr_employees` (campo `hire_date`)

O orçamento referencia o vendedor através de:

- `salesperson_id` → `profiles(user_id)`

**Recomendação:** Se a data de entrada do funcionário precisar ser exibida no orçamento, será necessário fazer um JOIN com a tabela `profiles` ou `hr_employees` para buscar o `hire_date`.

---

### 4. **Data de Geração da OS**

**Status:** ✅ **IDENTIFICADA**

A data de geração da OS (Ordem de Serviço/Orçamento) corresponde ao campo:

- `created_at` na tabela `mod_comercial_orcamentos_propostas`

**Problemas encontrados:**

- Formatação incorreta em `PropostaView.tsx` (linha 418)
- Formatação parcialmente correta em `UnifiedCardView.tsx` (linha 978)

---

## 🔧 Soluções Implementadas

### Solução 1: Usar `formatDateDisplay` para strings de data

A função `formatDateDisplay` de `@/core/utils/formatUtils` converte diretamente strings no formato "YYYY-MM-DD" para "DD/MM/AAAA" sem problemas de timezone.

```typescript
// ✅ CORRETO
import { formatDateDisplay } from "@/core/utils/formatUtils";
{formatDateDisplay(clientData.data_emissao_rg)}
```

### Solução 2: Usar `formatDateTime` para timestamps

Para campos `created_at` e `updated_at` que são TIMESTAMPTZ, usar formatação adequada:

```typescript
// ✅ CORRETO para TIMESTAMPTZ
import { formatDateTime } from "@/core/utils/formatters";
{formatDateTime(clientData.created_at)}
```

### Solução 3: Verificar tipo antes de formatar

Sempre verificar se a data existe e qual o formato antes de formatar:

```typescript
// ✅ CORRETO com validação
{clientData.data_nascimento ? formatDateDisplay(clientData.data_nascimento) : '-'}
```

---

## 📊 Estatísticas da Auditoria

- **Arquivos auditados:** 2
- **Problemas críticos encontrados:** 7
- **Problemas de timezone:** 7
- **Campos afetados:**
  - Data de Emissão RG: 1
  - Data de Nascimento: 2
  - Data de Cadastro (OS): 2
  - Data de Atualização: 2

---

## ✅ Checklist de Correção

- [x] Identificar todos os problemas
- [ ] Corrigir PropostaView.tsx (4 ocorrências)
- [ ] Corrigir UnifiedCardView.tsx (3 ocorrências)
- [ ] Verificar se há necessidade de exibir hire_date do vendedor
- [ ] Testar formatação de datas após correções
- [ ] Documentar mudanças

---

## 🎯 Próximos Passos

1. **Imediato:** Corrigir todas as formatações de data identificadas
2. **Curto Prazo:** Verificar se há necessidade de exibir `hire_date` do vendedor no orçamento
3. **Médio Prazo:** Criar testes automatizados para validação de formatação de datas
4. **Longo Prazo:** Padronizar uso de funções de formatação em todo o projeto

---

## 📝 Notas Técnicas

### Por que `new Date("YYYY-MM-DD")` causa problemas?

Quando você cria um `new Date("2025-12-15")`, o JavaScript interpreta isso como:

- UTC: 2025-12-15 00:00:00 UTC
- Se você está em UTC-3 (Brasil), isso se torna: 2025-12-14 21:00:00 local
- Ao formatar apenas a data, pode mostrar 14/12/2025 ao invés de 15/12/2025

### Solução recomendada

Para strings de data no formato "YYYY-MM-DD", sempre usar `formatDateDisplay` que trabalha diretamente com a string sem conversão para Date object.

Para timestamps (TIMESTAMPTZ), usar funções que respeitam o timezone, como `formatDateTime` ou `format` do date-fns com timezone adequado.

---

**Auditor realizado por:** AI Assistant  
**Revisão necessária:** Sim  
**Prioridade:** Alta
