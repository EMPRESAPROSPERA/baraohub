# 📦 Sistema de Módulos - Guia Completo

**Versão**: 2.1.0  
**Atualizado**: 2025-01-09

---

## 🎯 Introdução

Este é um **sistema 100% modular e auto-contido**. Cada módulo:

- ✅ É completamente independente
- ✅ Não toca em código externo
- ✅ É descoberto automaticamente pelo core
- ✅ Pode ser adicionado/removido sem quebrar nada

---

## 🚀 Como Criar um Novo Módulo (3 Passos)

### Passo 1: Copiar Template

```bash
# Opção 1: Usar script (mais rápido)
npm run create-module

# Opção 2: Copiar manualmente
cp -r src/modules/__template__ src/modules/meu-modulo
```

### Passo 2: Editar Configurações

Edite `src/modules/meu-modulo/config/module.config.ts`:

```typescript
export const meuModuloConfig: ModuleConfig = {
  id: 'meu-modulo',              // ← Mude aqui
  name: 'Meu Módulo',             // ← E aqui
  version: '1.0.0',
  description: 'Descrição do meu módulo',
  
  menu: meuModuloMenuConfig,
  settings: meuModuloSettingsConfig,
  
  enabled: true,
  order: 10
};
```

### Passo 3: Pronto

✅ **NADA MAIS!** O core descobre automaticamente!

- ✅ Settings aparecem em `/dynamic-settings`
- ✅ Menus aparecem na sidebar
- ✅ Tudo funciona sem tocar em código externo

---

## 📂 Estrutura Obrigatória de um Módulo

```
src/modules/seu-modulo/
├── config/                      ← OBRIGATÓRIO
│   ├── module.config.ts         ← OBRIGATÓRIO (principal)
│   ├── menu.config.ts           ← OBRIGATÓRIO
│   ├── settings.config.tsx      ← OBRIGATÓRIO
│   └── index.ts                 ← OBRIGATÓRIO
│
├── components/                  ← Opcional (seus componentes)
│   ├── SeuComponente.tsx
│   └── index.ts
│
├── hooks/                       ← Opcional (seus hooks)
│   ├── useSeuHook.ts
│   └── index.ts
│
├── services/                    ← Opcional (seus services)
│   ├── seuService.ts
│   └── index.ts
│
├── settings/                    ← Se tiver configurações
│   └── components/
│       ├── SuasSettings.tsx
│       └── index.ts
│
├── types/                       ← Opcional (seus types)
│   └── index.ts
│
└── README.md                    ← OBRIGATÓRIO
```

---

## 🔑 Arquivos Obrigatórios Detalhados

### 1. module.config.ts (PRINCIPAL)

**O que é:** Arquivo que descreve seu módulo ao sistema.

**Template:**

```typescript
import { ModuleConfig } from '@/core/module-loader';
import { seuModuloMenuConfig } from './menu.config';
import { seuModuloSettingsConfig } from './settings.config';

export const seuModuloConfig: ModuleConfig = {
  // OBRIGATÓRIO: ID único
  id: 'seu-modulo',
  
  // OBRIGATÓRIO: Nome exibido
  name: 'Seu Módulo',
  
  // OBRIGATÓRIO: Versão
  version: '1.0.0',
  
  // OPCIONAL: Descrição
  description: 'Descrição do que seu módulo faz',
  
  // OBRIGATÓRIO: Menu items
  menu: seuModuloMenuConfig,
  
  // OBRIGATÓRIO: Settings pages
  settings: seuModuloSettingsConfig,
  
  // OPCIONAL: Habilitado por padrão
  enabled: true,
  
  // OPCIONAL: Ordem de carregamento (menor = primeiro)
  order: 10
};
```

**Campos obrigatórios:**

- `id` - Identificador único (kebab-case)
- `name` - Nome para exibição
- `version` - Versão semântica
- `menu` - Array de itens de menu (pode ser vazio [])
- `settings` - Array de páginas de settings (pode ser vazio [])

---

### 2. menu.config.ts

**O que é:** Define itens de menu que seu módulo adiciona à sidebar.

**Template:**

```typescript
import { MenuItemConfig } from '@/core/module-loader';
import { SeuIcone } from 'lucide-react';

export const seuModuloMenuConfig: MenuItemConfig[] = [
  {
    id: 'seu-modulo-dashboard',
    label: 'Dashboard',
    path: '/seu-modulo/dashboard',
    icon: SeuIcone,
    description: 'Dashboard principal',
    show: (permissions) => true,  // ou lógica de permissão
    order: 10
  }
];
```

**Se não tiver menus:**

