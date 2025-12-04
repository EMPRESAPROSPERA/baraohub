# 🌳 ESTRUTURA COMPLETA DO CORE

**Versão**: 1.0.0  
**Data**: 06/11/2025  
**Total de Arquivos**: 200+

---

## 📊 VISÃO GERAL

```
src/core/
├── 📁 14 pastas principais
├── 📄 200+ arquivos TypeScript
├── 📚 30+ arquivos de documentação
├── 🎨 59 componentes UI
└── 🔧 14 componentes de instalação
```

---

## 🗂️ ESTRUTURA DETALHADA

```
src/core/
│
├── 📄 index.ts                           ← Export principal do core
├── 📄 README.md                          ← Documentação principal (316 linhas)
│
├── 📚 DOCUMENTAÇÃO (Auditoria 06/11/2025)
│   ├── 📄 AUDITORIA.md                   ← Relatório completo (500+ linhas)
│   ├── 📄 SUMARIO_EXECUTIVO.md           ← Resumo executivo
│   ├── 📄 PLANO_CORRECAO.md              ← Plano de correções (250+ linhas)
│   ├── 📄 ENV_VARS.md                    ← Variáveis de ambiente
│   ├── 📄 QUICKSTART.md                  ← Setup rápido (200+ linhas)
│   └── 📄 DOCUMENTACAO_INDEX.md          ← Índice navegável
│
├── 📁 data/                              ✅ Auto-contido
│   └── hooks/
│       ├── index.ts
│       └── usePaginatedData.ts
│
├── 📁 database/                          ⚠️ Usa supabase client externo
│   ├── config/
│   │   └── coreModules.config.ts         ← Configuração submódulos core
│   └── installer/                        🌟 Sistema de Instalação
│       ├── CoreDatabaseInstaller.tsx
│       ├── ModuleInstallationPanel.tsx
│       ├── InstallationWizard.tsx
│       ├── InstallationPanel.tsx
│       ├── VerificationPanel.tsx
│       ├── DetailedVerificationPanel.tsx
│       ├── ProgressTracker.tsx
│       ├── LogConsole.tsx
│       ├── ManualInstallationGuide.tsx
│       ├── useInstallation.ts
│       ├── useModuleInstallation.ts
│       ├── verificationHelpers.ts
│       └── migrations.ts
│
├── 📁 debug-control/                     ✅ Auto-contido
│   ├── index.ts
│   └── pages/
│       └── DebugAndSettingsPage.tsx
│
├── 📁 documentation/                     ⚠️ WikiViewer usa @/components/ui
│   ├── index.ts
│   ├── components/
│   │   ├── WikiDocCard.tsx
│   │   ├── WikiSearch.tsx
│   │   ├── WikiSidebar.tsx
│   │   └── WikiViewer.tsx               ← PROBLEMA: import externo
│   ├── config/
│   │   └── menu.config.ts
│   ├── hooks/
│   │   ├── useWikiDocuments.ts
│   │   └── useWikiSearch.ts
│   ├── pages/
│   │   ├── WikiDocumentPage.tsx
│   │   └── WikiHomePage.tsx
│   ├── routes/
│   │   └── index.tsx
│   ├── services/
│   │   └── wikiService.ts
│   ├── settings/
│   │   └── components/
│   └── types/
│       └── index.ts
│
├── 📁 forms/                             ✅ Auto-contido
│   └── hooks/
│       ├── index.ts
│       └── useForm.ts
│
├── 📁 installation/                      ✅ Auto-contido
│   └── pages/
│       └── InstallationPage.tsx
│
├── 📁 modules/                           🎯 Módulos do Core
│   │
│   ├── 📁 company-management/            ⚠️ Usa supabase client
│   │   ├── components/ (8 arquivos)
│   │   ├── hooks/ (2 arquivos)
│   │   ├── pages/
│   │   └── utils/
│   │
│   ├── 📁 debug-control/                 ✅ Sistema de Debug
│   │   ├── 📄 README.md
│   │   ├── index.ts
│   │   ├── components/ (4 arquivos)
│   │   ├── config/
│   │   ├── docs/
│   │   ├── hooks/ (5 arquivos)
│   │   ├── pages/ (3 arquivos)
│   │   ├── scripts/ (9 arquivos)
│   │   ├── types/
│   │   └── utils/ (7 arquivos)
│   │
│   ├── 📁 documentation/                 ✅ Sistema de Wiki
│   │   ├── index.ts
│   │   ├── components/ (5 arquivos)
│   │   ├── config/ (4 arquivos)
│   │   ├── hooks/ (3 arquivos)
│   │   ├── pages/ (3 arquivos)
│   │   ├── routes/
│   │   ├── services/
│   │   ├── settings/
│   │   └── types/
│   │
│   ├── 📁 installation/                  ✅ Módulo de Instalação
│   │   ├── components/
│   │   ├── hooks/
│   │   └── pages/
│   │
│   ├── 📁 kanban/                        ✅ Sistema Kanban
│   │   ├── 📄 README.md
│   │   ├── index.ts
│   │   ├── adapters/
│   │   ├── components/ (5 arquivos)
│   │   ├── config/
│   │   ├── examples/ (3 arquivos)
│   │   ├── hooks/ (2 arquivos)
│   │   ├── integrations/
│   │   ├── plugins/ (3 arquivos)
│   │   ├── styles/
│   │   ├── themes/
│   │   ├── types/
│   │   └── utils/
│   │
│   ├── 📁 page-system/                   🌟 Sistema de Páginas
│   │   ├── 📄 README.md
│   │   ├── index.ts
│   │   ├── components/ (17 arquivos)
│   │   ├── constants/
│   │   ├── docs/ (6 arquivos MD)        ← Documentação completa
│   │   ├── examples/ (5 arquivos)
│   │   ├── hooks/ (4 arquivos)
│   │   └── types/
│   │
│   ├── 📁 settings-system/               ✅ Sistema de Settings
│   │   ├── 📄 README.md
│   │   ├── index.ts
│   │   ├── components/ (6 arquivos)
│   │   ├── hooks/ (3 arquivos)
│   │   ├── pages/ (2 arquivos)
│   │   ├── SettingsProvider.tsx
│   │   └── types.ts
│   │
│   └── 📁 users/                         ⚠️ Usa supabase client
│       ├── 📄 README.md
│       ├── index.ts
│       ├── adapters/ (2 arquivos)
│       ├── components/ (17 arquivos)
│       ├── hooks/ (9 arquivos)
│       ├── pages/ (5 arquivos)
│       ├── services/ (4 arquivos)
│       └── types/ (2 arquivos)
│
├── 📁 permissions/                       ⚠️ Usa supabase client
│   └── services/
│       └── rolePermissionService.ts
│
├── 📁 settings-system/                   ✅ Auto-contido
│   └── pages/
│       └── DynamicSettingsPage.tsx
│
├── 📁 systems/                           🏗️ Sistemas Fundamentais
│   │
│   ├── 📁 auth/                          ✅ Sistema de Autenticação
│   │   ├── 📄 README.md
│   │   ├── index.ts
│   │   ├── components/
│   │   ├── context/
│   │   │   ├── AuthContext.tsx
│   │   │   └── index.ts
│   │   ├── hooks/
│   │   │   ├── useAuth.ts
│   │   │   └── index.ts
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx
│   │   │   ├── AtivacaoParceiroPage.tsx
│   │   │   └── index.ts
│   │   └── types/
│   │
│   ├── 📁 bootstrap/                     ✅ Sistema de Bootstrap
│   │   ├── index.ts
│   │   ├── earlyInit.ts
│   │   ├── initializeApp.ts
│   │   └── registerModules.ts
│   │
│   ├── 📁 database/                      🗄️ Core Database
│   │   ├── 📄 README.md
│   │   ├── 📄 GUIDELINES.md             ← Diretrizes (387 linhas)
│   │   ├── config.ts
│   │   ├── core-schema.sql
│   │   ├── auth-setup.sql
│   │   ├── permissions-setup.sql
│   │   │
│   │   ├── config/
│   │   │   └── coreModules.config.ts    ← Submódulos (359 linhas)
│   │   │
│   │   ├── docs/                         📚 6 Documentos Técnicos
│   │   │   ├── INSTALLATION.md
│   │   │   ├── TABLES.md
│   │   │   ├── HIERARQUIA_TABELAS.md
│   │   │   ├── SCHEMA_DIAGRAM.md
│   │   │   ├── TABLE_NAMING_CONVENTION.md
│   │   │   └── EXEC_SQL_FUNCTION.md
│   │   │
│   │   ├── helpers/
│   │   │   └── tableNaming.ts
│   │   │
│   │   ├── installer/                    🛠️ Sistema de Instalação
│   │   │   ├── 📄 INSTALLATION_SYSTEM.md (570 linhas)
│   │   │   ├── 📄 ARQUITETURA_VERIFICACAO.md
│   │   │   ├── CoreDatabaseInstaller.tsx
│   │   │   ├── ModuleInstallationPanel.tsx
│   │   │   ├── InstallationWizard.tsx
│   │   │   ├── InstallationPanel.tsx
│   │   │   ├── VerificationPanel.tsx
│   │   │   ├── DetailedVerificationPanel.tsx
│   │   │   ├── ProgressTracker.tsx
│   │   │   ├── LogConsole.tsx
│   │   │   ├── ManualInstallationGuide.tsx
│   │   │   ├── migrations.ts
│   │   │   ├── useInstallation.ts
│   │   │   ├── useModuleInstallation.ts
│   │   │   ├── verificationHelpers.ts
│   │   │   └── types/
│   │   │
│   │   └── migrations/                   💾 10 Migrations SQL
│   │       ├── 001_core_schema.sql
│   │       ├── 002_auth_setup.sql
│   │       ├── 003_permissions_setup.sql
│   │       ├── 004_module_access_system.sql
│   │       ├── 005_storage_buckets.sql
│   │       ├── 006_seeds.sql
│   │       ├── 007_hub_multi_tenancy.sql
│   │       ├── 008_add_scopes_to_modules.sql
│   │       ├── 009_scope_check_functions.sql
│   │       └── 010_migrate_existing_to_global.sql
│   │
│   ├── 📁 database-config/               ⚠️ Usa @/components/ui
│   │   ├── 📄 README.md
│   │   ├── index.ts
│   │   ├── DatabaseProvider.tsx
│   │   ├── types.ts
│   │   ├── components/
│   │   │   ├── DatabaseConfigUI.tsx
│   │   │   └── index.ts
│   │   ├── hooks/
│   │   │   ├── useDatabaseConfig.ts
│   │   │   └── index.ts
│   │   └── pages/
│   │       ├── InstallationPage.tsx     ← PROBLEMA: import externo
│   │       └── index.ts
│   │
│   ├── 📁 module-loader/                 ⚙️ Carregador de Módulos
│   │   ├── 📄 README.md
│   │   ├── index.ts
│   │   ├── moduleLoader.ts
│   │   ├── moduleRegistry.ts            ← PROBLEMA: imports externos
│   │   ├── types.ts
│   │   ├── components/
│   │   │   ├── ModuleCard.tsx
│   │   │   └── index.ts
│   │   ├── hooks/                        🎣 5 Hooks Úteis
│   │   │   ├── useModuleMenu.ts
│   │   │   ├── useModules.ts
│   │   │   ├── useModuleSettings.ts
│   │   │   ├── useModulesList.ts
│   │   │   └── index.ts
│   │   ├── pages/
│   │   │   ├── ModulesOverview.tsx
│   │   │   └── index.ts
│   │   └── services/
│   │       └── moduleSyncService.ts
│   │
│   ├── 📁 permissions/                   🔐 Sistema de Permissões
│   │   ├── 📄 README.md
│   │   ├── index.ts
│   │   ├── PermissionProvider.tsx
│   │   ├── types.ts
│   │   ├── components/
│   │   │   ├── PermissionGuard.tsx
│   │   │   └── index.ts
│   │   └── services/
│   │       └── rolePermissionService.ts
│   │
│   └── 📁 routing/                       🛣️ Sistema de Rotas
│       ├── index.ts
│       ├── DynamicRoutes.tsx
│       ├── components/
│       │   └── ProtectedRoute.tsx
│       ├── hooks/
│       │   └── useRouteAccess.ts
│       └── pages/
│           ├── AccessDenied.tsx
│           └── NotFound.tsx
│
├── 📁 types/                             ✅ Tipos Compartilhados
│   └── shared.ts
│
├── 📁 ui/                                🎨 BIBLIOTECA UI COMPLETA
│   ├── 📄 index.ts
│   ├── 📄 utils.ts
│   │
│   ├── components/                       🧩 Componentes Base
│   │   ├── ErrorBoundary.tsx
│   │   ├── LoadingSpinner.tsx
│   │   ├── ThemeToggle.tsx
│   │   └── index.ts
│   │
│   ├── context/                          🌐 Contextos
│   │   └── ThemeProvider.tsx
│   │
│   ├── design-tokens/                    🎨 Design System
│   │   ├── 📄 README.md
│   │   ├── 📄 STYLE_GUIDE.md
│   │   ├── 📄 MIGRATION_GUIDE.md
│   │   ├── index.ts
│   │   ├── compact-styles.ts
│   │   ├── modern-gradients.ts
│   │   ├── spacing-system.ts
│   │   └── typography-system.ts
│   │
│   ├── DynamicSettings/                  ⚙️ Settings Dinâmicos
│   │   ├── index.ts
│   │   ├── DynamicSettingsPage.tsx
│   │   ├── ModuleSummary.tsx
│   │   ├── SettingsCategory.tsx
│   │   ├── SourceTooltip.tsx
│   │   ├── moduleHelpers.ts
│   │   └── types.ts
│   │
│   ├── DynamicSidebar/                   📱 Sidebar Dinâmico
│   │   ├── index.ts
│   │   └── DynamicSidebar.tsx
│   │
│   ├── hooks/                            🎣 Hooks de UI
│   │   ├── index.ts
│   │   ├── use-mobile.tsx
│   │   ├── useModal.ts
│   │   ├── useToast.ts
│   │   └── useViewportHeight.ts
│   │
│   ├── Layout/                           📐 Sistema de Layout
│   │   ├── 📄 README.md
│   │   ├── index.ts
│   │   ├── ModularLayout.tsx
│   │   └── components/
│   │       ├── CompanySelector.tsx
│   │       ├── LayoutHeader.tsx
│   │       ├── NotificationBadge.tsx
│   │       ├── NotificationsDialog.tsx
│   │       ├── SearchDialog.tsx
│   │       └── index.ts
│   │
│   ├── library/                          🏛️ 59 COMPONENTES UI
│   │   ├── accordion.tsx
│   │   ├── alert-dialog.tsx
│   │   ├── alert.tsx
│   │   ├── aspect-ratio.tsx
│   │   ├── avatar.tsx
│   │   ├── badge.tsx
│   │   ├── breadcrumb.tsx
│   │   ├── button.tsx
│   │   ├── calendar.tsx
│   │   ├── card.tsx
│   │   ├── carousel.tsx
│   │   ├── cep-input.tsx
│   │   ├── chart.tsx
│   │   ├── checkbox.tsx
│   │   ├── collapsible.tsx
│   │   ├── command.tsx
│   │   ├── context-menu.tsx
│   │   ├── date-picker.tsx
│   │   ├── dialog.tsx
│   │   ├── drawer.tsx
│   │   ├── dropdown-menu.tsx
│   │   ├── FlexiblePage.tsx
│   │   ├── form.tsx
│   │   ├── hover-card.tsx
│   │   ├── ImageWithContext.tsx
│   │   ├── input-otp.tsx
│   │   ├── input.tsx
│   │   ├── label.tsx
│   │   ├── manual-date-input.tsx
│   │   ├── masked-input.tsx
│   │   ├── menubar.tsx
│   │   ├── navigation-menu.tsx
│   │   ├── PageHeader.tsx
│   │   ├── pagination.tsx
│   │   ├── popover.tsx
│   │   ├── progress.tsx
│   │   ├── radio-group.tsx
│   │   ├── resizable.tsx
│   │   ├── SafeImage.tsx
│   │   ├── scroll-area.tsx
│   │   ├── select.tsx
│   │   ├── separator.tsx
│   │   ├── sheet.tsx
│   │   ├── sidebar.tsx
│   │   ├── skeleton-card.tsx
│   │   ├── skeleton.tsx
│   │   ├── slider.tsx
│   │   ├── sonner.tsx
│   │   ├── StandardPage.tsx
│   │   ├── switch.tsx
│   │   ├── table.tsx
│   │   ├── tabs.tsx
│   │   ├── textarea.tsx
│   │   ├── toast.tsx
│   │   ├── toaster.tsx
│   │   ├── toggle-group.tsx
│   │   ├── toggle.tsx
│   │   ├── tooltip.tsx
│   │   └── use-toast.ts
│   │
│   └── utils/                            🔧 Utilitários de UI
│       └── cepUtils.ts
│
├── 📁 users/                             ⚠️ Usa supabase + auth externo
│   ├── components/ (5 arquivos)
│   ├── hooks/ (4 arquivos)
│   │   └── useUserPermissions.ts        ← PROBLEMA: import auth externo
│   ├── pages/
│   ├── services/
│   └── types/
│
└── 📁 utils/                             ✅ Utilitários Gerais
    ├── devModeErrorSuppressor.ts
    ├── formatters.ts
    ├── formatUtils.ts
    ├── monitoring.ts                     ⚠️ Usa supabase client
    └── hooks/ (3 arquivos)

```

