# 🤖 Guia Rápido para AI - Baron Hub

**Para**: Assistentes de IA trabalhando neste projeto  
**Atualizado**: 04/12/2025

---

## ⚡ INÍCIO RÁPIDO (30 SEGUNDOS)

### Primeira Vez Neste Projeto?

**LEIA NESTA ORDEM** (5 minutos no total):

1. **[AI_CONTEXT.md](./AI_CONTEXT.md)** (2 min) ← Contexto essencial
2. **[WORKFLOW_E_ESTRUTURA.md](./WORKFLOW_E_ESTRUTURA.md)** (3 min) ← Estrutura e padrões

### Trabalhando em Algo Específico?

| Tarefa | Documento |
|--------|-----------|
| 🆕 Criar funcionalidade | [WORKFLOW_E_ESTRUTURA.md](./WORKFLOW_E_ESTRUTURA.md) → Seção "Adicionar Nova Funcionalidade" |
| 🎨 Trabalhar com UI/Design | [src/core/ui/design-tokens/CUSTOMIZABLE_THEMES.md](../src/core/ui/design-tokens/CUSTOMIZABLE_THEMES.md) |
| 🗄️ Criar tabela no banco | [src/core/docs/guides/DATABASE_SYSTEMS.md](../src/core/docs/guides/DATABASE_SYSTEMS.md) |
| 🔧 Criar módulo | [src/core/docs/guides/CRIAR_FUNCIONALIDADES.md](../src/core/docs/guides/CRIAR_FUNCIONALIDADES.md) |
| 📚 Estudar sistema externo | [_lab/QUICK_START.md](../_lab/QUICK_START.md) |

---

## 🎯 REGRAS DE OURO

Memorize estas 10 regras:

