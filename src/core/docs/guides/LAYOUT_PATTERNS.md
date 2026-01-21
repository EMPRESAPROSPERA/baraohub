# 📐 Padrões de Layout Modular (Internal Guide)

Este documento define os padrões de implementação para layouts complexos dentro do sistema Barão Hub, especificamente para módulos que requerem **Menu Lateral Interno** e **Cabeçalho Dedicado**, como visto em `/estoque` e `/configuracoes`.

## 1. Modelo de Layout com Sidebar Interna

Este modelo deve ser utilizado quando um módulo precisa de navegação interna persistente (sidebar) e um cabeçalho contextual próprio, tudo encapsulado dentro do card principal da aplicação.

### Estrutura Visual

- **Global Layout**: O `App.tsx` fornece o `ModularLayout` global. A página **NÃO** deve invocar `ModularLayout` novamente.
- **Card Container**: O conteúdo da página deve ser envolvido em um card com altura fixa calculada para garantir o scroll interno.
- **Inner Header**: Barra de título e ferramentas contextualizada dentro do card.
- **Split View**: Divisão horizontal entre Sidebar (esquerda) e Content (direita).

### Implementação de Referência

```tsx
// src/modules/exemplo/pages/ExemploPage.tsx

import { ScrollArea } from "@/core/ui/library/scroll-area";

const ExemploPage = () => {
  return (
    // Fragmento (não duplicar ModularLayout)
    <> 
      {/* 1. Card Wrapper Principal 
          - Altura fixa: h-[calc(100vh-7rem)]
          - Margens: mx-4 mb-4
          - Arredondamento: rounded-2xl
      */}
      <div className="h-[calc(100vh-7rem)] bg-background mx-4 mb-4 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border">
        
        {/* 2. Inner Header (Padrão Estoque)
            - Altura min: 60px
            - Fundo: muted/40 + backdrop-blur
            - Borda inferior
        */}
        <div className="flex-shrink-0 px-4 py-3 border-b border-border bg-muted/40 backdrop-blur-sm relative min-h-[60px] flex items-center justify-between z-10">
           {/* Conteúdo do Header (Título, Ações, Voltar) */}
           <div className="flex items-center gap-2">
              <Button variant="ghost" onClick={...}><ArrowLeft /></Button>
              <h1 className="text-sm font-semibold">Título do Módulo</h1>
           </div>
        </div>

        {/* 3. Área de Conteúdo Dividida */}
        <div className="flex flex-1 min-h-0 overflow-hidden">
          
          {/* 3a. Sidebar Lateral 
              - Largura fixa: w-64
              - ScrollArea OBRIGATÓREO para evitar scroll nativo
          */}
          <aside className="w-64 border-r bg-muted/10 flex-shrink-0 flex flex-col">
            <ScrollArea className="flex-1 h-full">
              <div className="p-4">
                 <SettingsSidebar items={...} />
              </div>
            </ScrollArea>
          </aside>

          {/* 3b. Conteúdo Principal 
              - Flex-1
              - ScrollArea OBRIGATÓREO
          */}
          <main className="flex-1 flex flex-col min-h-0 bg-background/50">
            <ScrollArea className="flex-1 h-full">
              <div className="p-4 md:p-8">
                 {/* Conteúdo da Página */}
              </div>
            </ScrollArea>
          </main>
          
        </div>
      </div>
    </>
  );
};
```

## 2. Scroll Nativo vs ScrollArea

⚠️ **Regra de Ouro**: Nunca utilize `overflow-y-auto` nativo em containers principais (Sidebar ou Content) dentro deste layout. Sempre utilize o componente `<ScrollArea>` do sistema.

### Por que?
- Consistência visual com a Tabela de Produtos (`/estoque`).
- Scrollbars finas e elegantes que não quebram o design (padding shift).
- Comportamento unificado em todo o sistema.

**Incorreto (Não usar):**
```tsx
<aside className="overflow-y-auto"> ... </aside>
```

**Correto (Padrão):**
```tsx
<aside className="flex flex-col">
  <ScrollArea className="flex-1 h-full"> ... </ScrollArea>
</aside>
```

## 3. Variante: Menu Lateral (SettingsSidebar)

Para menus laterais de navegação interna, utilize o padrão de lista de botões com ícones.

```tsx
interface SidebarItem {
  id: string;
  title: string;
  icon: LucideIcon;
  description?: string;
}

// Componente de Navegação
<nav className="flex flex-col space-y-1">
  {items.map(item => (
    <Button
      variant={active ? "secondary" : "ghost"}
      className={cn(
        "w-full justify-start h-auto py-3 px-4",
        active ? "bg-secondary/50 font-medium" : "text-muted-foreground"
      )}
    >
      <Icon className="..." />
      <div className="flex flex-col text-left">
        <span>{item.title}</span>
        <span className="text-xs text-muted-foreground">{item.description}</span>
      </div>
    </Button>
  ))}
</nav>
```

## 4. Padrão de Layout Interno de Módulo (Estoque/Comercial)

Para módulos que gerenciam sua própria navegação interna (ex: abas) e sidebar, o layout deve ser autocontido.

### Regra de Roteamento (IMPORTANTE)
> **Se a página do módulo (ex: `Comercial.tsx`) já utiliza `ModularLayout` internamente, ela NÃO DEVE ser envolvida por `ModularLayout` no `App.tsx` (Roteador).**

**Incorreto (Duplicação de Header):**
```tsx
// App.tsx
<Route path="/comercial" element={
  <ModularLayout>
    <Comercial /> {/* Comercial também tem ModularLayout! */}
  </ModularLayout>
} />
```

**Correto:**
```tsx
// App.tsx
<Route path="/comercial" element={
  <Comercial />
} />
```

### Estrutura do Container Interno
O conteúdo deve "flutuar" como um card sobre o fundo da aplicação.

```tsx
// Comercial.tsx
<ModularLayout>
  {/* Container "Card" Flutuante
      - mx-4 mb-4: Margens laterais e inferiores
      - rounded-2xl: Bordas arredondadas
      - shadow-lg: Profundidade
      - border: Definição
  */}
  <div className="h-[calc(100vh-7rem)] bg-background mx-4 mb-4 rounded-2xl overflow-hidden flex flex-col shadow-lg border border-border">
     {/* Header Interno (Abas + Título) */}
     <div className="... px-4 pt-3 pb-0 ...">
        {/* Botão Voltar e Título Aqui */}
        <TabsList ... /> 
     </div>
     
     {/* Conteúdo */}
     <div className="flex-1 overflow-hidden relative">
        <TabsContent ... />
     </div>
  </div>
</ModularLayout>
```
