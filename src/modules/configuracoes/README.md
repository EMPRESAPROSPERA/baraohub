# Módulo Configurações

**Versão**: 2.0.0  
**Tipo**: Agregador de Menu  
**Status**: ✅ Ativo

## Descrição

Módulo agregador que organiza o menu de configurações do sistema. Não possui páginas próprias - apenas agrupa links para configurações de diferentes módulos.

## Funcionalidade

Este módulo **NÃO** contém:

- ❌ Páginas próprias
- ❌ Componentes
- ❌ Hooks
- ❌ Services

Este módulo **CONTÉM**:

- ✅ Menu agregador que aponta para:
  - DynamicSettingsPage (core) - Agrega settings de todos os módulos
  - Páginas de configuração de outros módulos específicos
  - Ferramentas de debug e administração

## Estrutura

```
configuracoes/
├── config/
│   ├── module.config.ts  ← SEM routes, apenas menu
│   ├── menu.config.ts     ← Links para outras configurações
│   └── index.ts
└── README.md
```

## Como Funciona

### 1. Menu Agregador

O menu "Configurações" agrupa links para:

- **CRM Settings** → `/comercial/crm-settings` (módulo comercial)
- **Materiais de Apoio** → `/comercial/materiais-apoio` (módulo comercial)
- **Integrações** → `/dynamic-settings` (settings de todos os módulos)
- **Debug** → `/debug-settings` (core/debug-control)
- **Usuários** → `/configuracoes/usuarios` (core/users)
- **Módulos** → `/modules-overview` (core/module-loader)

### 2. DynamicSettingsPage Agrega Tudo

Quando o usuário clica em "Integrações", o `DynamicSettingsPage` (do core) automaticamente agrega e exibe todas as settings registradas pelos módulos:

- **WhatsApp Evolution API** (de `integracoes`)
- **Outras Integrações** (de `integracoes`)
- **Live View** (de `whatsapp-live`)
- **Teste de Áudio** (de `whatsapp-live`)
- **Supabase** (de `sistema`)
- E qualquer outro módulo que registre settings

## Modularização

### Antes (v1.0)

```
configuracoes/
├── pages/
│   ├── IntegrationsSettings.tsx  ← 800+ linhas
│   ├── LiveView.tsx
│   ├── AudioTest.tsx
│   └── ...
├── components/
│   ├── evolution/
│   ├── integrations/
│   └── ...
└── hooks/
```

### Depois (v2.0)

```
configuracoes/
└── config/
    └── (apenas menu agregador)

Funcionalidades redistribuídas:
- integracoes/   ← WhatsApp, Evolution, Sellers
- whatsapp-live/ ← LiveView, AudioTest
- core/users/    ← ApiKeys
- sistema/       ← Supabase (já estava)
```

## Benefícios

1. ✅ **Separação Clara**: Configurações estão nos módulos corretos
2. ✅ **Agregação Automática**: DynamicSettingsPage reúne tudo
3. ✅ **Sem Duplicação**: Não há código próprio, apenas referências
4. ✅ **Escalável**: Novos módulos aparecem automaticamente
5. ✅ **Manutenível**: Código relacionado está junto no módulo de origem

## Adicionando Novas Configurações

Para adicionar uma nova configuração ao menu:

1. Adicione a config no módulo apropriado via `settings.config.tsx`
2. Ela aparecerá automaticamente em `/dynamic-settings`
3. (Opcional) Adicione link direto no `menu.config.ts` se quiser atalho

**Não adicione código neste módulo** - ele é apenas um agregador de menu!