1. ✅ **Core é portável** → Nunca dependa de modules
2. ✅ **Multi-tenancy sempre** → Sempre use `hub_company_id`
3. ✅ **Design tokens** → Nunca hardcode cores
4. ✅ **Alias @/** → Sempre use, nunca relativos profundos
5. ✅ **Nomenclatura consistente** → PascalCase/camelCase/kebab-case
6. ✅ **Documentar tudo** → JSDoc + README.md
7. ✅ **Consultar antes** → Veja WORKFLOW_E_ESTRUTURA.md
8. ✅ **Seguir estrutura** → sistema/area/modulo
9. ✅ **RLS obrigatório** → Segurança multi-tenant
10. ✅ **Testes em _lab/** → Experimente antes de integrar

---

## 🗺️ MAPA DE NAVEGAÇÃO

```
┌─────────────────────────────────────────────────────┐
│  PRECISO ENTENDER...                                │
├─────────────────────────────────────────────────────┤
│  □ Estrutura geral            → AI_CONTEXT.md       │
│  □ Workflow de trabalho       → WORKFLOW_E_ESTRUTURA│
│  □ Como criar algo            → WORKFLOW (seção)    │
│  □ Convenções e padrões       → WORKFLOW (seção)    │
│  □ Core do sistema            → src/core/README.md  │
│  □ Design system              → ui/design-tokens/   │
│  □ Banco de dados             → core/docs/guides/   │
│  □ Módulos específicos        → modules/[x]/README  │
│  □ Tudo (índice)              → INDEX.md            │
└─────────────────────────────────────────────────────┘
```

---

## 💾 MEMÓRIA PERSISTENTE

As seguintes informações foram salvas na minha **memória persistente**:

### 1. Estrutura do Projeto
- ✅ 3 camadas: Core/Modules/Integrations
- ✅ Core é portável
- ✅ Multi-tenancy obrigatório
- ✅ Design system customizável

### 2. Workflow de Desenvolvimento
- ✅ Consultar WORKFLOW_E_ESTRUTURA.md primeiro
- ✅ Identificar camada
- ✅ Seguir padrões
- ✅ Documentar

### 3. Convenções e Anti-Patterns
- ✅ Nomenclatura (PascalCase, camelCase, kebab-case)
- ✅ Prefixos de tabelas (core_, core_hub_, [modulo]_)
- ✅ NUNCA hardcode cores
- ✅ NUNCA Core depende de Modules

---

## 🧪 LABORATÓRIO (_lab/)

Sistema de estudos **local** (não vai pro Git):

```
_lab/
├── sistemas-referencia/   ← Cole sistemas para estudar aqui
├── experimentos/          ← Teste padrões/libs aqui
├── prototipos/            ← Protótipos de features
└── aprendizados/          ← Documente descobertas
```

**Workflow de Estudo**:
```
Sistema Externo → _lab/sistemas-referencia/
  ↓ analisar
Conceitos → _lab/experimentos/
  ↓ prototipar
MVP → _lab/prototipos/
  ↓ integrar
Produção → src/modules/ ou src/core/
  ↓ documentar
Aprendizado → _lab/aprendizados/notas.md
```

---

## 🎨 DESIGN SYSTEM

### Temas Multi-Tenant

```typescript
// Sistema de temas por empresa
useTheme()              // Hook principal
useAvailableThemes()    // Listar temas
useSemanticColor()      // Cores semânticas

// Hierarquia:
Global → Empresa → Módulo → Usuário
```

### Cores Semânticas

```typescript
// ✅ SEMPRE usar
const { assignedColor, freeColor } = useSemanticColor();

// ❌ NUNCA fazer
const color = '#10b981';  // Hardcoded
```

---

## 🗄️ BANCO DE DADOS

### Tabelas Principais

```sql
-- Core
core_profiles
core_settings

-- Hub (Multi-Tenancy)
core_hub_companies
core_hub_scope_sets

-- Design System
core_hub_design_themes
core_hub_design_tokens

-- Módulos
crm_leads
crm_negocios
whatsapp_instances
```

### Template de Nova Tabela

```sql
CREATE TABLE [modulo]_[nome] (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Multi-tenancy (OBRIGATÓRIO)
  hub_company_id UUID REFERENCES core_hub_companies(id),
  
  -- Campos específicos
  -- ...
  
  -- Timestamps (SEMPRE)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS (OBRIGATÓRIO)
ALTER TABLE [modulo]_[nome] ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Usuários veem apenas dados da sua empresa"
  ON [modulo]_[nome] FOR SELECT
  USING (
    hub_company_id IN (
      SELECT company_id FROM core_profiles 
      WHERE user_id = auth.uid()
    )
  );
```

---

## 📞 PERGUNTAS FREQUENTES

### "Onde coloco este código?"

```
É reutilizável em qualquer projeto? → src/core/
É lógica de negócio específica?    → src/modules/
É integração com API externa?      → src/integrations/
```

### "Como criar um novo módulo?"

1. Criar estrutura em `src/modules/[sistema]/[area]/[modulo]/`
2. Criar `config/module.config.ts` e `menu.config.ts`
3. Criar `pages/Index.tsx`
4. Registrar em `src/moduleRegistry.ts`
5. Criar `README.md`

Ver: [WORKFLOW_E_ESTRUTURA.md](./WORKFLOW_E_ESTRUTURA.md) → Seção "Adicionar Nova Funcionalidade"

### "Como uso o design system?"

```typescript
import { useTheme, useSemanticColor } from '@/core/ui/design-tokens/hooks';

function MyComponent() {
  const { theme } = useTheme();
  const { assignedClasses } = useSemanticColor();
  
  return <div className={assignedClasses.border}>...</div>;
}
```

Ver: [CUSTOMIZABLE_THEMES.md](../src/core/ui/design-tokens/CUSTOMIZABLE_THEMES.md)

### "Como estudo outro sistema?"

1. Copiar para `_lab/sistemas-referencia/[nome-sistema]`
2. Pedir: "Analise _lab/sistemas-referencia/[nome-sistema]"
3. Experimentar em `_lab/experimentos/`
4. Prototipar em `_lab/prototipos/`
5. Integrar em `src/`

Ver: [_lab/QUICK_START.md](../_lab/QUICK_START.md)

---

## 🚀 COMANDOS RÁPIDOS

```bash
# Desenvolvimento
npm run dev

# Limpar cache
./limpar-cache-vite.bat

# Acessar instalador de banco
http://localhost:8080/configuracoes/instalacao

# Acessar debug
http://localhost:8080/configuracoes/debug

# Acessar design system
http://localhost:8080/configuracoes/design-system
```

---

## ✅ CHECKLIST ANTES DE CRIAR CÓDIGO

Antes de começar, verifique:

- [ ] Li [AI_CONTEXT.md](./AI_CONTEXT.md)?
- [ ] Consultei [WORKFLOW_E_ESTRUTURA.md](./WORKFLOW_E_ESTRUTURA.md)?
- [ ] Identifiquei camada correta (Core/Module/Integration)?
- [ ] Verifiquei padrões existentes?
- [ ] Vou seguir convenções de nomenclatura?
- [ ] Vou usar design tokens (não hardcode)?
- [ ] Vou incluir multi-tenancy (se aplicável)?
- [ ] Vou documentar o código?

---

## 🔗 LINKS ESSENCIAIS

| Documento | Quando Usar |
|-----------|-------------|
| **[AI_CONTEXT.md](./AI_CONTEXT.md)** | ⭐ Primeira vez no projeto |
| **[WORKFLOW_E_ESTRUTURA.md](./WORKFLOW_E_ESTRUTURA.md)** | ⭐⭐⭐ SEMPRE consultar |
| **[INDEX.md](./INDEX.md)** | Buscar documento específico |
| **[src/core/README.md](../src/core/README.md)** | Entender o Core |
| **[_lab/QUICK_START.md](../_lab/QUICK_START.md)** | Estudar sistemas externos |

---

**Versão**: 1.0  
**Criado**: 04/12/2025  
**Mantenha este guia atualizado ao fazer mudanças estruturais!**

