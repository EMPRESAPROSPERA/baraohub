# 🚀 Quick Start - Sistema Core Integrado

## ✅ O Que Acabou de Acontecer?

O sistema Core foi **integrado com sucesso** no Barão Hub!

Agora você tem:

- 🎨 **Sidebar Dinâmico** em todas as páginas protegidas
- 📦 **Sistema de Módulos** com auto-descoberta
- 🛠️ **Componentes Padronizados** prontos para usar
- 💼 **CompanyContext** funcionando normalmente

## 🎯 Teste Agora

### 1. Recarregue a Página

Vá até o navegador e **recarregue** a página:

```
http://localhost:8080
```

### 2. Faça Login

Use suas credenciais normais para acessar o sistema.

### 3. Veja o Sidebar Dinâmico

Ao entrar no Dashboard, você verá:

- ✨ **Menu lateral novo** com todos os módulos
- 📱 **Responsivo** (colapsa em mobile)
- 🎨 **Moderno** e consistente

## 🎨 Componentes Core Disponíveis

### 1️⃣ StandardPage (Mais Usado)

```tsx
import { StandardPage } from "@/core/page-system";

function MinhaPage() {
  return (
    <StandardPage
      title="Dashboard"
      description="Visão geral do sistema"
      showBackButton={false}
    >
      <div>Seu conteúdo aqui</div>
    </StandardPage>
  );
}
```

**Benefícios:**

- ✅ Layout padronizado
- ✅ Header automático
- ✅ Estados de loading/error
- ✅ Responsivo

### 2️⃣ TabPageSystem (Para Páginas com Abas)

```tsx
import { TabPageSystem } from "@/core/page-system";

function ConfiguracoesPage() {
  const tabs = [
    {
      id: "geral",
      label: "Geral",
      content: <ConfigGeralTab />
    },
    {
      id: "usuarios",
      label: "Usuários",
      content: <UsuariosTab />
    }
  ];

  return (
    <TabPageSystem
      title="Configurações"
      defaultTab="geral"
      tabs={tabs}
    />
  );
}
```

**Benefícios:**

- ✅ Abas automáticas
- ✅ Navegação por URL
- ✅ Estado persistente
- ✅ Visual moderno

### 3️⃣ InfoPopup (Para Tooltips)

```tsx
import { InfoPopup } from "@/core/page-system";

<div className="flex items-center gap-2">
  <h3>Título da Seção</h3>
  <InfoPopup
    title="Ajuda"
    description="Explicação detalhada sobre esta funcionalidade"
  />
</div>
```

### 4️⃣ DebugLogControl (Para Debug Visual)

```tsx
import { DebugLogControl } from "@/core/debug-control";

function MinhaPage() {
  return (
    <>
      <DebugLogControl /> {/* Adiciona sidebar de debug */}
      {/* Resto do conteúdo */}
    </>
  );
}
```

**Benefícios:**

- ✅ Controle visual de logs
- ✅ Categorias hierárquicas
- ✅ Toggle por tipo de log
- ✅ Modo dev apenas

## 💼 Usar o CompanyContext

O contexto existente funciona normalmente:

```tsx
import { useCompany } from "@/contexts/CompanyContext";

function MeuComponente() {
  const { company, loading, error } = useCompany();
  
  return (
    <div>
      {loading ? (
        <p>Carregando...</p>
      ) : error ? (
        <p>Erro: {error}</p>
      ) : (
        <div>
          <h2>Empresa: {company?.name}</h2>
          <p>Código: {company?.code}</p>
        </div>
      )}
    </div>
  );
}
```

## 📦 Criar um Novo Módulo

### Exemplo: Módulo de Estoque

```bash
# 1. Criar estrutura
src/modules/estoque/
├── config/
│   ├── module.config.ts    # Configuração do módulo
│   ├── menu.config.ts       # Itens do menu
│   └── index.ts
├── pages/
│   └── EstoquePage.tsx
└── index.ts
```

### 2. Configurar Módulo (`config/module.config.ts`)

```ts
import { ModuleConfig } from '@/core/module-loader';

export const moduleConfig: ModuleConfig = {
  id: 'estoque',
  name: 'Estoque',
  description: 'Gestão de estoque e inventário',
  version: '1.0.0',
  enabled: true,
  category: 'operacional'
};

export default moduleConfig;
```

### 3. Configurar Menu (`config/menu.config.ts`)

