# 📐 Guia: Rules & Commands do Cursor

**Atualizado**: 04/12/2025

---

## ❓ O Que São Rules e Commands?

### **Rules** (Regras)
Instruções **permanentes** que a AI deve seguir **sempre** neste projeto.

**Exemplo**:
```
"Sempre use alias @/ nos imports"
"Nunca hardcode cores, use design tokens"
```

### **Commands** (Comandos)
Atalhos customizados para tarefas **repetitivas**.

**Exemplo**:
```
/criar-modulo → Gera estrutura completa de módulo
/criar-componente → Gera componente com template
```

---

## 🎯 POR QUE ESTÁ VAZIO?

Por padrão, o Cursor não tem regras. Você precisa criar **regras customizadas** para o seu projeto.

**Benefícios de ter regras**:
- ✅ AI segue automaticamente padrões do projeto
- ✅ Menos repetição ("use alias @/", "siga convenções")
- ✅ Mais consistência no código gerado
- ✅ Menos erros e correções

---

## 📋 RULES RECOMENDADAS PARA BARON HUB

Copie e cole estas regras no Cursor:

### 🔧 COMO ADICIONAR RULES

1. Abra: **Settings → Rules and Commands → Rules**
2. Clique: **"Add Rule"**
3. Cole uma regra abaixo
4. Salve

---

### **Rule 1: Estrutura do Projeto** ⭐⭐⭐

```markdown
# Estrutura Baron Hub

Este projeto tem 3 camadas:
- src/core/ (portável, sem dependências externas)
- src/modules/ (negócio, estrutura: sistema/area/modulo)
- src/integrations/ (APIs externas)

Core NUNCA pode depender de modules.
Sempre verifique docs/WORKFLOW_E_ESTRUTURA.md antes de criar código.
```

---

### **Rule 2: Imports e Nomenclatura** ⭐⭐⭐

```markdown
# Convenções de Código

SEMPRE use:
- Alias @/ para imports (nunca relativos profundos)
- PascalCase para componentes React (.tsx)
- camelCase para hooks (use*.ts)
- kebab-case para pastas
- snake_case com prefixo para tabelas SQL (core_, core_hub_, [modulo]_)

NUNCA:
- Imports relativos como ../../../
- Misturar convenções
```

---

### **Rule 3: Design System** ⭐⭐⭐

```markdown
# Design System

SEMPRE use design tokens e CSS Variables:
- Cores: className="bg-[--color-primary]"
- Hooks: useTheme(), useSemanticColor()

NUNCA hardcode cores:
- ❌ className="bg-blue-500"
- ❌ style={{ color: '#10b981' }}

Use cores semânticas: assignedColor, freeColor, successColor, etc.
```

---

### **Rule 4: Multi-Tenancy** ⭐⭐

```markdown
# Multi-Tenancy Obrigatório

Ao criar tabelas SQL:
- SEMPRE incluir hub_company_id UUID REFERENCES core_hub_companies(id)
- SEMPRE incluir scope_set_id, is_global, effective_scope
- SEMPRE aplicar RLS policies

Ao criar queries:
- Usar useCompanyScope() para filtrar por empresa
- Verificar isolamento de dados entre empresas
```

---

### **Rule 5: Documentação** ⭐

```markdown
# Documentação

SEMPRE documentar:
- JSDoc em componentes e funções
- README.md ao criar módulo
- Atualizar docs/WORKFLOW_E_ESTRUTURA.md se mudar estrutura

Estrutura de JSDoc:
/**
 * NomeDoComponente - Descrição breve
 * 
 * @example
 * ```tsx
 * <NomeDoComponente prop={value} />
 * ```
 */
```

---

### **Rule 6: Módulos** ⭐

```markdown
# Criação de Módulos

Estrutura padrão de módulo:
src/modules/[sistema]/[area]/[modulo]/
├── config/
│   ├── module.config.ts
│   └── menu.config.ts
├── pages/
│   └── Index.tsx
├── components/
├── hooks/
├── services/
├── types/
└── README.md

Registrar em src/moduleRegistry.ts após criar.
```

---

## 🎯 COMMANDS RECOMENDADOS

### **Command 1: Criar Módulo**

**Nome**: `criar-modulo`  
**Prompt**:
```
Crie um novo módulo seguindo a estrutura padrão do Baron Hub:

1. Pergunte: sistema, área, nome do módulo
2. Crie estrutura completa em src/modules/[sistema]/[area]/[modulo]/
3. Gere: config/module.config.ts, config/menu.config.ts, pages/Index.tsx, README.md
4. Adicione import e registro em src/moduleRegistry.ts
5. Mostre próximos passos

Siga docs/WORKFLOW_E_ESTRUTURA.md
```

---

### **Command 2: Criar Componente UI**

**Nome**: `criar-componente`  
**Prompt**:
```
Crie um novo componente UI seguindo padrões do Baron Hub:

1. Pergunte: nome do componente, escopo (core ou módulo específico)
2. Crie em local apropriado:
   - Global: src/core/ui/library/[Nome].tsx
   - Módulo: src/modules/[modulo]/components/[Nome].tsx
3. Use template padrão com JSDoc completo
4. Use design tokens (nunca hardcode cores)
5. Adicione tipos TypeScript
6. Mostre exemplo de uso

Inclua imports com alias @/
```

---

### **Command 3: Analisar Sistema Lab**

