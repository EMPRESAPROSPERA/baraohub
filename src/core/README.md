# 🎁 CORE - Sistema Modular Portável

Este é um sistema completo e 100% portável que pode ser copiado para qualquer projeto React + TypeScript.

## ✨ O Que Está Incluído

### 📦 Module System (`module-loader/`)

- Sistema de registro e descoberta de módulos
- Hooks: `useModuleMenu()`, `useModuleSettings()`
- Auto-discovery de módulos
- Type-safe e totalmente tipado

### 🚀 Bootstrap (`bootstrap/`)

- Inicialização automática da aplicação
- Auto-discovery de módulos via `import.meta.glob`
- Função `initializeApp()` para usar no App.tsx

### 🎨 UI Components (`ui/`)

- **DynamicSidebar**: Sidebar 100% dinâmico
- **DynamicSettingsPage**: Página de settings dinâmica
- **ModularLayout**: Layout completo pronto para usar

### 🔐 Permissions (`permissions/`)

- Sistema de permissões genérico
- Provider e hooks
- Suporte a permissões customizadas

### 📄 Page System (`page-system/`)

- Sistema de páginas padronizado
- Components: StandardPage, Headers, Tabs, etc
- Estados: Loading, Error, Empty

### 🐛 Debug Control (`debug-control/`)

- Sistema de logging categorizado
- Controle visual de debug
- Hooks e utils

## 🚀 Como Copiar para Novo Projeto

### Passo 1: Copiar Core

```bash
# Copiar toda a pasta core
cp -r meu-projeto-atual/src/core novo-projeto/src/core

# Copiar templates também
cp -r meu-projeto-atual/templates novo-projeto/templates
```

### Passo 2: Instalar Dependências

O core precisa apenas de:

- React 18+
- TypeScript 5+
- React Router DOM
- Lucide React (ícones)
- TanStack React Query (opcional, para data fetching)

```bash
npm install react-router-dom lucide-react
npm install -D typescript
```

### Passo 3: Configurar App.tsx

```tsx
import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { initializeApp } from '@/core/bootstrap';
import { ModularLayout } from '@/core/ui';

function App() {
  // Inicializar sistema de módulos
  useEffect(() => {
    initializeApp({
      debug: true, // Em dev
      autoDiscovery: true // Descobrir módulos automaticamente
    });
  }, []);

  return (
    <BrowserRouter>
      <ModularLayout>
        {/* Seu conteúdo aqui */}
        <Routes>
          {/* Suas rotas */}
        </Routes>
      </ModularLayout>
    </BrowserRouter>
  );
}
```

### Passo 4: Criar Módulos

```bash
# Copiar template
cp -r templates/module-template src/modules/meu-modulo

# Editar configs
# - config/module.config.ts
# - config/menu.config.ts
# - config/settings.config.tsx
```

### Passo 5: Pronto! ✅

O sistema descobrirá automaticamente seus módulos e renderizará:

- Menu lateral com todos os items
- Página de settings com todas as configurações
- Layout completo e responsivo

## 📁 Estrutura do Projeto Novo

```
novo-projeto/
├── src/
│   ├── core/                    # ✅ Copiado
│   │   ├── module-loader/
│   │   ├── bootstrap/
│   │   ├── ui/
│   │   ├── permissions/
│   │   ├── page-system/
│   │   └── debug-control/
│   │
│   ├── modules/                 # Seus módulos
│   │   ├── dashboard/
│   │   ├── users/
│   │   └── settings/
│   │
│   ├── components/              # Components globais
│   └── App.tsx
│
├── templates/                   # ✅ Copiado
│   └── module-template/
│
└── package.json
```

## 🎯 Componentes Principais

### DynamicSidebar

```tsx
import { DynamicSidebar } from '@/core/ui';

// Uso básico
<DynamicSidebar />

// Com customização
<DynamicSidebar 
  groupLabel="Meu Menu"
  autoInit={true}
/>
```

### DynamicSettingsPage

```tsx
import { DynamicSettingsPage } from '@/core/ui';

// Uso básico
<DynamicSettingsPage />

// Com customização
<DynamicSettingsPage 
  title="Minhas Configurações"
  description="Personalize"
/>
```

