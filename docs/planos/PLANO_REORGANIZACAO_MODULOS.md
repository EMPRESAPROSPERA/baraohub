# PLANO DE REORGANIZAÇÃO FÍSICA DOS MÓDULOS

## 📋 RESUMO EXECUTIVO

Reorganizar a estrutura física de `src/modules/` para refletir a hierarquia do menu lateral:

**Sistemas de Gestão → Áreas → Módulos**

## 🎯 ESTRUTURA DESEJADA

```
src/modules/
├── crm/                           # Sistema CRM
│   ├── comercial/                 # Área Comercial (super módulo)
│   │   ├── crm/                   # Módulo CRM
│   │   ├── atendimento/           # Módulo Atendimento
│   │   ├── vendas/                # Módulo Vendas
│   │   ├── disparo/               # Módulo Disparo
│   │   └── indicadores/           # Módulo Indicadores
│   └── pos-venda/                 # Área Pós-venda
│
├── erp/                           # Sistema ERP
│   ├── financeiro/                # Área Financeiro
│   ├── producao/                  # Área Produção
│   ├── estoque/                   # Área Estoque
│   ├── logistica/                 # Área Logística
│   └── fornecedores/              # Área Fornecedores
│
├── hr/                            # Sistema HR
│   └── rh/                        # Área RH
│
├── marketing/                     # Sistema Marketing
│   └── marketing/                 # Área Marketing
│
├── gestao/                        # Sistema Gestão
│   ├── gestao-interna/            # Área Gestão Interna
│   ├── planejamento/              # Área Planejamento
│   └── gestao/                    # Área Gestão
│
├── precificacao/                  # Sistema Precificação
│   ├── precificacao-madeiras/     # Área Precificação Madeiras
│   └── precificacao-moveis/       # Área Precificação Móveis
│
├── parcerias/                     # Sistema Parcerias
│   ├── parceiros/                 # Área Parceiros
│   └── indicacoes/                # Área Indicações
│
└── sistema/                       # Sistema Sistema (Core)
    ├── dashboard/                 # Área Dashboard
    ├── configuracoes/             # Área Configurações
    ├── sistema/                    # Área Sistema
    ├── integracoes/                # Área Integrações
    └── relatorios/                 # Área Relatórios
```

## 📝 MAPEAMENTO DE MOVIMENTAÇÕES

### Sistema CRM
- `comercial/` → `crm/comercial/` ✅ (já tem estrutura de supermódulo)
- `pos-venda/` → `crm/pos-venda/`

### Sistema ERP
- `financeiro/` → `erp/financeiro/`
- `producao/` → `erp/producao/`
- `estoque/` → `erp/estoque/`
- `logistica/` → `erp/logistica/`
- `fornecedores/` → `erp/fornecedores/`

### Sistema HR
- `rh/` → `hr/rh/`

### Sistema Marketing
- `marketing/` → `marketing/marketing/` (ou manter como raiz se área = sistema)

### Sistema Gestão
- `gestao-interna/` → `gestao/gestao-interna/`
- `planejamento/` → `gestao/planejamento/`
- `gestao/` → `gestao/gestao/` (ou manter como raiz)

### Sistema Precificação
- `precificacao/` → `precificacao/precificacao-madeiras/`
- `precificacao-moveis/` → `precificacao/precificacao-moveis/`

### Sistema Parcerias
- `parceiros/` → `parcerias/parceiros/`
- `indicacoes/` → `parcerias/indicacoes/`

### Sistema Sistema (Core)
- `dashboard/` → `sistema/dashboard/`
- `configuracoes/` → `sistema/configuracoes/`
- `sistema/` → `sistema/sistema/` (ou manter como raiz)
- `integracoes/` → `sistema/integracoes/`
- `relatorios/` → `sistema/relatorios/`

## 🔧 ALTERAÇÕES NECESSÁRIAS

### 1. Auto-Discovery (registerModules.ts)

**ANTES:**
```typescript
const moduleConfigs = import.meta.glob<{ default: any }>(
  [
    '/src/modules/*/config/module.config.ts',
    '/src/modules/*/*/config/module.config.ts'
  ],
  { eager: true }
);
```