**Nome**: `analisar-lab`  
**Prompt**:
```
Analise um sistema em _lab/sistemas-referencia/:

1. Pergunte qual sistema analisar
2. Mapeie estrutura de pastas
3. Identifique padrões úteis
4. Liste componentes reutilizáveis
5. Compare com estrutura do Baron Hub
6. Sugira adaptações viáveis
7. Liste possíveis integrações

Documente descobertas em _lab/aprendizados/notas.md
```

---

### **Command 4: Criar Tabela Multi-Tenant**

**Nome**: `criar-tabela`  
**Prompt**:
```
Crie uma nova tabela com suporte multi-tenant:

1. Pergunte: nome da tabela, módulo, campos necessários
2. Gere SQL seguindo template:
   - Prefixo correto (core_, core_hub_, [modulo]_)
   - Campos multi-tenant (hub_company_id, scope_set_id, is_global)
   - Timestamps (created_at, updated_at)
   - Trigger para updated_at
   - RLS policies
   - Índices apropriados
3. Adicione em supabase/migrations/[timestamp]_create_[nome].sql
4. Gere tipos TypeScript correspondentes
5. Sugira integração com instalador

Siga padrões de docs/WORKFLOW_E_ESTRUTURA.md
```

---

### **Command 5: Revisar PR**

**Nome**: `revisar-codigo`  
**Prompt**:
```
Revise código seguindo checklist do Baron Hub:

Verificar:
- [ ] Nomenclatura correta (PascalCase, camelCase, kebab-case)
- [ ] Imports com alias @/
- [ ] Design tokens usados (não hardcode)
- [ ] Multi-tenancy incluído (se aplicável)
- [ ] RLS policies aplicadas
- [ ] JSDoc presente
- [ ] Sem dependências Core → Modules
- [ ] README atualizado (se necessário)
- [ ] Sem erros de linter

Use docs/WORKFLOW_E_ESTRUTURA.md como referência.
```

---

## 🚀 COMO ADICIONAR NO CURSOR

### Adicionar Rules

1. **Abra**: Settings (Ctrl+,)
2. **Navegue**: Rules and Commands → Rules
3. **Clique**: "+ Add Rule"
4. **Cole**: Uma regra acima
5. **Salve**: Ctrl+S
6. **Repita**: Para cada regra

### Adicionar Commands

1. **Abra**: Settings (Ctrl+,)
2. **Navegue**: Rules and Commands → Commands
3. **Clique**: "+ Add Command"
4. **Preencha**:
   - Name: `/criar-modulo`
   - Prompt: (cole o prompt acima)
5. **Salve**: Ctrl+S
6. **Use**: Digite `/criar-modulo` no chat

---

## 💡 PRIORIDADE DE IMPLEMENTAÇÃO

### 🔴 ADICIONE AGORA (Alta Prioridade)

- Rule 1: Estrutura do Projeto
- Rule 2: Imports e Nomenclatura
- Rule 3: Design System
- Command 1: Criar Módulo

### 🟡 ADICIONE DEPOIS (Média Prioridade)

- Rule 4: Multi-Tenancy
- Rule 5: Documentação
- Command 2: Criar Componente
- Command 4: Criar Tabela

### 🟢 OPCIONAL (Baixa Prioridade)

- Rule 6: Módulos
- Command 3: Analisar Lab
- Command 5: Revisar PR

---

## 📈 IMPACTO DAS RULES

### SEM RULES (Antes)
```
Você: "Crie um componente de lista de usuários"
AI: [cria com import relativo ../../../, cores hardcoded]
Você: "Use alias @/ e design tokens"
AI: [corrige]
```

### COM RULES (Depois)
```
Você: "Crie um componente de lista de usuários"
AI: [cria DIRETO com @/, design tokens, JSDoc, padrão correto]
Você: "Perfeito! ✅"
```

---

## 🎯 RULES vs DOCUMENTAÇÃO

| Rules | Documentação |
|-------|--------------|
| Instruções **curtas** e **diretas** | Explicações **completas** |
| AI segue **automaticamente** | AI consulta **quando necessário** |
| Máximo 2-3 parágrafos por rule | Quantas páginas precisar |
| Sempre aplicadas | Consultadas sob demanda |

**Use os dois!**
- Rules: Padrões obrigatórios
- Docs: Contexto e explicações

---

## 📝 TEMPLATE DE RULE

```markdown
# [Título da Regra]

[Descrição breve do que fazer]

SEMPRE:
- Item 1
- Item 2

NUNCA:
- Item 1
- Item 2

[Referência opcional: docs/ARQUIVO.md]
```

---

## 🔗 DOCUMENTAÇÃO RELACIONADA

- [WORKFLOW_E_ESTRUTURA.md](./WORKFLOW_E_ESTRUTURA.md) - Estrutura e padrões
- [AI_CONTEXT.md](./AI_CONTEXT.md) - Contexto do projeto
- [CURSOR_DOCS_GUIDE.md](./CURSOR_DOCS_GUIDE.md) - Sobre a seção Docs

---

## ✅ PRÓXIMOS PASSOS

1. **Adicione** as 3 rules principais (5 min)
2. **Adicione** 1-2 commands úteis (5 min)
3. **Teste** no chat
4. **Ajuste** conforme necessário

**Total**: 10-15 minutos para setup completo!

---

**Criado**: 04/12/2025  
**Versão**: 1.0