```typescript
export const seuModuloMenuConfig: MenuItemConfig[] = [];
```

---

### 3. settings.config.tsx

**O que é:** Define páginas de configuração que seu módulo adiciona.

**Template:**

```typescript
import { lazy } from 'react';
import { SettingsPageConfig } from '@/core/module-loader';
import { Settings } from 'lucide-react';

const SuasSettings = lazy(() =>
  import('../settings/components/SuasSettings').then(m => ({
    default: m.SuasSettings
  }))
);

export const seuModuloSettingsConfig: SettingsPageConfig[] = [
  {
    id: 'seu-modulo-config',
    label: 'Configurações Gerais',
    icon: Settings,
    component: SuasSettings,
    category: 'Seu Módulo',  // ← Agrupa visualmente
    badge: 'v1.0',           // ← Badge opcional
    description: 'Configurações do módulo',
    show: (permissions) => permissions?.is_admin === true,
    order: 10
  }
];
```

**Campos importantes:**

- `category` - Nome do módulo (para agrupamento visual)
- `badge` - Badge de versão/status
- `show` - Função de permissão
- `order` - Ordem dentro da categoria

**Se não tiver settings:**

```typescript
export const seuModuloSettingsConfig: SettingsPageConfig[] = [];
```

---

### 4. config/index.ts

**Template:**

```typescript
export { seuModuloConfig } from './module.config';
export { seuModuloMenuConfig } from './menu.config';
export { seuModuloSettingsConfig } from './settings.config';
```

---

### 5. README.md

**Template:** Ver `src/modules/__template__/README.md`

**Seções obrigatórias:**

- Descrição
- Versão
- Funcionalidades
- Configurações disponíveis
- Estrutura
- Como usar
- Dependências

---

## 🔮 Como o Auto-Discovery Funciona

### 1. Você cria o módulo

```bash
src/modules/meu-modulo/
└── config/
    └── module.config.ts  ← Cria este arquivo
```

### 2. Core descobre automaticamente

```typescript
// src/core/bootstrap/registerModules.ts
const moduleConfigs = import.meta.glob(
  '/src/modules/*/config/module.config.ts',  // ← Busca TODOS
  { eager: true }
);

// Registra cada módulo encontrado
for (const [path, module] of Object.entries(moduleConfigs)) {
  registerModule(module.default);  // ← Registra seu módulo!
}
```

### 3. Sistema usa seu módulo

```typescript
// Seus menus aparecem automaticamente na sidebar
// Suas settings aparecem em /dynamic-settings
// Suas permissões são respeitadas
```

### 4. ZERO configuração externa

❌ **NÃO precisa:**

- Importar em App.tsx
- Adicionar rotas
- Registrar em lugar nenhum
- Tocar em código do core

✅ **Só precisa:**

- Criar pasta
- Criar configs
- Pronto!

---

## 📋 Checklist de Novo Módulo

### Estrutura

- [ ] Pasta `src/modules/seu-modulo/` criada
- [ ] `config/module.config.ts` criado
- [ ] `config/menu.config.ts` criado
- [ ] `config/settings.config.tsx` criado
- [ ] `config/index.ts` criado
- [ ] `README.md` criado

### Configuração

- [ ] `module.config.ts` tem `id` único
- [ ] `module.config.ts` tem `name`
- [ ] `module.config.ts` tem `version`
- [ ] Menu config exporta array (mesmo que vazio)
- [ ] Settings config exporta array (mesmo que vazio)

### Teste

- [ ] Executar `npm run dev`
- [ ] Verificar console: "Registrando módulo: Seu Módulo"
- [ ] Acessar `/modules-overview` - módulo aparece
- [ ] Acessar `/dynamic-settings` - settings aparecem (se houver)
- [ ] Verificar sidebar - menus aparecem (se houver)

---

## 🎨 Usando Recursos do Core

### Page System

```typescript
import { StandardPage } from '@/core/page-system';

<StandardPage
  variant="default"
  header={{
    title: "Minha Página",
    description: "Descrição",
    icon: MeuIcone
  }}
>
  {/* Seu conteúdo */}
</StandardPage>
```

**Documentação completa:** `src/modules/__template__/docs/USANDO_PAGE_SYSTEM.md`

### Debug Control

```typescript
import { useLogControl } from '@/core/debug-control';

const { shouldLog } = useLogControl();

if (shouldLog('meuContexto')) {
  console.log('Debug ativo!');
}
```

**Documentação completa:** `src/modules/__template__/docs/USANDO_DEBUG_CONTROL.md`

### Kanban

