# ⚡ QUICKSTART - Baron Hub Core

**Tempo de Setup**: 15 minutos  
**Dificuldade**: Fácil ⭐

---

## 🎯 O Que Você Vai Conseguir

Ao final deste guia, você terá:

✅ Core funcionando em seu projeto  
✅ Sistema de autenticação configurado  
✅ Banco de dados instalado  
✅ Primeiro módulo criado  
✅ App rodando com UI completa  

---

## 📋 PRÉ-REQUISITOS

### Obrigatórios

- [x] Node.js 18+ instalado
- [x] Conta no [Supabase](https://supabase.com) (grátis)
- [x] Editor de código (VS Code recomendado)

### Conhecimento Básico

- React 18+
- TypeScript
- Tailwind CSS (opcional, mas recomendado)

---

## 🚀 INSTALAÇÃO EM 5 PASSOS

### PASSO 1: Copiar o Core (2min)

```bash
# 1.1. Criar novo projeto React + TypeScript
npm create vite@latest meu-projeto -- --template react-ts
cd meu-projeto

# 1.2. Copiar pasta core
# Substitua <caminho-baron> pelo caminho do projeto Baron
cp -r <caminho-baron>/src/core ./src/core

# OU no Windows PowerShell:
Copy-Item -Recurse -Path "<caminho-baron>\src\core" -Destination ".\src\core"
```

### PASSO 2: Instalar Dependências (3min)

```bash
# 2.1. Dependências obrigatórias
npm install react-router-dom @supabase/supabase-js @tanstack/react-query lucide-react sonner

# 2.2. Dependências de UI
npm install tailwindcss postcss autoprefixer class-variance-authority clsx tailwind-merge

# 2.3. Dev dependencies
npm install -D @types/react @types/react-dom

# 2.4. Dependências de markdown (se usar documentation module)
npm install react-markdown remark-gfm
```

### PASSO 3: Configurar Projeto (5min)

#### 3.1. Configurar Tailwind

```bash
# Inicializar Tailwind
npx tailwindcss init -p
```

Editar `tailwind.config.js`:

```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

Editar `src/index.css`:

```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

#### 3.2. Configurar TypeScript Path Aliases

Editar `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,

    /* Bundler mode */
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",

    /* Linting */
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,

    /* Path Aliases - ADICIONE ESTA SEÇÃO */
    "baseUrl": ".",
    "paths": {
      "@/*": ["./src/*"],
      "@/core/*": ["./src/core/*"]
    }
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

#### 3.3. Configurar Vite

Editar `vite.config.ts`:

```typescript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@/core': path.resolve(__dirname, './src/core'),
    },
  },
})
```

#### 3.4. Configurar Supabase

Criar arquivo `.env`:

```env
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-aqui
```

**Como obter**:
1. Acesse [Supabase Dashboard](https://app.supabase.com)
2. Crie novo projeto (demora 1-2min)
3. Vá em Settings → API
4. Copie URL e anon key

### PASSO 4: Configurar App.tsx (3min)

Editar `src/App.tsx`:

```typescript
import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';

// Core imports
import { ModularLayout } from '@/core/ui/Layout';
import { AuthProvider } from '@/core/systems/auth';
import { LoginPage } from '@/core/systems/auth';
import InstallationPage from '@/core/installation/pages/InstallationPage';

// Create query client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Rota de Login */}
            <Route path="/login" element={<LoginPage />} />
            
            {/* Rota de Instalação */}
            <Route path="/installation" element={<InstallationPage />} />
            
            {/* Rotas Protegidas */}
            <Route
              path="/*"
              element={
                <ModularLayout>
                  <Routes>
                    <Route path="/" element={<Navigate to="/dashboard" />} />
                    <Route path="/dashboard" element={<div className="p-6">Dashboard</div>} />
                  </Routes>
                </ModularLayout>
              }
            />
          </Routes>
        </BrowserRouter>
        
        {/* Toast notifications */}
        <Toaster position="top-right" />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
```

### PASSO 5: Instalar Database (2min)

```bash
# 5.1. Iniciar dev server
npm run dev

# 5.2. Abrir navegador
# http://localhost:5173/installation

# 5.3. Seguir wizard de instalação
# - Selecionar "Sistema Base"
# - Clicar em "Verificar"
# - Copiar SQL
# - Executar no Supabase SQL Editor
# - Voltar e verificar novamente
```

---

## ✅ VALIDAÇÃO

### Testar Instalação

```bash
# 1. Server deve estar rodando
npm run dev

# 2. Acessar rotas
# http://localhost:5173/login         → Tela de login
# http://localhost:5173/installation  → Instalador
# http://localhost:5173/dashboard     → Dashboard (após login)
```

### Verificar Console

Abra DevTools (F12) → Console, deve ver:

```
[Core] ✅ Supabase cliente inicializado
[ModuleLoader] ✅ Sistema de módulos inicializado
```

### Verificar Banco de Dados

No Supabase SQL Editor, execute:

```sql
-- Deve retornar 2 tabelas
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name LIKE 'core_%';

