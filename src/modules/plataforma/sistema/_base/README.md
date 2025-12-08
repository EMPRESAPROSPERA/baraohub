# Módulo Sistema

## Descrição

Módulo responsável pelas configurações de infraestrutura e sistema do aplicativo.

## Versão

1.0.0

## Funcionalidades

- Configuração de banco de dados Supabase
- Gerenciamento de permissões de usuário
- Configurações gerais do sistema
- Controle de acesso administrativo

## Configurações Disponíveis

### 1. Supabase Database

- **ID**: `sistema-supabase`
- **Descrição**: Configurações de conexão com o banco de dados Supabase
- **Permissão**: Admin
- **Componente**: `SupabaseSettings`

### 2. Permissões de Usuário

- **ID**: `sistema-permissoes`
- **Descrição**: Gerenciar permissões e níveis de acesso dos usuários
- **Permissão**: Admin
- **Componente**: `UserPermissionsSettings`

## Componentes Principais

- `SupabaseSettings`: Configuração completa do Supabase (URL, keys, testes)

## Estrutura

```
src/modules/sistema/
├── config/
│   ├── module.config.ts  - Configuração do módulo
│   ├── menu.config.ts    - Configuração de menu
│   ├── settings.config.tsx - Configuração de settings
│   └── index.ts
├── settings/
│   └── components/
│       └── SupabaseSettings.tsx
└── README.md
```

## Como Usar

As configurações deste módulo aparecem automaticamente na página `/dynamic-settings` sob a categoria "Sistema".

## Dependências

- Supabase Client
- React Query
- Lucide Icons

## Desenvolvedor

Sistema - Core Team