### ModularLayout

```tsx
import { ModularLayout } from '@/core/ui';

<ModularLayout>
  <YourContent />
</ModularLayout>
```

## 🔧 Customização

### Permissões Customizadas

```tsx
// Definir tipo customizado
interface MyPermissions extends BasePermissions {
  customField: string;
}

// Usar no Provider
<PermissionProvider<MyPermissions> loadPermissions={load}>
  <App />
</PermissionProvider>
```

### Sidebar Customizado

```tsx
<ModularLayout 
  sidebarComponent={<MySidebar />}
  useDynamicSidebar={false}
>
  <Content />
</ModularLayout>
```

## 📚 Documentação Completa

- **[PORTABLE_SYSTEM.md](../../docs/PORTABLE_SYSTEM.md)** - Guia completo de portabilidade
- **[AUTO_DISCOVERY.md](../../docs/AUTO_DISCOVERY.md)** - Como funciona auto-discovery
- **[MODULE_TEMPLATE.md](../../templates/module-template/README.md)** - Criar módulos

## ✅ Checklist de Portabilidade

- [ ] Copiar `src/core/` para novo projeto
- [ ] Copiar `templates/` para novo projeto
- [ ] Instalar dependências necessárias
- [ ] Configurar `tsconfig.json` com path aliases (@/core, @/modules)
- [ ] Adicionar `initializeApp()` no App.tsx
- [ ] Usar `ModularLayout` ou criar custom
- [ ] Criar primeiro módulo usando template
- [ ] Testar auto-discovery funcionando

## 🎉 Benefícios

### Para Você

- ✅ **15 minutos** para setup completo
- ✅ **Zero configuração** manual
- ✅ **Consistência** entre projetos
- ✅ **Escalável** facilmente

### Para a Equipe

- ✅ **Padrão único** em todos os projetos
- ✅ **Fácil onboarding** de novos devs
- ✅ **Manutenção simples**
- ✅ **Reutilização máxima**

## 🗄️ Database Standards

### Estrutura Obrigatória para Módulos que Usam BD

Todo módulo que usa banco de dados **DEVE** ter:

```
src/modules/{modulo}/
└── database/                ← OBRIGATÓRIO
    ├── README.md            ← Visão geral do BD
    ├── schema.sql           ← Script de criação
    ├── tables.md            ← Documentação de tabelas
    ├── relations.md         ← Diagramas ER (se tem FKs)
    ├── triggers.sql         ← Triggers (se usa)
    ├── rls-policies.sql     ← Row Level Security
    └── seed.sql             ← Dados iniciais (opcional)
```

### Princípios

1. **Core fornece tabelas fundamentais**:
   - `auth.users` - Autenticação
   - `profiles` - Perfis e permissões
   - `settings` - Configurações

2. **Módulos NÃO podem modificar tabelas do core**:
   - ❌ Não adicionar campos em `profiles`
   - ✅ Criar tabelas próprias com FK para `profiles`

3. **Dependências explícitas**:
   - Declarar em `database/README.md` quais tabelas usa
   - Mapear relacionamentos em `relations.md`

4. **Scripts executáveis**:
   - SQL deve poder ser executado independentemente
   - Usar `IF NOT EXISTS` para idempotência

### Exemplo Real

Veja: `src/modules/comercial/crm/database/` - Exemplo completo de documentação de BD

### Diretrizes Completas

Leia: `src/core/database/GUIDELINES.md` - Diretrizes detalhadas

## 🚨 Importante

1. **Path Aliases**: Configure `@/core` no tsconfig.json
2. **React Router**: O sistema usa React Router DOM
3. **Auto-discovery**: Funciona com Vite (import.meta.glob)
4. **TypeScript**: Obrigatório para type-safety
5. **Database Documentation**: Obrigatório para módulos que usam BD

## 📞 Suporte

Para dúvidas:

1. Leia a documentação em `docs/`
2. Veja exemplos em `templates/`
3. Consulte código existente em `src/modules/atendimento`

---

**Versão**: 1.0.0  
**Última Atualização**: 2025-01-09  
**Licença**: MIT (ou sua licença)
