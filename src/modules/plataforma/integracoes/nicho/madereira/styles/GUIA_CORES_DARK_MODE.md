# 🎨 Guia de Cores para Modo Claro e Escuro

## 🎯 Princípios de Design

### ❌ NÃO usar cores hardcoded
```tsx
// ❌ ERRADO - cores fixas que não mudam com o tema
className="bg-blue-600 text-white border-slate-200"
className="from-blue-50 via-white to-slate-50"
```

### ✅ USAR variáveis do tema
```tsx
// ✅ CORRETO - usa variáveis CSS que mudam com o tema
className="bg-primary dark:bg-primary text-primary-foreground"
className="bg-background dark:bg-background text-foreground dark:text-foreground"
```

## ✅ Melhorias Aplicadas

### Cards e Containers
```tsx
// Card principal
className="border-border/50 dark:border-border/30 bg-card dark:bg-card/50 shadow-sm"

// Card item/linha
className="border border-border/60 dark:border-border/40 rounded-lg p-4 bg-background/50 dark:bg-background/30 hover:bg-accent/30 dark:hover:bg-accent/20 transition-colors"

// Header do card
className="bg-accent/30 dark:bg-accent/20"
```

### Textos
```tsx
// Título principal
className="text-foreground dark:text-foreground"

// Subtítulo/descrição
className="text-muted-foreground dark:text-muted-foreground/80"

// Label de campo
className="text-foreground dark:text-foreground font-medium"
```

### Inputs
```tsx
className="border-border/60 dark:border-border/50 bg-background dark:bg-background/50 text-foreground dark:text-foreground placeholder:text-muted-foreground/50 focus:ring-primary dark:focus:ring-primary"

// Input readonly/disabled
className="bg-muted/50 dark:bg-muted/30 cursor-default border-border/40 dark:border-border/30 text-muted-foreground dark:text-muted-foreground/80"
```

### Botões

#### ⚠️ IMPORTANTE: Botões de Menu vs Botões de Ação

**Botões de Menu (SEM gradiente):**
```tsx
// Item ativo
className="bg-primary/10 dark:bg-primary/20 text-primary dark:text-primary font-medium hover:bg-primary/20 dark:hover:bg-primary/30"

// Item inativo
className="text-muted-foreground dark:text-muted-foreground/80 hover:bg-muted/50 dark:hover:bg-muted/30 hover:text-foreground dark:hover:text-foreground"
```

**Botões de Ação (COM gradiente):**

#### Botão Primary com Gradiente
```tsx
className="bg-gradient-to-r from-primary to-primary/80 hover:from-primary/90 hover:to-primary/70 dark:from-primary dark:to-primary/90 dark:hover:from-primary/90 dark:hover:to-primary/80 text-white disabled:opacity-50"
```

#### Botão Outline
```tsx
className="border-border/60 dark:border-border/50 hover:bg-accent dark:hover:bg-accent/80 text-foreground dark:text-foreground"
```

#### Botão Verde (Conectar/Sucesso)
```tsx
className="border-green-300 dark:border-green-700 text-green-700 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-950/30 hover:text-green-800 dark:hover:text-green-300"
```

#### Botão Azul (Teste/Info)
```tsx
className="border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/30 hover:text-blue-800 dark:hover:text-blue-300"
```

#### Botão Laranja (Atenção/Warning)
```tsx
className="border-orange-300 dark:border-orange-700 text-orange-700 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/30 hover:text-orange-800 dark:hover:text-orange-300"
```

#### Botão Vermelho (Excluir/Destructive) com Gradiente
```tsx
className="bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 dark:from-red-700 dark:to-red-600 dark:hover:from-red-600 dark:hover:to-red-500 text-white disabled:opacity-50"
```

### Badges de Status

#### Badge Conectado (Verde) com Gradiente
```tsx
className="bg-gradient-to-r from-green-600 to-green-500 dark:from-green-700 dark:to-green-600 hover:from-green-700 hover:to-green-600 dark:hover:from-green-600 dark:hover:to-green-500 text-white border-0"
```

#### Badge Desconectado/Warning (Amarelo) com Gradiente
```tsx
className="bg-gradient-to-r from-yellow-600 to-yellow-500 dark:from-yellow-700 dark:to-yellow-600 hover:from-yellow-700 hover:to-yellow-600 dark:hover:from-yellow-600 dark:hover:to-yellow-500 text-white border-0"

// OU para listas (sem hover)
className="bg-yellow-600 hover:bg-yellow-700 dark:bg-yellow-700 dark:hover:bg-yellow-600 text-white"
```

#### Badge Erro (Vermelho) com Gradiente
```tsx
className="bg-gradient-to-r from-red-600 to-red-500 dark:from-red-700 dark:to-red-600 hover:from-red-700 hover:to-red-600 dark:hover:from-red-600 dark:hover:to-red-500 text-white border-0"

// OU para listas (sem hover)
className="bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-600 text-white"
```

#### Badge com Gradiente de Status (Laranja)
```tsx
className="bg-gradient-to-r from-orange-600 to-orange-500 dark:from-orange-700 dark:to-orange-600 text-white border-0"
```

### Switches com Gradiente
```tsx
// Switch com gradiente quando ativado
className="data-[state=checked]:bg-gradient-to-r data-[state=checked]:from-primary data-[state=checked]:to-primary/80 dark:data-[state=checked]:from-primary dark:data-[state=checked]:to-primary/90"

// Switch simples (sem gradiente)
className="data-[state=checked]:bg-primary dark:data-[state=checked]:bg-primary"
```

