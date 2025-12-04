# 🔧 PLANO DE CORREÇÃO - Core Auto-Contido

**Objetivo**: Tornar o core 100% portável e auto-contido  
**Tempo Estimado**: 4-5 horas  
**Prioridade**: ALTA

---

## 📋 TAREFAS DETALHADAS

### ✅ FASE 1: Cliente Supabase (2h)

#### Tarefa 1.1: Criar Cliente Próprio
**Arquivo**: `src/core/lib/supabase.ts`

```typescript
/**
 * Cliente Supabase Auto-Contido do Core
 * 
 * Este arquivo cria uma instância do cliente Supabase usando
 * as variáveis de ambiente do projeto.
 */

import { createClient } from '@supabase/supabase-js';

// Validar variáveis de ambiente
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('[Core Supabase] Variáveis de ambiente não configuradas:');
  console.error('- VITE_SUPABASE_URL:', supabaseUrl ? '✓' : '✗');
  console.error('- VITE_SUPABASE_ANON_KEY:', supabaseAnonKey ? '✓' : '✗');
  
  throw new Error(
    'Core: Variáveis de ambiente do Supabase não configuradas. ' +
    'Verifique VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no arquivo .env'
  );
}

/**
 * Cliente Supabase compartilhado
 * Singleton para todas as operações do core
 */
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});

/**
 * Tipo do cliente para uso em hooks e serviços
 */
export type SupabaseClient = typeof supabase;

/**
 * Helper para testar conexão
 */
export async function testSupabaseConnection(): Promise<{
  success: boolean;
  message: string;
}> {
  try {
    const { error } = await supabase
      .from('core_profiles')
      .select('count')
      .limit(1);
    
    if (error && error.code !== 'PGRST116') {
      return {
        success: false,
        message: `Erro na conexão: ${error.message}`,
      };
    }
    
    return {
      success: true,
      message: 'Conexão com Supabase estabelecida com sucesso!',
    };
  } catch (error: any) {
    return {
      success: false,
      message: `Falha ao conectar: ${error.message || 'Erro desconhecido'}`,
    };
  }
}
```

#### Tarefa 1.2: Atualizar Imports

**Arquivos a atualizar** (20+ arquivos):

1. `users/hooks/useUserRole.ts`
2. `users/hooks/useUserPermissions.ts`
3. `users/hooks/useRoleManagement.ts`
4. `users/services/accessLevelService.ts`
5. `systems/permissions/services/rolePermissionService.ts`
6. `permissions/services/rolePermissionService.ts`
7. `modules/users/services/moduleAccessService.ts`
8. `modules/users/hooks/useUserPermissions.ts`
9. `systems/database/installer/verificationHelpers.ts`
10. `systems/database/installer/useModuleInstallation.ts`
11. `systems/database/installer/useInstallation.ts`
12. `database/installer/verificationHelpers.ts`
13. `database/installer/useModuleInstallation.ts`
14. `documentation/services/wikiService.ts`
15. `debug-control/scripts/services/scriptService.ts`
16. `utils/monitoring.ts`
17. `modules/company-management/components/EditUnitModal.tsx`
18. `modules/company-management/hooks/useCompanyTypes.ts`
19. `modules/company-management/components/EditCompanyModal.tsx`
20. `modules/company-management/components/AddUnitModal.tsx`

**Buscar e substituir**:
```
ANTES: import { supabase } from '@/integrations/supabase/client';
DEPOIS: import { supabase } from '@/core/lib/supabase';
```

**Script PowerShell** (Windows):
```powershell
# Navegar para pasta core
cd D:\github\barao\baron-uni-nexus\src\core

# Substituir em todos os arquivos TypeScript
Get-ChildItem -Recurse -Include *.ts,*.tsx | ForEach-Object {
    $content = Get-Content $_.FullName -Raw
    $newContent = $content -replace "@/integrations/supabase/client", "@/core/lib/supabase"
    if ($content -ne $newContent) {
        Write-Host "Atualizando: $($_.FullName)"
        Set-Content -Path $_.FullName -Value $newContent -NoNewline
    }
}
```