---

## 📊 ESTATÍSTICAS POR CATEGORIA

### Sistemas Fundamentais (systems/)
```
✅ auth/           - 15+ arquivos (Sistema completo)
✅ bootstrap/      - 4 arquivos (Inicialização)
⚠️ database/       - 30+ arquivos (20+ com problema supabase)
⚠️ database-config/ - 8 arquivos (2 com problema UI)
❌ module-loader/  - 15+ arquivos (1 arquivo problemático)
✅ permissions/    - 8 arquivos
✅ routing/        - 8 arquivos
```

### Módulos do Core (modules/)
```
⚠️ company-management/ - 12 arquivos (usa supabase)
✅ debug-control/      - 30+ arquivos
✅ documentation/      - 20+ arquivos
✅ installation/       - 5+ arquivos
✅ kanban/             - 20+ arquivos
✅ page-system/        - 30+ arquivos (6 docs)
✅ settings-system/    - 12+ arquivos
⚠️ users/              - 40+ arquivos (usa supabase)
```

### UI Components (ui/)
```
✅ library/          - 59 componentes (100% auto-contido)
✅ design-tokens/    - 8 arquivos (3 docs)
✅ Layout/           - 7 arquivos
✅ DynamicSettings/  - 7 arquivos
✅ DynamicSidebar/   - 2 arquivos
✅ components/       - 4 arquivos
✅ context/          - 1 arquivo
✅ hooks/            - 5 arquivos
✅ utils/            - 2 arquivos
```