### Alerts e Mensagens

#### Alert Sucesso (Verde)
```tsx
className="bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800/50"

// Ícone
className="h-4 w-4 text-green-600 dark:text-green-500"

// Texto
className="text-green-800 dark:text-green-300"
```

#### Alert Erro (Vermelho)
```tsx
className="bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800/50"

// Ícone
className="h-4 w-4 text-red-600 dark:text-red-500"

// Texto
className="text-red-800 dark:text-red-300"
```

#### Alert Info (Azul)
```tsx
className="bg-blue-50 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800/50"

// Ícone
className="h-4 w-4 text-blue-600 dark:text-blue-400"

// Texto
className="text-blue-800 dark:text-blue-300"
```

#### Alert Warning (Amarelo)
```tsx
className="bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50"

// Ícone
className="h-4 w-4 text-amber-600 dark:text-amber-400"

// Texto
className="text-amber-800 dark:text-amber-300"
```

### Bordas Decorativas
```tsx
// Borda esquerda colorida (primary)
className="border-l-2 border-primary/30 dark:border-primary/20"
```

### Modais
```tsx
// DialogContent
className="bg-card dark:bg-card border-border/50 dark:border-border/30"

// DialogTitle
className="text-foreground dark:text-foreground"

// DialogDescription
className="text-muted-foreground dark:text-muted-foreground/80"
```

## 🎯 Padrão de Cores Semânticas

### Estados de Conexão
- ✅ **Conectado**: Verde (`green-600/green-700`)
- ⚠️ **Desconectado/Warning**: Amarelo (`yellow-600/yellow-700`)
- ❌ **Erro**: Vermelho (`red-600/red-700`)
- 🔵 **Informação**: Azul (`blue-600/blue-700`)

### Opacidades para Dark Mode
- Fundos de cards: `/50` (claro) → `/30` (escuro)
- Bordas: `/60` (claro) → `/50` ou `/40` (escuro)
- Hover states: `/30` (claro) → `/20` (escuro)
- Alerts/backgrounds especiais: `/30` para escuro com `/50` nas bordas

## 📝 Exemplos Práticos

### Exemplo 1: Card de Instância
```tsx
<div className="border border-border/60 dark:border-border/40 rounded-lg p-4 space-y-3 bg-background/50 dark:bg-background/30 hover:bg-accent/30 dark:hover:bg-accent/20 transition-colors">
  <h3 className="font-semibold text-foreground dark:text-foreground">
    {integration.instance_name}
  </h3>
  <p className="text-sm text-muted-foreground dark:text-muted-foreground/80">
    {integration.api_url}
  </p>
</div>
```

### Exemplo 2: Input com Label
```tsx
<div className="space-y-2">
  <Label className="text-foreground dark:text-foreground font-medium">
    Nome da Instância *
  </Label>
  <Input
    className="border-border/60 dark:border-border/50 bg-background dark:bg-background/50 text-foreground dark:text-foreground placeholder:text-muted-foreground/50 focus:ring-primary dark:focus:ring-primary"
    placeholder="Digite o nome"
  />
</div>
```

### Exemplo 3: Alert de Sucesso
```tsx
<div className="p-3 rounded-lg border bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800/50">
  <div className="flex items-center gap-2">
    <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-500" />
    <span className="text-sm text-green-800 dark:text-green-300">
      Operação concluída com sucesso!
    </span>
  </div>
</div>
```

## ⚡ Dicas de Performance

1. Use `transition-colors` para transições suaves de hover
2. Prefira opacidades (`/50`, `/30`) em vez de cores sólidas para fundos
3. Sempre teste em ambos os modos (claro e escuro)
4. Use as classes de tema do Tailwind (`dark:`) para consistência

## 🔄 Como Aplicar em Outros Componentes

1. Substitua cores hardcoded (`bg-gray-50`) por classes de tema (`bg-background/50 dark:bg-background/30`)
2. Atualize textos para usar `text-foreground` e `text-muted-foreground`
3. Certifique-se de que todos os botões têm estados de hover bem definidos
4. Verifique contraste em ambos os modos usando ferramentas de acessibilidade

### Headers de Página com Ícone Gradiente
```tsx
// Container do ícone
<div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-primary/60 dark:from-primary dark:to-primary/80 flex items-center justify-center shadow-lg">
  <IconComponent className="h-5 w-5 text-white" />
</div>

// Título com gradiente
<h1 className="text-lg font-bold bg-gradient-to-r from-primary via-primary to-primary/70 dark:from-primary dark:via-primary dark:to-primary/80 bg-clip-text text-transparent">
  Título da Página
</h1>
```

---

## 📊 Status de Implementação

✅ **Aplicado em:**
- `WhatsAppIntegrationConfig.tsx` - Completo
- `DynamicSettingsPage.tsx` - Completo
- `InstallationPage.tsx` - Completo
- `VerificationPanel.tsx` - Completo
- `InstallationWizard.tsx` - Completo
- `ModuleInstallationPanel.tsx` - Completo

📝 **Pendente:**
- `UnifiedEvolutionConfig.tsx` - Aplicar padrões (arquivo grande, 2400+ linhas)
- Outros componentes de módulos conforme necessário

