# 🏗️ Workflow e Estrutura do Projeto Baron Hub

**Última Atualização**: 04/12/2025  
**Versão**: 2.0  
**Status**: 📘 Documentação Viva (atualizada continuamente)

---

## 📋 Propósito Deste Documento

Este documento serve como **memória do projeto**, capturando:
- ✅ Estrutura completa de pastas
- ✅ Forma de trabalho (metodologia)
- ✅ Convenções e padrões
- ✅ Decisões arquiteturais
- ✅ Contexto para AI/Desenvolvedores

**Use este documento como referência única para entender "como fazemos as coisas aqui".**

---

## 🏛️ ARQUITETURA GERAL

### Hierarquia de 3 Camadas

```
baron-uni-nexus/
├── src/
│   ├── core/                    ← Camada 1: CORE (Portável)
│   │   ├── systems/             ← Sistemas base (auth, routing, modules)
│   │   ├── ui/                  ← Componentes UI reutilizáveis
│   │   ├── modules/             ← Módulos core (users, companies, etc)
│   │   └── lib/                 ← Bibliotecas internas (Supabase)
│   │
│   ├── modules/                 ← Camada 2: MÓDULOS (Negócio)
│   │   ├── crm/                 ← Sistema CRM
│   │   ├── erp/                 ← Sistema ERP
│   │   ├── marketing/           ← Sistema Marketing
│   │   ├── gestao/              ← Sistema Gestão
│   │   ├── sistema/             ← Sistema de infraestrutura
│   │   └── parcerias/           ← Sistema Parcerias
│   │
│   └── integrations/            ← Camada 3: INTEGRAÇÕES (Externas)
│       ├── supabase/            ← Cliente Supabase (wrapper)
│       ├── evolution/           ← API Evolution (WhatsApp)
│       └── n8n/                 ← Automação N8N
│
├── docs/                        ← Documentação do PROJETO
├── _lab/                        ← Laboratório de estudos (local only)
└── supabase/                    ← Migrations e Edge Functions
```

### Princípios Arquiteturais

1. **Portabilidade do Core**: `src/core/` deve ser 100% portável
2. **Modularidade**: Cada módulo é independente
3. **Multi-Tenancy**: Sistema suporta múltiplas empresas desde o início
4. **Hierarquia de Dependências**: Core ← Modules ← Integrations

---

## 📂 ESTRUTURA DETALHADA

### `src/core/` - Core Portável

```
core/
├── systems/                     Sistema base da aplicação
│   ├── auth/                    Autenticação (Supabase Auth)
│   ├── routing/                 Roteamento dinâmico
│   ├── module-loader/           Sistema de carregamento de módulos
│   ├── database/                Instalador de banco de dados
│   └── bootstrap/               Inicialização do app
│
├── ui/                          Componentes UI
│   ├── library/                 59 componentes shadcn/ui
│   ├── design-tokens/           Sistema de design customizável
│   │   ├── services/            ThemeService (multi-tenant)
│   │   ├── hooks/               useTheme, useSemanticColor
│   │   └── types.ts             Tipos do design system
│   └── DynamicSidebar/          Sidebar dinâmica por módulos
│
├── modules/                     Módulos core (infraestrutura)
│   ├── users/                   Gerenciamento de usuários
│   ├── company-management/      Gerenciamento de empresas
│   ├── settings-system/         Sistema de configurações
│   ├── installation/            Instalador de banco
│   └── debug-control/           Ferramentas de debug
│
├── lib/                         Bibliotecas internas
│   └── supabase.ts              Cliente Supabase interno
│
├── hooks/                       Hooks globais
│   ├── useCompanyScope.ts       Multi-tenancy (empresa atual)
│   ├── useAuth.ts               Autenticação
│   └── usePermissions.ts        Permissões
│
├── types/                       Tipos TypeScript globais
├── constants/                   Constantes globais
└── docs/                        Documentação do CORE (portável)
```

### `src/modules/` - Módulos de Negócio

Estrutura padrão de cada módulo:

```
modules/[sistema]/[area]/[modulo]/
├── config/
│   ├── index.ts                 Export central
│   ├── module.config.ts         Configuração do módulo
│   ├── menu.config.ts           Itens de menu
│   └── settings.config.tsx      Páginas de configuração
│
├── pages/                       Páginas do módulo
│   ├── Index.tsx               Página principal
│   └── [Feature].tsx           Páginas de features
│
├── components/                  Componentes do módulo
│   ├── layout/                 Layouts específicos
│   ├── business/               Lógica de negócio
│   └── ui/                     UI específica
│
├── hooks/                      Hooks do módulo
│   └── use[Feature].ts
│
├── services/                   Serviços (API calls)
│   └── [service].ts
│
├── types/                      Tipos do módulo
│   └── index.ts
│
├── utils/                      Utilitários
│   └── formatters.ts
│
└── README.md                   Documentação do módulo
```

### Hierarquia: Sistema → Área → Módulo

```
sistema (CRM, ERP, Marketing, etc)
  └── area (comercial, financeiro, etc)
      └── módulo (atendimento, vendas, etc)
```

**Exemplo**:
```
crm/                            ← Sistema
└── comercial/                  ← Área
    ├── crm/                    ← Módulo (Gestão CRM)
    ├── atendimento/            ← Módulo (Atendimento)
    └── pos-venda/              ← Módulo (Pós-venda)
```

---

## 🔄 WORKFLOW DE DESENVOLVIMENTO

### 1️⃣ Adicionar Nova Funcionalidade

```bash
# 1. Identificar onde colocar
# - Core: Funcionalidade reutilizável em qualquer projeto?
# - Module: Funcionalidade específica de negócio?
# - Integration: Comunicação com API externa?

# 2. Criar estrutura
mkdir -p src/modules/[sistema]/[area]/[modulo]

# 3. Criar configuração
touch src/modules/[sistema]/[area]/[modulo]/config/module.config.ts
touch src/modules/[sistema]/[area]/[modulo]/config/menu.config.ts

# 4. Criar página
touch src/modules/[sistema]/[area]/[modulo]/pages/Index.tsx

# 5. Registrar módulo
# Adicionar em src/moduleRegistry.ts

# 6. Testar
npm run dev

# 7. Documentar
touch src/modules/[sistema]/[area]/[modulo]/README.md
```

### 2️⃣ Estudar Sistema Externo

```bash
# 1. Copiar sistema para _lab/
cp -r /caminho/sistema _lab/sistemas-referencia/

# 2. Pedir análise à AI
"Analise _lab/sistemas-referencia/[sistema] e liste padrões úteis"

# 3. Experimentar conceitos
mkdir _lab/experimentos/teste-[conceito]

# 4. Prototipar adaptação
mkdir _lab/prototipos/[feature]-adaptado

# 5. Integrar ao projeto
cp -r _lab/prototipos/[feature]-adaptado src/modules/[local]

# 6. Documentar aprendizado
echo "## Aprendizado: [conceito]" >> _lab/aprendizados/notas.md
```

### 3️⃣ Criar Componente UI

```bash
# 1. Decidir escopo
# - Global (todos módulos): src/core/ui/library/
# - Módulo específico: src/modules/[modulo]/components/

# 2. Criar componente
touch src/core/ui/library/[component].tsx

# 3. Usar design tokens
# Sempre usar CSS Variables e tema customizável

# 4. Exportar
# Adicionar em src/core/ui/library/index.ts

# 5. Documentar uso
# Adicionar exemplos em comentários JSDoc
```

### 4️⃣ Adicionar Tabela ao Banco

```bash
# 1. Criar migration
touch supabase/migrations/[timestamp]_create_[table].sql

# 2. Seguir padrão de nomenclatura
# - Tabelas core: core_[nome]
# - Tabelas hub: core_hub_[nome]
# - Tabelas módulo: [modulo]_[nome]

# 3. Incluir no instalador
# Adicionar em src/core/systems/database/installer/migrations.ts

# 4. Criar tipos TypeScript
# Adicionar em src/core/types/ ou src/modules/[modulo]/types/

# 5. Testar instalação
# Acessar /configuracoes/instalacao
```

---

## 📐 CONVENÇÕES E PADRÕES

