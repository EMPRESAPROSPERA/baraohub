# 📦 Módulo Template

**Versão**: 1.0.0  
**Tipo**: Template/Exemplo  
**Status**: Pronto para usar

---

## 🎯 O Que É Este Template?

Este é um **módulo template completo** que você pode copiar para criar novos módulos rapidamente.

Inclui:

- ✅ Estrutura completa de pastas
- ✅ Arquivos de configuração com comentários
- ✅ Componentes exemplo
- ✅ Hooks exemplo
- ✅ Services exemplo
- ✅ Documentação de uso do core
- ✅ Boas práticas documentadas

---

## 🚀 Como Usar Este Template

### Opção 1: Script Automático (Recomendado)

```bash
npm run create-module
# Segue as instruções interativas
```

### Opção 2: Cópia Manual

```bash
# 1. Copiar template
cp -r src/modules/__template__ src/modules/meu-modulo

# 2. Renomear exports
# Abra cada arquivo em config/ e renomeie:
# templateXxx → meuModuloXxx

# 3. Editar module.config.ts
# Mude id, name, description, version

# 4. Pronto!
npm run dev
# Seu módulo já aparece em /modules-overview
```

### Opção 3: Do Zero

Consulte `src/modules/README.md` para criar do zero seguindo o checklist.

---

## 📂 Estrutura Deste Template

```
__template__/
├── config/                          # Configurações do módulo
│   ├── module.config.ts             # Config principal (OBRIGATÓRIO)
│   ├── menu.config.ts                # Menu items (OBRIGATÓRIO)
│   ├── settings.config.tsx           # Settings pages (OBRIGATÓRIO)
│   └── index.ts                      # Exports
│
├── components/                       # Componentes React
│   ├── ExampleComponent.tsx          # Exemplo usando Page System
│   └── index.ts
│
├── hooks/                            # Custom hooks
│   ├── useExample.ts                 # Exemplo com React Query
│   └── index.ts
│
├── services/                         # Lógica de negócio
│   ├── exampleService.ts             # Exemplo de service
│   └── index.ts
│
├── types/                            # TypeScript types
│   └── index.ts                      # Types do módulo
│
├── settings/                         # Componentes de settings
│   └── components/
│       ├── TemplateSettings.tsx      # Exemplo de settings page
│       └── index.ts
│
├── docs/                             # Documentação
│   ├── USANDO_PAGE_SYSTEM.md         # Como usar Page System
│   ├── USANDO_DEBUG_CONTROL.md       # Como usar Debug Control
│   ├── USANDO_KANBAN.md              # Como usar Kanban
│   ├── INTEGRACAO_MODULAR.md         # Como funciona integração
│   └── BOAS_PRATICAS.md              # Boas práticas
│
└── README.md                         # Este arquivo
```

---

## 🔑 Arquivos Obrigatórios

### OBRIGATÓRIO

1. `config/module.config.ts` - Configuração principal
2. `config/menu.config.ts` - Menu items (pode ser vazio)
3. `config/settings.config.tsx` - Settings (pode ser vazio)
4. `config/index.ts` - Exports das configs
5. `README.md` - Documentação do módulo

### CONDICIONAL (se usa banco de dados)

6. `database/` - **OBRIGATÓRIO se o módulo usa BD**
   - `README.md` - Visão geral do BD
   - `schema.sql` - Script de criação
   - `tables.md` - Documentação de tabelas
   - `relations.md` - Diagramas ER
   - Ver: `docs/DATABASE_GUIDE.md`

### OPCIONAL (mas recomendado)

7. `components/` - Seus componentes
8. `hooks/` - Seus hooks
9. `services/` - Lógica de negócio
10. `types/` - TypeScript types
11. `settings/` - Settings components

---

## 📚 Documentação Incluída

### Guias de Uso do Core

1. **USANDO_PAGE_SYSTEM.md**
   - StandardPage, TabPageSystem, ContentWithMenu
   - Exemplos práticos
   - Props disponíveis
   - Boas práticas

2. **USANDO_DEBUG_CONTROL.md**
   - useLogControl, useDebugSync
   - Sistema de logs condicionais
   - Debug em produção
   - Troubleshooting

3. **USANDO_KANBAN.md**
   - KanbanBoard, useKanban
   - Drag and drop
   - Integração com Supabase
   - Customização

4. **INTEGRACAO_MODULAR.md**
   - Como auto-discovery funciona
   - O que fica dentro/fora do módulo
   - Ciclo de vida do módulo
   - Sistema de permissões

5. **BOAS_PRATICAS.md**
   - Organização de código
   - Nomenclatura
   - Performance
   - Segurança
   - Checklist de qualidade

---

## 🎓 Exemplos de Código

### 1. Componente Exemplo

`components/ExampleComponent.tsx` demonstra:

- Uso do StandardPage
- Layout com Cards
- Alerts informativos
- Boas práticas

### 2. Hook Exemplo

`hooks/useExample.ts` demonstra:

- React Query (useQuery, useMutation)
- TypeScript types
- Error handling
- Debug control integration

### 3. Service Exemplo

`services/exampleService.ts` demonstra:

- Classe estática
- CRUD completo
- Supabase integration
- Error handling

### 4. Settings Exemplo

`settings/components/TemplateSettings.tsx` demonstra:

- Tabs para organização
- Formulários
- Save/Test actions
- Feedback para usuário

---

## 🎯 Próximos Passos

### Depois de Copiar o Template

1. **Renomear Exports**
   - Abra cada arquivo em `config/`
   - Renomeie `template` para `seuModulo`

2. **Editar module.config.ts**
   - Mude `id`, `name`, `version`, `description`

3. **Customizar Funcionalidades**
   - Adicione seus componentes
   - Crie seus hooks
   - Implemente seus services

4. **Testar**

   ```bash
   npm run dev
   # Acesse /modules-overview
   # Acesse /dynamic-settings
   ```

5. **Documentar**
   - Atualize README.md
   - Documente APIs públicas
   - Adicione exemplos

---

## 💡 Dicas

### Mantenha o Módulo Auto-Contido

```
✅ FAÇA:
- Tudo na pasta do módulo
- Importar apenas de @/core/*
- Importar de @/integrations/* (Supabase, etc)
- Importar de @/hooks/* (hooks globais)

❌ NÃO FAÇA:
- Importar de @/modules/outro-modulo
- Modificar App.tsx
- Adicionar rotas manualmente
- Modificar código do core
```

### Use os Recursos do Core

```typescript
✅ Page System - Para layouts consistentes
✅ Debug Control - Para logs inteligentes
✅ Kanban - Se precisar de board
✅ Module Loader - Auto-discovery automático
```

---

## 🏆 Qualidade

Este template segue **todas as boas práticas**:

- ✅ TypeScript tipado
- ✅ React Query para dados
- ✅ Lazy loading implementado
- ✅ Error handling adequado
- ✅ Debug control integrado
- ✅ Documentação completa
- ✅ Exemplos práticos
- ✅ Estrutura organizada

---

## 📞 Mais Informações

- **Guia geral de módulos:** `src/modules/README.md`
- **Documentação do core:** `src/core/README.md`
- **Índice de documentação:** `docs/MODULOS_INDEX.md`
- **Módulo exemplo funcional:** `src/modules/exemplo-completo/`

---

**Criado:** 2025-01-09  
**Atualizado:** 2025-01-09  
**Versão:** 1.0.0  
**Desenvolvedor:** Core Team
