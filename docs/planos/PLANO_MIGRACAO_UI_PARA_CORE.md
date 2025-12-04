# Plano de Migração - src/components/ui/ → src/core/ui/library/

## Situação Atual

### Duplicação Identificada

1. **`src/core/ui/library/`** - ✅ JÁ EXISTE (59 componentes)
   - Versão **customizada** com estilos do projeto
   - Usa `@/core/ui/utils`
   - **2045 imports** já usando `@/core/ui/library/`
   - Estilos: gradientes, rounded-2xl, animações customizadas

2. **`src/components/ui/`** - ❌ DUPLICADO (48 componentes)
   - Versão **padrão** shadcn/ui
   - Usa `@/lib/utils`
   - **768 imports** ainda usando `@/components/ui/`
   - Estilos: padrão shadcn/ui básico

### Diferenças Encontradas

**Exemplo: button.tsx**
- **Core**: Customizado (gradientes, rounded-2xl, animações, estilos do projeto)
- **Components**: Padrão shadcn/ui (rounded-md, estilos básicos)

## Decisão

✅ **Migrar tudo para `@/core/ui/library/`**

**Razões:**
1. Core já tem versão customizada melhor
2. Maioria dos arquivos já usa core (2045 vs 768)
3. Core é portável e auto-contido
4. Alinha com objetivo de auto-contenção
5. Versão do core tem estilos do projeto

## Plano de Execução

### Fase 1: Preparação
1. Verificar se todos os componentes de `components/ui/` existem em `core/ui/library/`
2. Identificar componentes que existem apenas em `components/ui/` (se houver)
3. Verificar compatibilidade de `@/lib/utils` vs `@/core/ui/utils`

### Fase 2: Migração de Imports
1. Substituir todos os imports:
   - `@/components/ui/*` → `@/core/ui/library/*`
2. Atualizar imports internos nos componentes (se necessário)
3. Verificar imports de `@/lib/utils` → `@/core/ui/utils`

### Fase 3: Validação
1. Executar build
2. Testar componentes visuais
3. Verificar que estilos customizados funcionam

### Fase 4: Remoção
1. Remover `src/components/ui/` completamente
2. Remover `src/components/` se estiver vazio
3. Atualizar documentação

## Arquivos a Modificar

### Substituições de Import (768 arquivos)
- Todos os arquivos que importam de `@/components/ui/*`
- Substituir por `@/core/ui/library/*`

### Verificações Necessárias
- Comparar listas de componentes entre core e components
- Verificar se `@/lib/utils` precisa ser migrado para `@/core/ui/utils`

## Riscos e Mitigações

1. **Estilos diferentes**: Core tem estilos customizados
   - ✅ **Mitigação**: Testar visualmente após migração
   - ✅ **Benefício**: Ganhará estilos customizados do projeto

2. **Utils diferentes**: `@/lib/utils` vs `@/core/ui/utils`
   - ✅ **Mitigação**: Verificar compatibilidade antes de migrar

3. **Componentes faltando**: Algum componente pode existir apenas em `components/ui/`
   - ✅ **Mitigação**: Comparar listas antes de remover

## Resultado Esperado

```
src/components/          ❌ REMOVIDO (vazio após migração)
src/core/ui/library/     ✅ ÚNICA fonte de componentes UI
```

Todos os imports usarão `@/core/ui/library/*` e o core será 100% auto-contido.