### Nomenclatura de Arquivos

```
✅ CORRETO:
- PascalCase: componentes React (UserCard.tsx)
- camelCase: hooks (useAuth.ts)
- kebab-case: pastas (user-management/)
- SCREAMING_SNAKE_CASE: constantes (API_ENDPOINTS.ts)
- lowercase: configs (tsconfig.json)

❌ EVITAR:
- snake_case para arquivos TypeScript
- misturar convenções
```

### Nomenclatura de Tabelas

```sql
-- Core (infraestrutura)
core_profiles
core_settings

-- Hub (multi-tenancy)
core_hub_companies
core_hub_scope_sets
core_hub_design_themes

-- Módulos
crm_leads
crm_negocios
whatsapp_instances
whatsapp_contacts
```

### Imports

```typescript
// ✅ CORRETO: Usar alias @/
import { Button } from '@/core/ui/library/button';
import { useAuth } from '@/core/hooks/useAuth';
import { CRMService } from '@/modules/crm/services/CRMService';

// ❌ EVITAR: Imports relativos profundos
import { Button } from '../../../core/ui/library/button';
```

### Estrutura de Componentes

```typescript
/**
 * NomeDoComponente
 * 
 * Descrição breve do que o componente faz
 * 
 * @example
 * ```tsx
 * <NomeDoComponente prop={value} />
 * ```
 */

// 1. Imports (React, libs, core, local)
import React from 'react';
import { Button } from '@/core/ui/library/button';
import { useLocalHook } from './hooks/useLocalHook';

// 2. Types/Interfaces
interface Props {
  // ...
}

// 3. Componente
export function NomeDoComponente({ props }: Props) {
  // 3.1. Hooks
  const { data } = useLocalHook();
  
  // 3.2. State
  const [state, setState] = useState();
  
  // 3.3. Effects
  useEffect(() => {
    // ...
  }, []);
  
  // 3.4. Handlers
  const handleClick = () => {
    // ...
  };
  
  // 3.5. Render
  return (
    // JSX
  );
}

// 4. Export default (se necessário)
export default NomeDoComponente;
```

---

## 🎨 SISTEMA DE DESIGN

### Design Tokens (Multi-Tenant)

```typescript
// ✅ Sempre usar o sistema de temas
import { useTheme, useSemanticColor } from '@/core/ui/design-tokens/hooks';

function MyComponent() {
  const { theme } = useTheme();
  const { assignedColor, freeColor } = useSemanticColor();
  
  // Use CSS Variables
  return <div className="bg-[--color-primary]">
}

// ❌ EVITAR: Cores hardcoded
<div className="bg-blue-500">  // ❌ Não faz parte do tema
```

### CSS Modules vs Tailwind

```tsx
// ✅ Preferir Tailwind para styling geral
<div className="flex gap-4 p-6 rounded-lg">

// ✅ CSS Modules para componentes complexos
import styles from './Component.module.css';
<div className={styles.complexLayout}>

// ❌ EVITAR: CSS inline (exceto para valores dinâmicos)
<div style={{ color: 'blue' }}>  // ❌
```

---

## 🗄️ BANCO DE DADOS

### Multi-Tenancy

```sql
-- ✅ Sempre incluir campos multi-tenant em novas tabelas
CREATE TABLE [nome_tabela] (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Multi-tenancy
  hub_company_id UUID REFERENCES core_hub_companies(id),
  scope_set_id UUID REFERENCES core_hub_scope_sets(id),
  is_global BOOLEAN DEFAULT false,
  effective_scope VARCHAR(50) DEFAULT 'per_company',
  
  -- Campos específicos
  -- ...
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS Policy padrão
CREATE POLICY "Usuários veem apenas dados da sua empresa"
  ON [nome_tabela] FOR SELECT
  USING (
    hub_company_id IN (
      SELECT company_id FROM core_profiles 
      WHERE user_id = auth.uid()
    )
  );
```

### Migrations