-- Resultado esperado:
-- core_profiles
-- core_settings
```

---

## 🎨 CRIAR PRIMEIRO MÓDULO (Opcional)

### Estrutura do Módulo

```bash
# Criar estrutura
mkdir -p src/modules/meu-modulo/{config,pages,components}
```

### Arquivo de Configuração

`src/modules/meu-modulo/config/index.ts`:

```typescript
import { ModuleConfig } from '@/core/systems/module-loader/types';
import { Package } from 'lucide-react';

export const meuModuloConfig: ModuleConfig = {
  id: 'meu-modulo',
  name: 'Meu Módulo',
  description: 'Meu primeiro módulo',
  icon: 'Package',
  path: '/meu-modulo',
  order: 100,
  
  menu: [
    {
      id: 'meu-modulo-dashboard',
      label: 'Dashboard',
      path: '/meu-modulo/dashboard',
      icon: 'LayoutDashboard',
    },
  ],
};

export default meuModuloConfig;
```

### Página do Módulo

`src/modules/meu-modulo/pages/DashboardPage.tsx`:

```typescript
export default function DashboardPage() {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Meu Módulo</h1>
      <p className="text-muted-foreground">
        Este é meu primeiro módulo! 🎉
      </p>
    </div>
  );
}
```

### Registrar Módulo

Criar `src/moduleRegistry.ts`:

```typescript
import { registerModule, initializeModuleSystem } from '@/core/systems/module-loader';
import meuModuloConfig from '@/modules/meu-modulo/config';

export function initializeModules() {
  console.log('[Registry] Inicializando módulos...');
  
  initializeModuleSystem();
  registerModule(meuModuloConfig);
  
  console.log('[Registry] ✅ Módulos registrados!');
}
```

Atualizar `src/main.tsx`:

```typescript
import { initializeModules } from './moduleRegistry';

// Antes de renderizar
initializeModules();

// ... resto do código
```

---

## 🐛 TROUBLESHOOTING

### Erro: "Module not found: @/core"

**Solução**: Verificar `tsconfig.json` e `vite.config.ts` têm path aliases configurados

### Erro: "Missing Supabase environment variables"

**Solução**: 
```bash
# 1. Verificar .env existe
cat .env

# 2. Verificar valores
# VITE_SUPABASE_URL deve começar com https://
# VITE_SUPABASE_ANON_KEY deve ser uma string longa

# 3. Reiniciar servidor
npm run dev
```

### Erro: "Table does not exist"

**Solução**: Executar migrations no Supabase
1. Ir para `/installation`
2. Copiar SQL
3. Executar no Supabase SQL Editor

### UI não aparece/estilos quebrados

**Solução**:
```bash
# 1. Verificar Tailwind instalado
npm list tailwindcss

# 2. Verificar @tailwind no index.css
cat src/index.css

# 3. Limpar cache e reiniciar
rm -rf node_modules/.vite
npm run dev
```

---

## 📚 PRÓXIMOS PASSOS

Agora que está funcionando:

1. ✅ **Ler documentação completa**: `src/core/README.md`
2. ✅ **Explorar componentes UI**: `src/core/ui/library/`
3. ✅ **Criar mais módulos**: Copiar template acima
4. ✅ **Configurar autenticação**: Ver `src/core/systems/auth/README.md`
5. ✅ **Personalizar tema**: Ver `src/core/ui/design-tokens/`

---

## 🎯 CHECKLIST COMPLETO

- [ ] Node.js 18+ instalado
- [ ] Projeto criado com Vite
- [ ] Core copiado
- [ ] Dependências instaladas
- [ ] Tailwind configurado
- [ ] TypeScript path aliases configurados
- [ ] Vite aliases configurados
- [ ] .env criado com credenciais Supabase
- [ ] App.tsx configurado
- [ ] npm run dev funcionando
- [ ] /installation acessível
- [ ] Database instalado
- [ ] /login funcionando
- [ ] Primeiro módulo criado (opcional)

---

## 💡 DICAS

### Performance
- Use React Query para cache de dados
- Lazy load componentes pesados
- Otimize imports (tree shaking)

### Desenvolvimento
- Use React DevTools
- Use extensão do Tailwind
- Configure ESLint e Prettier

### Produção
- Configure variáveis de ambiente de produção
- Ative RLS no Supabase
- Configure CORS adequadamente

---

## 📞 AJUDA

- **Documentação**: `src/core/README.md`
- **Auditoria**: `src/core/AUDITORIA.md`
- **Plano de Correção**: `src/core/PLANO_CORRECAO.md`
- **Variáveis de Ambiente**: `src/core/ENV_VARS.md`

---

**Boa sorte com seu projeto! 🚀**

Se tudo funcionou, você agora tem um sistema enterprise-grade funcionando em 15 minutos!