#### Tarefa 1.3: Criar index.ts para exports
**Arquivo**: `src/core/lib/index.ts`

```typescript
/**
 * Core Libraries
 * Bibliotecas e clientes compartilhados do core
 */

export { supabase, testSupabaseConnection } from './supabase';
export type { SupabaseClient } from './supabase';
```

#### Tarefa 1.4: Atualizar core/index.ts
Adicionar export do lib:

```typescript
// ═══════════════════════════════════════════════════════════
// LIBRARIES - Clientes e bibliotecas
// ═══════════════════════════════════════════════════════════

export * from './lib';
```

---

### ✅ FASE 2: Corrigir moduleRegistry.ts (1h)

#### Opção A: Remover do Core (RECOMENDADO)

**Ação**: Mover `systems/module-loader/moduleRegistry.ts` para raiz do projeto

```bash
# Mover arquivo
mv src/core/systems/module-loader/moduleRegistry.ts src/moduleRegistry.ts

# Atualizar imports no projeto principal
# Trocar: @/core/systems/module-loader/moduleRegistry
# Para:   @/moduleRegistry
```

**Atualizar**: `src/core/systems/module-loader/index.ts`
```typescript
// REMOVER: export * from './moduleRegistry';
```

#### Opção B: Tornar Genérico (Alternativa)

**Arquivo**: `systems/module-loader/moduleRegistry.ts`

```typescript
/**
 * Registro de Módulos - Auto-Discovery
 * 
 * Este arquivo usa Vite glob imports para descobrir módulos automaticamente
 */

import { registerModule, initializeModuleSystem } from './moduleLoader';
import type { ModuleConfig } from './types';

/**
 * Descobre e registra módulos automaticamente
 * Procura por arquivos config/index.ts em src/modules/*
 */
export function initializeModules(): void {
  console.log('[ModuleRegistry] 🔍 Descobrindo módulos automaticamente...');
  
  // Inicializar sistema
  initializeModuleSystem();
  
  // Auto-discovery usando Vite glob
  const moduleConfigs = import.meta.glob<{ default: ModuleConfig }>(
    '/src/modules/*/config/index.ts',
    { eager: true }
  );
  
  // Registrar cada módulo encontrado
  Object.entries(moduleConfigs).forEach(([path, module]) => {
    const moduleName = path.split('/')[3]; // Extrai nome da pasta
    console.log(`[ModuleRegistry] ✅ Registrando módulo: ${moduleName}`);
    registerModule(module.default);
  });
  
  console.log('[ModuleRegistry] 🎉 Todos os módulos registrados com sucesso!');
}
```

---

### ✅ FASE 3: Corrigir Imports de UI (15min)

#### Tarefa 3.1: WikiViewer.tsx
**Arquivo**: `documentation/components/WikiViewer.tsx`

```typescript
// ANTES
import { Card } from '@/core/ui/library/card';

// DEPOIS
import { Card } from '@/core/ui/library/card';
```

#### Tarefa 3.2: InstallationPage.tsx
**Arquivo**: `systems/database-config/pages/InstallationPage.tsx`

```typescript
// ANTES
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Badge } from '@/core/ui/library/badge';

// DEPOIS
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/core/ui/library/card';
import { Alert, AlertDescription } from '@/core/ui/library/alert';
import { Badge } from '@/core/ui/library/badge';
```

---

### ✅ FASE 4: Corrigir useUserPermissions.ts (30min)

#### Tarefa 4.1: Trocar Import de Auth
**Arquivo**: `users/hooks/useUserPermissions.ts`

```typescript
// ANTES (linha 8)
import { useAuth } from '@/modules/comercial/vendas/lib/auth/auth/hooks/useAuth';

// DEPOIS
import { useAuth } from '@/core/systems/auth';
```

