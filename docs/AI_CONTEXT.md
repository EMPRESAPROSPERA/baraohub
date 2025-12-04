# 🤖 Contexto para AI - Baron Hub

**Propósito**: Este documento fornece contexto estruturado para assistentes de IA que trabalham neste projeto.

**Última Atualização**: 04/12/2025

---

## 🎯 Sobre Este Projeto

**Nome**: Baron Hub  
**Tipo**: Sistema ERP/CRM Multi-Tenant Enterprise  
**Stack**: React + TypeScript + Vite + Supabase + Tailwind  
**Arquitetura**: Modular de 3 camadas (Core/Modules/Integrations)  
**Status**: Em desenvolvimento ativo  

---

## 📋 CONTEXTO ESSENCIAL

### 1. Estrutura do Projeto

```
baron-uni-nexus/
├── src/
│   ├── core/           ← Core portável (100% reutilizável)
│   ├── modules/        ← Módulos de negócio (CRM, ERP, etc)
│   └── integrations/   ← Integrações externas (APIs)
│
├── docs/               ← Documentação do PROJETO
│   ├── WORKFLOW_E_ESTRUTURA.md    ← ⭐ LER PRIMEIRO
│   └── AI_CONTEXT.md               ← Este arquivo
│
├── _lab/               ← Laboratório (local only, não vai pro Git)
│   ├── sistemas-referencia/
│   ├── experimentos/
│   └── prototipos/
│
└── supabase/           ← Migrations e Edge Functions
```

### 2. Princípios Arquiteturais

**SEMPRE lembre-se:**

1. **Portabilidade do Core**: `src/core/` NÃO pode ter dependências de `src/modules/`
2. **Multi-Tenancy First**: Tabelas sempre têm `hub_company_id`
3. **Design System Dinâmico**: Nunca hardcode cores, use design tokens
4. **Modularidade**: Cada módulo é independente
5. **Documentação Viva**: Atualizar docs ao mudar código

---

## 🗺️ MAPA MENTAL DO PROJETO

### Hierarquia de Código

```
Core (Base reutilizável)
  ↓ usa
Modules (Lógica de negócio)
  ↓ usa
Integrations (APIs externas)
```

### Hierarquia de Negócio

```
Sistema (ex: CRM)
  └── Área (ex: Comercial)
      └── Módulo (ex: Atendimento)
          ├── Pages
          ├── Components
          ├── Hooks
          └── Services
```

### Hierarquia de Dados (Multi-Tenancy)

```
Organizações (Org Groups)
  └── Empresas (Companies)
      └── Unidades (Business Units)
          └── Usuários (Users)
```

---

## 📚 DOCUMENTOS-CHAVE A CONSULTAR

Quando trabalhar neste projeto, consulte estes documentos NA ORDEM:

1. **[WORKFLOW_E_ESTRUTURA.md](./WORKFLOW_E_ESTRUTURA.md)** ⭐⭐⭐
   - Estrutura completa
   - Convenções
   - Padrões
   - **SEMPRE consulte primeiro!**

2. **[src/core/README.md](../src/core/README.md)**
   - Visão geral do Core
   - O que o Core oferece
   - Como usar o Core

3. **[INDEX.md](./INDEX.md)**
   - Índice de toda documentação
   - Navegação rápida

4. **[src/core/docs/](../src/core/docs/)**
   - Documentação técnica detalhada do Core
   - Guias de uso
   - Arquitetura

---

## 🎨 PADRÕES E CONVENÇÕES

### Nomenclatura

| Tipo | Convenção | Exemplo |
|------|-----------|---------|
| Componentes React | PascalCase | `UserCard.tsx` |
| Hooks | camelCase + use | `useAuth.ts` |
| Services | PascalCase + Service | `CRMService.ts` |
| Tipos | PascalCase | `interface User {}` |
| Pastas | kebab-case | `user-management/` |
| Constantes | SCREAMING_SNAKE_CASE | `API_ENDPOINTS` |
| Tabelas SQL | snake_case + prefixo | `core_hub_companies` |

### Prefixos de Tabelas

```sql
core_              ← Tabelas do core
core_hub_          ← Tabelas do hub multi-tenant
[modulo]_          ← Tabelas de módulos específicos
```

### Imports

```typescript
// ✅ SEMPRE usar alias @/
import { Button } from '@/core/ui/library/button';

// ❌ NUNCA usar imports relativos profundos
import { Button } from '../../../core/ui/library/button';
```

---

## 🎯 COMO TRABALHAR NESTE PROJETO

### Fluxo de Trabalho Típico