```typescript
import { KanbanBoard } from '@/core/kanban';

<KanbanBoard
  columns={columns}
  items={items}
  onItemMove={handleMove}
/>
```

**Documentação completa:** `src/modules/__template__/docs/USANDO_KANBAN.md`

---

## 📚 Documentação Adicional

### Guias Detalhados

1. **Template Completo:** `src/modules/__template__/`
2. **Exemplo Funcional:** `src/modules/exemplo-completo/`
3. **Usando Page System:** `src/modules/__template__/docs/USANDO_PAGE_SYSTEM.md`
4. **Usando Debug Control:** `src/modules/__template__/docs/USANDO_DEBUG_CONTROL.md`
5. **Usando Kanban:** `src/modules/__template__/docs/USANDO_KANBAN.md`
6. **Integração Modular:** `src/modules/__template__/docs/INTEGRACAO_MODULAR.md`
7. **Boas Práticas:** `src/modules/__template__/docs/BOAS_PRATICAS.md`
8. **Índice Central:** `docs/MODULOS_INDEX.md`

### Scripts Úteis

```bash
# Criar novo módulo interativamente
npm run create-module

# Listar módulos instalados
npm run list-modules
```

---

## 🔍 Troubleshooting

### Módulo não aparece em /dynamic-settings

**Causa:** Settings config está vazio ou show() retorna false

**Solução:**

```typescript
// Verifique settings.config.tsx
export const seuModuloSettingsConfig: SettingsPageConfig[] = [
  {
    // ...
    show: (permissions) => true  // ← Temporário para testar
  }
];
```

### Módulo não aparece em /modules-overview

**Causa:** module.config.ts não está sendo encontrado

**Solução:**

- Verificar path: `src/modules/seu-modulo/config/module.config.ts`
- Verificar export default
- Reiniciar dev server

### Erros no console

**Causa:** Configuração inválida

**Solução:**

- Verificar que todos campos obrigatórios estão preenchidos
- Verificar imports dos componentes lazy
- Usar template como referência

---

## 🏆 Módulos Existentes

| Módulo | Status | Configs | Menus |
|--------|--------|---------|-------|
| Atendimento | ✅ Ativo | 2 | Vários |
| Sistema | ✅ Ativo | 2 | - |
| Integrações | ✅ Ativo | 1 | - |
| WhatsApp Live | ✅ Ativo | - | - |

---

## 💡 Exemplos Rápidos

### Módulo Mínimo (só settings)

```
meu-modulo/
├── config/
│   ├── module.config.ts    ← Config básica
│   ├── menu.config.ts       ← Array vazio []
│   ├── settings.config.tsx  ← 1 setting
│   └── index.ts
├── settings/
│   └── components/
│       └── MinhasSettings.tsx
└── README.md
```

### Módulo Completo

```
meu-modulo/
├── config/              ← Configs
├── components/          ← UI components
├── hooks/               ← Custom hooks
├── services/            ← Business logic
├── types/               ← TypeScript types
├── settings/            ← Settings components
└── README.md
```

---

## 🎯 Principais Benefícios

### 1. Independência Total

```
✅ Módulo não depende de outros módulos
✅ Módulo não modifica código externo
✅ Módulo pode ser removido sem quebrar nada
```

### 2. Auto-Discovery

```
✅ Criar pasta = módulo descoberto
✅ Nenhum import manual necessário
✅ Nenhum registro manual necessário
```

### 3. Organização Clara

```
✅ Tudo do módulo em uma pasta
✅ Settings agrupadas por categoria
✅ Dashboard mostra todos módulos
```

---

## 🚨 Regras Importantes

### ❌ NÃO FAÇA

```typescript
// ❌ NÃO importar de outros módulos
import { X } from '@/modules/outro-modulo';  // ERRADO!

// ❌ NÃO modificar App.tsx
// ❌ NÃO adicionar rotas manualmente
// ❌ NÃO registrar em registerModules.ts
```

### ✅ FAÇA

```typescript
// ✅ Importar do core
import { StandardPage } from '@/core/page-system';

// ✅ Importar de shared/lib
import { supabase } from '@/integrations/supabase/client';

// ✅ Deixar auto-discovery fazer o trabalho
```

---

## 📞 Suporte

**Dúvidas?**

1. Consultar `src/modules/__template__/` - Template completo
2. Ver `src/modules/exemplo-completo/` - Exemplo funcional
3. Ler docs em `src/modules/__template__/docs/`
4. Ver `docs/MODULOS_INDEX.md` - Índice central

---

**Sistema**: Modular Auto-Discovery v2.1.0  
**Criado**: 2025-01-09  
**Desenvolvedor**: Core Team
