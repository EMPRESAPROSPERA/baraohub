# 🏢 Barão Hub - Sistema de Gestão Empresarial

> **Status:** ✅ Auditoria Completa - Fases 0-8 Executadas  
> **Versão:** 1.0.0  
> **Arquitetura:** Monorepo Multi-tenant Seguro

## 🎯 Visão Geral

Sistema integrado de gestão empresarial para o Grupo Barão, com módulos especializados para **Móveis** e **Madeiras**. Oferece controle completo de operações comerciais, financeiras, logísticas, RH e marketing com segurança multi-tenant robusta.

## 🏗️ Arquitetura Pós-Auditoria

### Estrutura Organizada (Monorepo)
```
barao-hub/
├── src/                          # ✅ Frontend React (Principal)
│   ├── components/              # Componentes organizados por feature
│   │   ├── layout/             # PageLayout, BaseForm
│   │   ├── configuracoes/      # Quebrado de 1303 → 5 componentes
│   │   ├── admin/              # Auditoria, gerenciamento
│   │   ├── forms/              # Formulários reutilizáveis
│   │   └── integrations/       # Zapier, n8n, Evolution
│   ├── pages/                  # Páginas otimizadas
│   ├── hooks/                  # Custom hooks organizados  
│   └── lib/                    # Utilities & services
│       ├── security/           # InputSanitizer (anti-XSS)
│       ├── integrations/       # IntegrationManager centralizado
│       └── observability/      # StructuredLogger
├── packages/                    # ✅ Monorepo Packages
│   ├── ui/                     # Design system (shadcn + HSL tokens)
│   ├── lib/                    # Business logic & services
│   └── db/                     # Database layer & migrations
└── supabase/                   # ✅ Backend seguro
    ├── functions/              # Edge functions
    └── migrations/             # RLS policies + auditoria
```

### 🏆 Arquitetura "Gold Standard" (2026)

O sistema utiliza um padrão avançado de abstração de dados:

1.  **Tudo é uma View (Camada de Proteção)**
    *   O frontend **nunca** acessa tabelas físicas diretamente.
    *   Todas as operações CRUD apontam para **Views Atualizáveis** (ex: `vw_mod_crm_leads`).
    *   *Benefício*: Permite refatorar o banco sem quebrar o front, e isola permissões via `security_invoker`.

2.  **Segregação de Realtime**
    *   **CRUD**: Usa `TABLES.*` (Views) -> Segurança e Abstração.
    *   **Realtime**: Usa `REALTIME_TABLES.*` (Tabelas Físicas) -> Performance de WAL.

3.  **Modularidade Estrita**
    *   Schemas isolados: `mod_crm`, `mod_finance`, `mod_rh`.
    *   Constantes tipadas: `TABLES.CRM_CUSTOMERS`.

### 🏆 Arquitetura "Gold Standard" (2026)

O sistema utiliza um padrão avançado de abstração de dados:

1.  **Tudo é uma View (Camada de Proteção)**
    *   O frontend **nunca** acessa tabelas físicas diretamente para leitura/escrita.
    *   Todas as operações CRUD apontam para **Views Atualizáveis** (ex: `vw_mod_crm_leads`).
    *   *Benefício*: Permite refatorar o banco sem quebrar o front, e isola permissões via `security_invoker`.

2.  **Segregação de Realtime**
    *   **CRUD**: Usa `TABLES.*` (Views) -> Segurança e Abstração.
    *   **Realtime**: Usa `REALTIME_TABLES.*` (Tabelas Físicas) -> Performance de WAL.

3.  **Modularidade Estrita**
    *   Schemas isolados: `mod_crm`, `mod_finance`, `mod_rh`.
    *   Constantes tipadas: `TABLES.CRM_CUSTOMERS` (não mais `CLIENTES`).

## ⚡ Quick Start

### Pré-requisitos
- **Node.js** 18+ 
- **Bun** (package manager recomendado)
- **Supabase CLI** (para development local)
- **Git** para versionamento

## 📚 Documentação de Deploy

Para guias detalhados de instalação e infraestrutura, consulte a pasta `/docs`:

- [**Guia de Instalação Local (Windows)**](/docs/GUIA_DEPLOY_LOCAL_WINDOWS.md) - Passo a passo completo para configurar o ambiente do zero.

### Quick Start (Desenvolvimento Local)

```powershell
# 1. Clone e instale dependências
git clone <repository-url>
cd baron-uni-nexus
npm install

# 21. **[dev.ps1](file:///d:/github/barao/baron-uni-nexus/dev.ps1)**: Inicia o ambiente de desenvolvimento.
   - `./dev.ps1`: Abre o Frontend.
   - `./dev.ps1 -BackOnly`: Abre o Backend.
2. **Deploy Separado**: Os atalhos individuais foram restaurados na raiz para facilitar o uso:
   - **[deploy-frontend.ps1](file:///d:/github/barao/baron-uni-nexus/deploy-frontend.ps1)**
   - **[deploy-backend.ps1](file:///d:/github/barao/baron-uni-nexus/deploy-backend.ps1)**
3. **[deploy.ps1](file:///d:/github/barao/baron-uni-nexus/deploy.ps1)**: Atalho unificado para deploy completo (Front + Docker).
./deploy.ps1                       # Deploy Completo (opcional)
```

### Variáveis de Ambiente Obrigatórias

```bash
# .env
VITE_SUPABASE_URL="https://your-project.supabase.co"
VITE_SUPABASE_ANON_KEY="your-anon-key"

# Para Edge Functions (gerenciadas pelo Supabase)
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
OPENAI_API_KEY="your-openai-key"  # Para assistente financeiro
```

## 🏛️ Arquitetura de Segurança

### Multi-tenant Seguro
- **RLS (Row Level Security)** em TODAS as tabelas
- **Cross-company access protection** com audit logs
- **Role-based permissions** com 10 níveis hierárquicos
- **Input sanitization** anti-XSS em todos os formulários

### Níveis de Acesso
```typescript
// Hierarquia de Roles
'superadmin'           → Acesso total ao sistema
'admin_grupo'          → Gestão de ambas empresas  
'gerente_geral'        → Gestão completa da empresa
'gerente_*'            → Gestão do módulo específico
'colaborador'          → Acesso limitado por função
```

**Próximo passo:** Ver CHANGELOG.md para histórico completo das melhorias implementadas.