---

## 🎯 ARQUIVOS CRÍTICOS

### Exports Principais
```
📄 src/core/index.ts                     ← Export raiz do core (85 linhas)
```

### Documentação Chave
```
📄 AUDITORIA.md                          ← Relatório completo (500+ linhas)
📄 PLANO_CORRECAO.md                     ← Plano de correções (250+ linhas)
📄 QUICKSTART.md                         ← Setup rápido (200+ linhas)
📄 systems/database/installer/INSTALLATION_SYSTEM.md  (570 linhas)
📄 systems/database/GUIDELINES.md        (387 linhas)
```

### Instaladores
```
📄 database/installer/ModuleInstallationPanel.tsx  ← Painel principal
📄 database/installer/useModuleInstallation.ts     ← Hook modular
📄 database/installer/useInstallation.ts           ← Hook core
📄 database/installer/verificationHelpers.ts       ← Helpers de verificação
```

### Configurações
```
📄 systems/database/config/coreModules.config.ts   ← Submódulos (359 linhas)
📄 database/config/coreModules.config.ts           ← Configuração core
```

---

## 🚨 ARQUIVOS COM PROBLEMAS

### Dependências Externas Críticas

#### Supabase Client (20+ arquivos)
```
users/hooks/useUserRole.ts
users/hooks/useUserPermissions.ts
users/hooks/useRoleManagement.ts
users/services/accessLevelService.ts
systems/permissions/services/rolePermissionService.ts
systems/database/installer/verificationHelpers.ts
systems/database/installer/useModuleInstallation.ts
systems/database/installer/useInstallation.ts
... e mais 12 arquivos
```