**Verificar**: Garantir que `@/core/systems/auth` exporta `useAuth` corretamente

**Arquivo**: `systems/auth/index.ts`
```typescript
export { useAuth } from './hooks/useAuth';
export { AuthProvider } from './context/AuthContext';
// ... outros exports
```

---

## 📦 DEPENDÊNCIAS NECESSÁRIAS

### Package.json do Core (Documentar)

Criar arquivo `src/core/DEPENDENCIES.md`:

```markdown
# Dependências do Core

## Obrigatórias (Peer Dependencies)

### Runtime
- `react` ^18.0.0
- `react-dom` ^18.0.0
- `react-router-dom` ^6.0.0
- `@supabase/supabase-js` ^2.0.0
- `@tanstack/react-query` ^5.0.0
- `lucide-react` ^0.263.0
- `sonner` ^1.0.0

### UI/Styling
- `tailwindcss` ^3.0.0
- `class-variance-authority` (para ui/library)
- `clsx` (para className utils)
- `tailwind-merge` (para className utils)

### Markdown (para documentation module)
- `react-markdown` ^9.0.0
- `remark-gfm` ^4.0.0

## Dev Dependencies
- `typescript` ^5.0.0
- `@types/react` ^18.0.0
- `@types/react-dom` ^18.0.0

## Variáveis de Ambiente Necessárias

```env
# Supabase
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-publica
```

## Instalação Rápida

```bash
npm install react react-dom react-router-dom @supabase/supabase-js @tanstack/react-query lucide-react sonner
npm install -D typescript tailwindcss
```
```

---

## 🧪 VALIDAÇÃO E TESTES

### Script de Validação

Criar: `src/core/scripts/validate-portability.ts`

```typescript
/**
 * Script de Validação de Portabilidade
 * Verifica se o core tem dependências externas
 */

import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

const ALLOWED_IMPORTS = [
  /^@\/core\//,                  // Imports internos do core
  /^react$/,                      // React
  /^react-dom$/,                  // React DOM
  /^react-router-dom$/,           // Router
  /^@supabase\/supabase-js$/,    // Supabase
  /^@tanstack\/react-query$/,    // React Query
  /^lucide-react$/,               // Ícones
  /^sonner$/,                     // Toast
  /^react-markdown$/,             // Markdown
  /^remark-gfm$/,                 // Markdown GFM
  /^class-variance-authority$/,  // CVA
  /^clsx$/,                       // clsx
  /^tailwind-merge$/,             // tailwind-merge
];

const FORBIDDEN_PATTERNS = [
  /@\/integrations\//,
  /@\/modules\/(?!.*config\/index\.ts$)/,  // Permitir apenas config/index.ts
  /@\/components\/ui\//,
  /@\/lib\/(?!.*core)/,
];

function getAllTsFiles(dir: string): string[] {
  const files: string[] = [];
  
  const items = readdirSync(dir);
  
  for (const item of items) {
    const fullPath = join(dir, item);
    const stat = statSync(fullPath);
    
    if (stat.isDirectory()) {
      files.push(...getAllTsFiles(fullPath));
    } else if (item.endsWith('.ts') || item.endsWith('.tsx')) {
      files.push(fullPath);
    }
  }
  
  return files;
}

function validateFile(filePath: string): string[] {
  const content = readFileSync(filePath, 'utf-8');
  const errors: string[] = [];
  
  // Regex para encontrar imports
  const importRegex = /import\s+.*\s+from\s+['"]([^'"]+)['"]/g;
  let match;
  
  while ((match = importRegex.exec(content)) !== null) {
    const importPath = match[1];
    
    // Verificar se é import proibido
    for (const forbidden of FORBIDDEN_PATTERNS) {
      if (forbidden.test(importPath)) {
        errors.push(`Import proibido: ${importPath}`);
      }
    }
    
    // Verificar se é import externo não permitido
    if (importPath.startsWith('@/') || importPath.startsWith('../')) {
      const isAllowed = ALLOWED_IMPORTS.some(pattern => pattern.test(importPath));
      
      if (!isAllowed) {
        errors.push(`Import externo suspeito: ${importPath}`);
      }
    }
  }
  
  return errors;
}

// Executar validação
console.log('🔍 Validando portabilidade do core...\n');

const coreDir = join(__dirname, '..');
const files = getAllTsFiles(coreDir);

let totalErrors = 0;
const fileErrors: Record<string, string[]> = {};

for (const file of files) {
  const errors = validateFile(file);
  
  if (errors.length > 0) {
    fileErrors[file] = errors;
    totalErrors += errors.length;
  }
}

// Relatório
if (totalErrors === 0) {
  console.log('✅ Core está 100% portável! Nenhuma dependência externa encontrada.\n');
  process.exit(0);
} else {
  console.log(`❌ Encontrados ${totalErrors} problemas de portabilidade:\n`);
  
  for (const [file, errors] of Object.entries(fileErrors)) {
    console.log(`📄 ${file.replace(coreDir, '')}`);
    for (const error of errors) {
      console.log(`   ⚠️  ${error}`);
    }
    console.log('');
  }
  
  process.exit(1);
}
```