**DEPOIS:**
```typescript
const moduleConfigs = import.meta.glob<{ default: any }>(
  [
    '/src/modules/**/config/module.config.ts'  // Busca recursiva
  ],
  { eager: true }
);
```

### 2. Imports que precisam ser atualizados

Todos os imports que referenciam módulos precisarão ser atualizados:

```typescript
// ANTES
import { X } from '@/modules/comercial/crm';
import { Y } from '@/modules/financeiro';
import { Z } from '@/modules/rh';

// DEPOIS
import { X } from '@/modules/crm/comercial/crm';
import { Y } from '@/modules/erp/financeiro';
import { Z } from '@/modules/hr/rh';
```

### 3. Path Aliases (se necessário)

Verificar se `tsconfig.json` e `vite.config.ts` precisam de ajustes nos path aliases.

## 📋 CHECKLIST DE EXECUÇÃO

### Fase 1: Preparação
- [ ] Criar backup do projeto
- [ ] Verificar todos os imports que precisam ser atualizados
- [ ] Criar script de migração de imports
- [ ] Atualizar auto-discovery para busca recursiva

### Fase 2: Criar Estrutura
- [ ] Criar `src/modules/crm/`
- [ ] Criar `src/modules/erp/`
- [ ] Criar `src/modules/hr/`
- [ ] Criar `src/modules/marketing/`
- [ ] Criar `src/modules/gestao/`
- [ ] Criar `src/modules/precificacao/`
- [ ] Criar `src/modules/parcerias/`
- [ ] Criar `src/modules/sistema/`

### Fase 3: Mover Módulos
- [ ] `comercial/` → `crm/comercial/`
- [ ] `pos-venda/` → `crm/pos-venda/`
- [ ] `financeiro/` → `erp/financeiro/`
- [ ] `producao/` → `erp/producao/`
- [ ] `estoque/` → `erp/estoque/`
- [ ] `logistica/` → `erp/logistica/`
- [ ] `fornecedores/` → `erp/fornecedores/`
- [ ] `rh/` → `hr/rh/`
- [ ] `marketing/` → `marketing/marketing/` (ou manter)
- [ ] `gestao-interna/` → `gestao/gestao-interna/`
- [ ] `planejamento/` → `gestao/planejamento/`
- [ ] `gestao/` → `gestao/gestao/` (ou manter)
- [ ] `precificacao/` → `precificacao/precificacao-madeiras/`
- [ ] `precificacao-moveis/` → `precificacao/precificacao-moveis/`
- [ ] `parceiros/` → `parcerias/parceiros/`
- [ ] `indicacoes/` → `parcerias/indicacoes/`
- [ ] `dashboard/` → `sistema/dashboard/`
- [ ] `configuracoes/` → `sistema/configuracoes/`
- [ ] `sistema/` → `sistema/sistema/` (ou manter)
- [ ] `integracoes/` → `sistema/integracoes/`
- [ ] `relatorios/` → `sistema/relatorios/`

### Fase 4: Atualizar Código
- [ ] Atualizar auto-discovery em `registerModules.ts`
- [ ] Atualizar todos os imports em todos os arquivos
- [ ] Atualizar `src/modules/index.ts`
- [ ] Verificar rotas nos `module.config.ts`
- [ ] Verificar paths de assets

### Fase 5: Validação
- [ ] Build do projeto (`npm run build`)
- [ ] Testes (`npm test`)
- [ ] Verificar que todos os módulos são descobertos
- [ ] Verificar que o menu lateral funciona corretamente
- [ ] Verificar que as rotas funcionam

## ⚠️ OBSERVAÇÕES IMPORTANTES

1. **Git**: Usar `git mv` para preservar histórico quando possível
2. **Módulo Comercial**: Já tem estrutura de supermódulo - manter estrutura interna
3. **Backup**: Fazer backup antes de iniciar
4. **Testes**: Testar após cada fase
5. **Imports**: Usar busca e substituição para atualizar imports

## 🚀 PRÓXIMOS PASSOS

1. Revisar e aprovar este plano
2. Criar script de migração automatizado
3. Executar migração em branch separada
4. Testar completamente antes de merge