#### Module Registry (1 arquivo)
```
❌ systems/module-loader/moduleRegistry.ts    ← Imports específicos do projeto
```

#### UI Imports Externos (2 arquivos)
```
⚠️ documentation/components/WikiViewer.tsx
⚠️ systems/database-config/pages/InstallationPage.tsx
```

#### Auth Import Externo (1 arquivo)
```
⚠️ users/hooks/useUserPermissions.ts          ← Import de módulo externo
```

---

## 📈 RESUMO VISUAL

### Por Status de Portabilidade

```
🟢 100% Auto-contido (85 arquivos):
├── ui/library/          (59 arquivos)
├── ui/design-tokens/    (8 arquivos)
├── forms/               (2 arquivos)
├── types/               (1 arquivo)
└── ... outros

🟡 Parcialmente auto-contido (90 arquivos):
├── modules/             (80+ arquivos)
├── systems/auth/        (15+ arquivos)
└── ... outros

🔴 Dependências externas (25 arquivos):
├── Supabase client      (20+ arquivos)
├── Module registry      (1 arquivo)
├── UI imports           (2 arquivos)
└── Auth import          (1 arquivo)
```

### Por Categoria Funcional

```
🏗️  Infraestrutura:       40 arquivos
🎨  UI Components:        80 arquivos
📦  Módulos:              80 arquivos
📚  Documentação:         30 arquivos
🔧  Utilitários:          20 arquivos
```