```ts
import { MenuItem } from '@/core/module-loader';
import { Package } from 'lucide-react';

export const menuItems: MenuItem[] = [
  {
    id: 'estoque-dashboard',
    label: 'Estoque',
    href: '/estoque',
    icon: Package,
    order: 4
  },
  {
    id: 'estoque-produtos',
    label: 'Produtos',
    href: '/estoque/produtos',
    icon: Package,
    parent: 'estoque-dashboard'
  }
];

export default menuItems;
```

### 4. Exportar (`config/index.ts`)

```ts
export { default as moduleConfig } from './module.config';
export { default as menuItems } from './menu.config';
```

### 5. Index do Módulo (`index.ts`)

```ts
export * from './config';
```

### 6. Pronto! ✨

O sistema automaticamente:

- ✅ Descobre o módulo
- ✅ Registra no menu lateral
- ✅ Disponibiliza nas configurações

## 🎨 Customizar o Sidebar

Se quiser customizar o sidebar:

```tsx
import { ModularLayout } from "@/core/ui";
import MeuSidebarCustomizado from "./MeuSidebar";

// No App.tsx ou em uma rota específica
<ModularLayout 
  sidebarComponent={<MeuSidebarCustomizado />}
  useDynamicSidebar={false}
>
  <Dashboard />
</ModularLayout>
```

## 🐛 Debug e Desenvolvimento

### Ver Logs do Sistema

Abra o Console do navegador (F12) e você verá:

```
[App] 🚀 Inicializando aplicação...
[App] 🔍 Auto-discovery habilitado
[Modules] 📦 Descobrindo módulos...
[Modules] ✅ 3 módulos descobertos
✅ Barão Hub inicializado com Sistema Core
```

### Ativar Debug Avançado

No `App.tsx`, a opção `debug` está configurada para modo dev:

```tsx
initializeApp({
  debug: import.meta.env.DEV, // true em dev, false em prod
  autoDiscovery: true
});
```

## 📊 Estrutura Atual

```
barao-hub/
├── src/
│   ├── core/              ✅ Sistema Core (pronto)
│   │   ├── bootstrap/     ✅ Inicialização
│   │   ├── ui/            ✅ ModularLayout, Sidebar
│   │   ├── page-system/   ✅ Componentes de página
│   │   ├── module-loader/ ✅ Sistema de módulos
│   │   └── debug-control/ ✅ Sistema de debug
│   │
│   ├── modules/           📦 Seus módulos (criar aqui)
│   │   └── comercial/     
│   │       └── atendimento/
│   │
│   ├── contexts/          ✅ CompanyContext integrado
│   ├── pages/             ✅ Páginas existentes (funcionando)
│   └── App.tsx            ✅ Integrado com Core
```

## 🎯 Próximos Passos Recomendados

### Curto Prazo (Hoje)

1. ✅ **Teste o sistema** - Navegue pelas páginas
2. ✅ **Veja o sidebar** - Confira o menu dinâmico
3. ✅ **Console logs** - Veja a inicialização

### Médio Prazo (Esta Semana)

1. 📦 **Criar primeiro módulo** - Use o exemplo acima
2. 🎨 **Refatorar uma página** - Use `StandardPage`
3. 🐛 **Adicionar debug** - Use `DebugLogControl`

### Longo Prazo (Este Mês)

1. 🔄 **Migrar páginas antigas** - Gradualmente para Core
2. 📚 **Documentar módulos** - README em cada módulo
3. 🧪 **Adicionar testes** - Para novos componentes

## ❓ FAQ

### O sidebar não aparece?

- Verifique se está em uma rota protegida
- Rotas públicas (login, auth) não têm sidebar

### Como desabilitar o sidebar em uma página?

```tsx
<ModularLayout useDynamicSidebar={false}>
  <MinhaPage />
</ModularLayout>
```

### CompanyContext não funciona?

- Ele está integrado e deve funcionar normalmente
- Verifique se está dentro do `<CompanyProvider>`

### Como adicionar mais itens ao menu?

- Crie um novo módulo com `menu.config.ts`
- O sistema descobre automaticamente

## 📚 Documentação Completa

- **[GUIA_CORE_INTEGRATION.md](./GUIA_CORE_INTEGRATION.md)** - Guia completo
- **[Core README](src/core/README.md)** - Documentação do Core
- **[Module Loader](src/core/module-loader/README.md)** - Sistema de módulos

## 🎉 Pronto

O sistema Core está **100% integrado** e funcionando!

Qualquer dúvida, consulte a documentação ou os logs no console.

---

**Status**: ✅ Integração Completa  
**Versão**: 1.0.0  
**Data**: 2025-01-14