### Executar Validação

```bash
# Compilar e executar
cd src/core
npx tsx scripts/validate-portability.ts
```

---

## 📝 CHECKLIST DE EXECUÇÃO

### Antes de Começar
- [ ] Fazer backup do core (`cp -r src/core src/core.backup`)
- [ ] Commit de tudo que está funcionando
- [ ] Criar branch `feature/core-portability`

### Fase 1: Cliente Supabase
- [ ] Criar `src/core/lib/supabase.ts`
- [ ] Criar `src/core/lib/index.ts`
- [ ] Executar script de substituição de imports
- [ ] Verificar que nenhum arquivo quebrou (TypeScript errors)
- [ ] Testar aplicação localmente
- [ ] Commit: `feat(core): add self-contained supabase client`

### Fase 2: Module Registry
- [ ] **OPÇÃO A**: Mover para raiz do projeto OU
- [ ] **OPÇÃO B**: Implementar auto-discovery
- [ ] Atualizar imports no projeto
- [ ] Testar que módulos carregam corretamente
- [ ] Commit: `refactor(core): remove project-specific module registry`

### Fase 3: UI Imports
- [ ] Atualizar WikiViewer.tsx
- [ ] Atualizar InstallationPage.tsx
- [ ] Verificar TypeScript errors
- [ ] Testar componentes afetados
- [ ] Commit: `fix(core): use internal ui library imports`

### Fase 4: Auth Import
- [ ] Atualizar useUserPermissions.ts
- [ ] Verificar que useAuth está exportado em @/core/systems/auth
- [ ] Testar autenticação funciona
- [ ] Commit: `fix(core): use internal auth system`

### Validação Final
- [ ] Executar script de validação de portabilidade
- [ ] Executar `npm run build`
- [ ] Executar `npm run lint`
- [ ] Testar aplicação completa
- [ ] Criar DEPENDENCIES.md
- [ ] Atualizar README.md com instruções
- [ ] Commit final: `docs(core): update portability documentation`

### Após Conclusão
- [ ] Merge para branch principal
- [ ] Tag de versão: `v1.1.0-portable`
- [ ] Executar nova auditoria
- [ ] Celebrar! 🎉

---

## 🎯 RESULTADO ESPERADO

Após executar todas as tarefas:

✅ Core 100% auto-contido  
✅ Zero dependências externas  
✅ Pode ser copiado para qualquer projeto  
✅ Documentação completa de setup  
✅ Script de validação automática  

**Tempo Real Estimado**: 4-5 horas (com testes)

---

**Criado**: 06/11/2025  
**Versão**: 1.0  
**Próxima Revisão**: Após implementação