```
1. Receber pedido do usuário
   ↓
2. Consultar WORKFLOW_E_ESTRUTURA.md
   ↓
3. Identificar camada (Core/Module/Integration)
   ↓
4. Verificar padrões existentes
   ↓
5. Implementar seguindo convenções
   ↓
6. Atualizar documentação se necessário
```

### Perguntas a Fazer

Antes de criar qualquer código, pergunte-se:

- **Onde vai?** Core, Module ou Integration?
- **É portável?** Se sim, considere colocar no Core
- **Usa design tokens?** Não hardcode cores
- **É multi-tenant?** Adicione `hub_company_id`
- **Segue convenções?** Nomenclatura, estrutura, imports

---

## 🚨 ARMADILHAS COMUNS (EVITAR!)

### ❌ NÃO FAÇA:

1. **Hardcode de cores**
   ```tsx
   <div className="bg-blue-500">  // ❌
   ```
   
   **FAÇA**:
   ```tsx
   <div className="bg-[--color-primary]">  // ✅
   ```

2. **Core dependendo de Modules**
   ```typescript
   // Em src/core/qualquer.ts
   import { algo } from '@/modules/crm';  // ❌
   ```

3. **Tabelas sem multi-tenancy**
   ```sql
   CREATE TABLE minha_tabela (
     id UUID PRIMARY KEY
     -- ❌ Faltando hub_company_id
   );
   ```

4. **Imports relativos profundos**
   ```typescript
   import { X } from '../../../core/ui';  // ❌
   ```

5. **Módulo sem config**
   ```
   src/modules/novo-modulo/
   └── pages/
       └── Index.tsx
   ❌ Faltando config/module.config.ts
   ```

---

## 🔧 FERRAMENTAS DISPONÍVEIS

### No Código

```typescript
// Hooks principais
useAuth()           // Autenticação
useCompanyScope()   // Multi-tenancy (empresa atual)
usePermissions()    // Permissões do usuário
useTheme()          // Tema ativo
useSemanticColor()  // Cores semânticas

// Services principais
ThemeService        // Gerenciamento de temas
supabase           // Cliente Supabase (core/lib)
```

### No Sistema

```
/configuracoes/instalacao  → Instalador de banco
/configuracoes/debug       → Painel de debug
/configuracoes/empresas    → Gerenciamento de empresas
/configuracoes/usuarios    → Gerenciamento de usuários
```

---

## 📦 SISTEMAS PRINCIPAIS

### CRM (Customer Relationship Management)

```
src/modules/crm/
├── comercial/        ← Área comercial
│   ├── crm/          ← Gestão de CRM
│   ├── atendimento/  ← Atendimento (WhatsApp Live)
│   └── clientes/     ← Gestão de clientes
└── pos-venda/        ← Pós-venda
```

### ERP (Enterprise Resource Planning)

```
src/modules/erp/
└── financeiro/       ← Gestão financeira
```

### Marketing

```
src/modules/marketing/
└── campanhas/        ← Gestão de campanhas
```

### Sistema (Infraestrutura)

```
src/modules/sistema/
├── dashboard/        ← Dashboard principal
├── configuracoes/    ← Configurações
└── integracoes/      ← Integrações
```

---

## 🎨 DESIGN SYSTEM

### Temas Multi-Tenant

```typescript
// Sistema suporta temas por:
- Sistema (global)
- Empresa (por hub_company_id)
- Módulo (por module_id)
- Usuário (por user_id)

// Hierarquia de aplicação:
Global → Empresa → Módulo → Usuário
(mais específico sobrescreve)
```

### Cores Semânticas

```typescript
// Sempre use cores semânticas, não valores diretos
const { assignedColor, freeColor } = useSemanticColor();

// Cores disponíveis:
- assignment.assigned   // Verde
- assignment.free       // Vermelho
- assignment.pending    // Amarelo
- status.success
- status.warning
- status.danger
- status.info
```

---

## 🗄️ BANCO DE DADOS

### Estrutura Principal

```sql
-- Core
core_profiles              ← Perfis de usuários
core_settings              ← Configurações

-- Hub Multi-Tenancy
core_hub_org_groups        ← Grupos organizacionais
core_hub_companies         ← Empresas
core_hub_business_units    ← Unidades de negócio
core_hub_scope_sets        ← Conjuntos de escopo

-- Design System
core_hub_design_themes     ← Temas customizáveis
core_hub_design_tokens     ← Tokens de design
core_hub_design_presets    ← Presets (claro/escuro)

-- Módulos
crm_leads                  ← Leads CRM
crm_negocios               ← Negócios
whatsapp_instances         ← Instâncias WhatsApp
whatsapp_contacts          ← Contatos WhatsApp
```