```sql
-- Padrão de nome: [timestamp]_[acao]_[tabela].sql
-- Exemplo: 20250104000000_create_design_system_tables.sql

-- Sempre incluir:
-- 1. Comentários descritivos
-- 2. IF NOT EXISTS / IF EXISTS
-- 3. Índices apropriados
-- 4. RLS policies
-- 5. Triggers (se necessário)
-- 6. Comentários em tabelas/campos importantes
```

---

## 🔧 FERRAMENTAS E SCRIPTS

### Desenvolvimento

```bash
# Iniciar dev server
npm run dev

# Limpar cache do Vite
./limpar-cache-vite.bat

# Build para produção
npm run build

# Linter
npm run lint
```

### Banco de Dados

```bash
# Acessar instalador UI
http://localhost:8080/configuracoes/instalacao

# Rodar migration manual
psql -d sua_base < supabase/migrations/[arquivo].sql
```

### Debug

```bash
# Acessar debug panel
http://localhost:8080/configuracoes/debug

# Logs do Vite
# Terminal do npm run dev
```

---

## 📚 DOCUMENTAÇÃO

### Onde Documentar

| O Que | Onde |
|-------|------|
| Projeto completo | `docs/` |
| Core (portável) | `src/core/docs/` |
| Módulo específico | `src/modules/[modulo]/README.md` |
| Componente UI | JSDoc no código |
| API/Serviço | JSDoc + README |
| Decisão arquitetural | `docs/auditorias/` |
| Aprendizado pessoal | `_lab/aprendizados/` |

### Templates de Documentação

Ver: `docs/guides/` para templates prontos

---

## 🤖 CONTEXTO PARA AI

### Informações Importantes

1. **Estrutura**: 3 camadas (core/modules/integrations)
2. **Multi-tenancy**: Sempre considerar `hub_company_id`
3. **Portabilidade**: Core deve ser independente
4. **Design System**: Temas customizáveis por empresa
5. **Modularidade**: Cada módulo é autocontido

### Como Pedir Ajuda

```
✅ BOM: "Crie um componente de lista de usuários seguindo 
        nossos padrões em src/core/ui/library/"

✅ BOM: "Analise _lab/sistemas-referencia/[sistema] e 
        sugira o que podemos adaptar"

❌ RUIM: "Faça um componente" (sem contexto)
```

### Onde a AI Tem Acesso

```
✅ Pode acessar:
- src/
- docs/
- _lab/
- supabase/migrations/
- Todos arquivos do projeto

❌ Não pode acessar:
- .env (segurança)
- Terminais externos
- Navegador
```

---

## 🎯 DECISÕES ARQUITETURAIS

### Por que 3 camadas?

1. **Core**: Reutilizável em qualquer projeto → Portabilidade
2. **Modules**: Lógica de negócio → Organização
3. **Integrations**: APIs externas → Isolamento

### Por que Multi-Tenancy desde o início?

- Sistema será usado por múltiplas empresas
- Dados isolados por empresa
- Temas customizáveis por empresa
- Mais difícil adicionar depois

### Por que Design System customizável?

- Cada empresa quer suas cores
- White-label possível
- Consistência visual
- Temas escuro/claro

---

## 📝 CHECKLIST DE QUALIDADE

Antes de considerar uma feature "pronta":

```markdown
- [ ] Código segue convenções de nomenclatura
- [ ] Imports usam alias @/
- [ ] Componentes documentados (JSDoc)
- [ ] Design tokens usados (não cores hardcoded)
- [ ] Multi-tenancy considerado
- [ ] RLS policies aplicadas (banco)
- [ ] Módulo registrado em moduleRegistry
- [ ] README criado/atualizado
- [ ] Sem erros de linter
- [ ] Testado em dev
- [ ] Documentado em docs/ (se relevante)
```

---

## 🔄 MANUTENÇÃO DESTE DOCUMENTO

**Este documento deve ser atualizado sempre que:**
- ✅ Mudamos estrutura de pastas
- ✅ Adicionamos nova convenção
- ✅ Mudamos workflow
- ✅ Tomamos decisão arquitetural importante

**Responsável**: Desenvolvedor que faz a mudança

**Frequência**: Contínua (documentação viva)

---

**Versão**: 2.0  
**Criado**: 04/12/2025  
**Última Atualização**: 04/12/2025

