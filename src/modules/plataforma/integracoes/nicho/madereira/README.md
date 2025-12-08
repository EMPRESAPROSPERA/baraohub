# Módulo Integrações

## Descrição

Módulo responsável por gerenciar integrações externas, APIs e webhooks do sistema.

## Versão

1.0.0

## Funcionalidades

- Gerenciamento de APIs externas
- Configuração de webhooks
- Controle de chaves de API
- Integração com serviços terceiros

## Configurações Disponíveis

### 1. APIs e Integrações

- **ID**: `integracoes-apis`
- **Descrição**: Configurar integrações com APIs externas e serviços
- **Permissão**: Admin
- **Componente**: `IntegrationsSettings`

## Estrutura

```
src/modules/integracoes/
├── config/
│   ├── module.config.ts  - Configuração do módulo
│   ├── menu.config.ts    - Configuração de menu
│   ├── settings.config.tsx - Configuração de settings
│   └── index.ts
├── settings/
│   └── components/
└── README.md
```

## Como Usar

As configurações deste módulo aparecem automaticamente na página `/dynamic-settings` sob a categoria "Integrações".

## Dependências

- React Query
- Lucide Icons

## Desenvolvedor

Sistema - Core Team