---

## 🔍 NAVEGAÇÃO RÁPIDA

### Para encontrar algo específico:

#### Autenticação
```
systems/auth/                             ← Sistema completo
systems/auth/context/AuthContext.tsx     ← Contexto
systems/auth/hooks/useAuth.ts            ← Hook principal
systems/auth/pages/LoginPage.tsx         ← Página de login
```

#### Banco de Dados
```
systems/database/                         ← Raiz do sistema
systems/database/docs/                    ← 6 documentos
systems/database/installer/               ← 14 componentes
systems/database/migrations/              ← 10 migrations
```

#### Componentes UI
```
ui/library/                               ← 59 componentes
ui/design-tokens/                         ← Design system
ui/Layout/ModularLayout.tsx              ← Layout principal
```

#### Módulos
```
modules/page-system/                      ← Sistema de páginas
modules/debug-control/                    ← Debug
modules/kanban/                           ← Kanban
modules/settings-system/                  ← Settings
```

---

## 📊 MÉTRICAS FINAIS

```
Total de Arquivos:      200+
Linhas de Código:       25,000+ (estimado)
Linhas de Docs:         5,000+
Componentes UI:         59
Hooks:                  30+
Services:               15+
Migrations SQL:         10
Documentos MD:          30+
```

### Cobertura
```
✅ Documentação:        95%
✅ UI Components:       100%
⚠️ Portabilidade:       87%
⚠️ Testes:              0% (a implementar)
```

---

**Última Atualização**: 06/11/2025  
**Mantenedor**: Baron Hub Team  
**Versão**: 1.0.0