### Padrão de RLS Policy

```sql
-- Template padrão para novas tabelas
CREATE POLICY "Usuários veem apenas dados da sua empresa"
  ON [tabela] FOR SELECT
  USING (
    hub_company_id IN (
      SELECT company_id FROM core_profiles 
      WHERE user_id = auth.uid()
    )
  );
```

---

## 🧪 LABORATÓRIO (_lab/)

### Estrutura

```
_lab/
├── sistemas-referencia/   ← Sistemas para estudar
├── experimentos/          ← Testar bibliotecas
├── prototipos/            ← Protótipos de features
├── aprendizados/          ← Documentar descobertas
└── temp/                  ← Arquivos temporários
```

### Workflow de Estudo

```
1. Copiar sistema → _lab/sistemas-referencia/
2. Analisar com AI
3. Experimentar → _lab/experimentos/
4. Prototipar → _lab/prototipos/
5. Integrar → src/modules/ ou src/core/
6. Documentar → _lab/aprendizados/notas.md
```

---

## 💡 DICAS PARA AI

### Ao Receber Pedido

1. ✅ **Ler contexto primeiro**: Consulte WORKFLOW_E_ESTRUTURA.md
2. ✅ **Verificar onde colocar**: Core, Module ou Integration?
3. ✅ **Seguir padrões**: Nomenclatura, estrutura, imports
4. ✅ **Considerar multi-tenancy**: Sempre que lidar com dados
5. ✅ **Usar design tokens**: Nunca hardcode cores

### Ao Criar Código

```typescript
// ✅ BOM: Completo, documentado, segue padrões
/**
 * UserCard - Componente para exibir dados do usuário
 * 
 * @example
 * ```tsx
 * <UserCard user={userData} />
 * ```
 */
import React from 'react';
import { Card } from '@/core/ui/library/card';
import { useTheme } from '@/core/ui/design-tokens/hooks';

interface UserCardProps {
  user: User;
}

export function UserCard({ user }: UserCardProps) {
  const { theme } = useTheme();
  
  return (
    <Card className="bg-[--color-card]">
      {/* ... */}
    </Card>
  );
}
```

### Ao Sugerir Mudanças

- ✅ Explicar **por que** (não só **o que**)
- ✅ Mostrar **antes/depois**
- ✅ Indicar **impacto** em outras partes
- ✅ Sugerir **testes** necessários
- ✅ Atualizar **documentação** se necessário

---

## 📖 GLOSSÁRIO

| Termo | Significado |
|-------|-------------|
| **Core** | Camada base portável e reutilizável |
| **Module** | Módulo de negócio (CRM, ERP, etc) |
| **Hub** | Sistema multi-tenancy (empresas) |
| **Scope** | Contexto de acesso (empresa, unidade) |
| **Design Token** | Variável de design (cor, espaçamento) |
| **RLS** | Row Level Security (Postgres) |
| **Multi-Tenancy** | Suporte a múltiplas empresas/clientes |
| **Portável** | Pode ser copiado para outro projeto |

---

## 🔄 ATUALIZAÇÃO DESTE DOCUMENTO

**Quando atualizar:**
- Mudanças na estrutura
- Novos padrões adotados
- Decisões arquiteturais importantes
- Novas ferramentas/sistemas

**Como atualizar:**
1. Editar este arquivo
2. Atualizar data no topo
3. Considerar atualizar WORKFLOW_E_ESTRUTURA.md também

---

## 📞 REFERÊNCIAS RÁPIDAS

| Preciso... | Consultar... |
|------------|-------------|
| Entender estrutura | [WORKFLOW_E_ESTRUTURA.md](./WORKFLOW_E_ESTRUTURA.md) |
| Usar o Core | [src/core/README.md](../src/core/README.md) |
| Criar módulo | [src/core/docs/guides/CRIAR_FUNCIONALIDADES.md](../src/core/docs/guides/CRIAR_FUNCIONALIDADES.md) |
| Trabalhar com banco | [src/core/docs/guides/DATABASE_SYSTEMS.md](../src/core/docs/guides/DATABASE_SYSTEMS.md) |
| Ver temas/design | [src/core/ui/design-tokens/CUSTOMIZABLE_THEMES.md](../src/core/ui/design-tokens/CUSTOMIZABLE_THEMES.md) |
| Índice completo | [INDEX.md](./INDEX.md) |

---

**Versão**: 1.0  
**Criado**: 04/12/2025  
**Para**: Assistentes de IA trabalhando no Baron Hub  
**Manter Atualizado**: Sim, documento vivo

