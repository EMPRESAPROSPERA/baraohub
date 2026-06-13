## Diagnóstico

O print confirma que a tela de Configurações quebra durante o carregamento do chunk `Configuracoes-...js` com:

```text
Error: supabaseUrl is required
```

Isso acontece quando algum arquivo cria um cliente Supabase diretamente com:

```ts
createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)
```

Se essas variáveis vierem vazias no build/preview/produção, o `createClient` lança erro imediatamente no import do arquivo e a página inteira cai no `ErrorBoundary`.

## O que encontrei

A correção anterior em `SelectWorkflowDropdown.tsx` está correta, mas ainda existem outros pontos com o mesmo padrão inseguro:

1. `src/modules/plataforma/configuracoes/_base/pages/LogicBuilderPage.tsx`
   - É importado diretamente por `Configuracoes.tsx`.
   - Executa `createClient(...)` no topo do arquivo.
   - Mesmo que a aba “fluxos” só apareça para superadmin, o import já acontece ao abrir Configurações.
   - Esse é o candidato principal para o erro atual.

2. `src/services/WorkflowTranslatorService.ts`
   - Também cria Supabase no topo do arquivo.
   - É usado por `ActionButton` do visual builder.
   - Pode causar o mesmo erro quando algum componente do visual builder for carregado.

## Correção proposta

Aplicar uma correção cirúrgica apenas nesses pontos:

1. Em `LogicBuilderPage.tsx`:
   - Remover `createClient` e as variáveis `VITE_SUPABASE_*` locais.
   - Importar o singleton com fallback:

```ts
import { supabase } from '@/core/lib/supabase';
```

2. Em `WorkflowTranslatorService.ts`:
   - Fazer a mesma troca para usar `@/core/lib/supabase`.

## Escopo preservado

Não vou alterar:

- Móveis ou Madeiras como fluxo de negócio.
- Banco, RLS, migrations ou permissões.
- AuthContext, rotas, layout, menus ou tela de Configurações.
- Regras de empresa, `effectiveCompanyId`, cache ou DML.
- Atendimento, Marketing, CRM ou módulos congelados.

A mudança é somente substituir clientes Supabase locais sem fallback pelo singleton já existente e compatível.

## Validação esperada

Depois da implementação, o erro `supabaseUrl is required` não deve mais ocorrer ao clicar em Configurações, porque o chunk não terá mais `createClient` direto com env vazia nesses arquivos carregados pela página.