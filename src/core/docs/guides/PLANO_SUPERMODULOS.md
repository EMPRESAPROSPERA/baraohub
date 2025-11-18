# 📋 PLANO DE REORGANIZAÇÃO EM SUPERMÓDULOS

**Data:** 2025-01-XX  
**Objetivo:** Agrupar módulos em supermódulos seguindo a estrutura do Dashboard

---

## 🎯 ESTRUTURA DO DASHBOARD

Baseado em `src/modules/dashboard/pages/Dashboard.tsx`, os módulos estão organizados assim:

1. **Gestão Interna** (`gestao-interna`)
2. **Marketing** (`marketing`)
3. **Comercial** (`comercial`) - ✅ Já é supermódulo
4. **Produção** (`producao`)
5. **Logística** (`logistica`)
6. **Recursos Humanos** (`rh`)
7. **Estoque** (`estoque`)
8. **Fornecedores** (`fornecedores`)
9. **Financeiro** (`financeiro`)
10. **Precificação** (`precificacao`) - Admin only
11. **Precificação Móveis** (`precificacao-moveis`) - Admin only

---

## 📊 MAPEAMENTO ATUAL → SUPERMÓDULOS

### ✅ **JÁ É SUPERMÓDULO:**

**Comercial** (`src/modules/comercial/`)
- ✅ CRM (`crm/`)
- ✅ Atendimento (`atendimento/`)
- ✅ Vendas (`vendas/`)
- ✅ Disparo (`disparo/`)
- ✅ Indicadores (`indicadores/`)
- ✅ Shared (`shared/`)

### 🔄 **PRECISAM SER REORGANIZADOS:**

**1. Gestão Interna** (`gestao-interna`)
- Atual: Módulo simples
- Deve: Permanecer como módulo simples (não tem submódulos no dashboard)

**2. Marketing** (`marketing`)
- Atual: Módulo simples
- Deve: Permanecer como módulo simples (não tem submódulos no dashboard)

**3. Produção** (`producao`)
- Atual: Módulo simples
- Deve: Permanecer como módulo simples (não tem submódulos no dashboard)

**4. Logística** (`logistica`)
- Atual: Módulo simples
- Deve: Permanecer como módulo simples (não tem submódulos no dashboard)

**5. Recursos Humanos** (`rh`)
- Atual: Módulo simples
- Deve: Permanecer como módulo simples (não tem submódulos no dashboard)

**6. Estoque** (`estoque`)
- Atual: Módulo simples
- Deve: Permanecer como módulo simples (não tem submódulos no dashboard)

**7. Fornecedores** (`fornecedores`)
- Atual: Módulo simples
- Deve: Permanecer como módulo simples (não tem submódulos no dashboard)

**8. Financeiro** (`financeiro`)
- Atual: Módulo simples
- Deve: Permanecer como módulo simples (não tem submódulos no dashboard)

**9. Precificação** (`precificacao`)
- Atual: Módulo simples
- Deve: Permanecer como módulo simples (admin only)

**10. Precificação Móveis** (`precificacao-moveis`)
- Atual: Módulo simples
- Deve: Permanecer como módulo simples (admin only)

---

## 🔍 ANÁLISE DETALHADA

### **Módulos que PODEM ter submódulos (baseado no dashboard):**

**Comercial** (já tem):
- CRM
- Atendimento
- Vendas
- Disparo
- Indicadores

**Marketing** (pode ter):
- Google Ads
- Meta Ads
- Analytics
- Landing Pages

**Financeiro** (pode ter):
- Fluxo de Caixa
- Contas a Pagar
- Contas a Receber
- DRE

**RH** (pode ter):
- Funcionários
- Ponto
- Folha
- Treinamentos

**Produção** (pode ter):
- Controle de Produção
- Qualidade
- Cronograma
- Recursos

**Logística** (pode ter):
- Rotas
- Rastreamento
- Frota
- Custos

**Estoque** (pode ter):
- Inventário
- Alertas
- Movimentações
- Relatórios

**Fornecedores** (pode ter):
- Cadastro
- Cotações
- Pedidos
- Avaliação

**Gestão Interna** (pode ter):
- Reuniões
- Atas
- Plano de Ação
- Relatórios IA

---

## ✅ DECISÃO: ESTRUTURA FINAL

### **Opção 1: Manter como está (módulos simples)**
- ✅ Mais simples
- ✅ Menos refatoração
- ❌ Não segue padrão do Comercial

### **Opção 2: Criar supermódulos para todos**
- ✅ Consistência total
- ✅ Facilita expansão futura
- ❌ Mais trabalho de refatoração

### **Opção 3: Criar supermódulos apenas quando necessário**
- ✅ Balanceado
- ✅ Segue padrão do Comercial
- ✅ Facilita expansão futura

**RECOMENDAÇÃO:** Opção 3 - Criar estrutura de supermódulos para módulos que já têm ou podem ter submódulos no futuro.

---

## 📋 PLANO DE IMPLEMENTAÇÃO

### **FASE 1: Módulos que DEVEM ser supermódulos**

**1. Marketing** → Criar estrutura de supermódulo
```
src/modules/marketing/
├── config/              # Config do supermódulo
├── google-ads/          # Submódulo Google Ads
├── meta-ads/            # Submódulo Meta Ads
├── analytics/            # Submódulo Analytics
├── landing-pages/        # Submódulo Landing Pages
└── shared/              # Recursos compartilhados
```

**2. Financeiro** → Criar estrutura de supermódulo
```
src/modules/financeiro/
├── config/              # Config do supermódulo
├── fluxo-caixa/         # Submódulo Fluxo de Caixa
├── contas-pagar/        # Submódulo Contas a Pagar
├── contas-receber/      # Submódulo Contas a Receber
├── dre/                 # Submódulo DRE
└── shared/              # Recursos compartilhados
```

**3. RH** → Criar estrutura de supermódulo
```
src/modules/rh/
├── config/              # Config do supermódulo
├── funcionarios/         # Submódulo Funcionários
├── ponto/               # Submódulo Ponto
├── folha/               # Submódulo Folha
├── treinamentos/        # Submódulo Treinamentos
└── shared/              # Recursos compartilhados
```

**4. Produção** → Criar estrutura de supermódulo
```
src/modules/producao/
├── config/              # Config do supermódulo
├── controle/            # Submódulo Controle de Produção
├── qualidade/           # Submódulo Qualidade
├── cronograma/          # Submódulo Cronograma
├── recursos/            # Submódulo Recursos
└── shared/              # Recursos compartilhados
```

**5. Logística** → Criar estrutura de supermódulo
```
src/modules/logistica/
├── config/              # Config do supermódulo
├── rotas/               # Submódulo Rotas
├── rastreamento/        # Submódulo Rastreamento
├── frota/               # Submódulo Frota
├── custos/              # Submódulo Custos
└── shared/              # Recursos compartilhados
```

**6. Estoque** → Criar estrutura de supermódulo
```
src/modules/estoque/
├── config/              # Config do supermódulo
├── inventario/          # Submódulo Inventário
├── alertas/            # Submódulo Alertas
├── movimentacoes/       # Submódulo Movimentações
├── relatorios/          # Submódulo Relatórios
└── shared/              # Recursos compartilhados
```

**7. Fornecedores** → Criar estrutura de supermódulo
```
src/modules/fornecedores/
├── config/              # Config do supermódulo
├── cadastro/            # Submódulo Cadastro
├── cotacoes/            # Submódulo Cotações
├── pedidos/             # Submódulo Pedidos
├── avaliacao/           # Submódulo Avaliação
└── shared/              # Recursos compartilhados
```

**8. Gestão Interna** → Criar estrutura de supermódulo
```
src/modules/gestao-interna/
├── config/              # Config do supermódulo
├── reunioes/            # Submódulo Reuniões
├── atas/                # Submódulo Atas
├── plano-acao/          # Submódulo Plano de Ação
├── relatorios-ia/       # Submódulo Relatórios IA
└── shared/              # Recursos compartilhados
```

### **FASE 2: Módulos que PERMANECEM simples**

- **Precificação** (`precificacao`) - Admin only, módulo simples
- **Precificação Móveis** (`precificacao-moveis`) - Admin only, módulo simples
- **Dashboard** (`dashboard`) - Módulo core, permanece simples
- **Configurações** (`configuracoes`) - Módulo core, permanece simples
- **Sistema** (`sistema`) - Módulo core, permanece simples
- **Integrações** (`integracoes`) - Módulo core, permanece simples
- **Relatórios** (`relatorios`) - Módulo core, permanece simples

---

## 🎯 ESTRUTURA FINAL PROPOSTA

```
src/modules/
├── comercial/              ✅ Supermódulo (já existe)
│   ├── config/
│   ├── crm/
│   ├── atendimento/
│   ├── vendas/
│   ├── disparo/
│   ├── indicadores/
│   └── shared/
│
├── marketing/              🔄 → Supermódulo
│   ├── config/
│   ├── google-ads/
│   ├── meta-ads/
│   ├── analytics/
│   ├── landing-pages/
│   └── shared/
│
├── financeiro/             🔄 → Supermódulo
│   ├── config/
│   ├── fluxo-caixa/
│   ├── contas-pagar/
│   ├── contas-receber/
│   ├── dre/
│   └── shared/
│
├── rh/                     🔄 → Supermódulo
│   ├── config/
│   ├── funcionarios/
│   ├── ponto/
│   ├── folha/
│   ├── treinamentos/
│   └── shared/
│
├── producao/               🔄 → Supermódulo
│   ├── config/
│   ├── controle/
│   ├── qualidade/
│   ├── cronograma/
│   ├── recursos/
│   └── shared/
│
├── logistica/              🔄 → Supermódulo
│   ├── config/
│   ├── rotas/
│   ├── rastreamento/
│   ├── frota/
│   ├── custos/
│   └── shared/
│
├── estoque/                🔄 → Supermódulo
│   ├── config/
│   ├── inventario/
│   ├── alertas/
│   ├── movimentacoes/
│   ├── relatorios/
│   └── shared/
│
├── fornecedores/           🔄 → Supermódulo
│   ├── config/
│   ├── cadastro/
│   ├── cotacoes/
│   ├── pedidos/
│   ├── avaliacao/
│   └── shared/
│
├── gestao-interna/         🔄 → Supermódulo
│   ├── config/
│   ├── reunioes/
│   ├── atas/
│   ├── plano-acao/
│   ├── relatorios-ia/
│   └── shared/
│
├── precificacao/           ✅ Módulo simples (admin only)
├── precificacao-moveis/    ✅ Módulo simples (admin only)
├── dashboard/              ✅ Módulo simples (core)
├── configuracoes/         ✅ Módulo simples (core)
├── sistema/                ✅ Módulo simples (core)
├── integracoes/            ✅ Módulo simples (core)
└── relatorios/             ✅ Módulo simples (core)
```

---

## 📝 PASSOS DE IMPLEMENTAÇÃO

### **Para cada módulo que será supermódulo:**

1. ✅ Criar estrutura de pastas:
   - `config/` (já existe)
   - `shared/` (novo)
   - Submódulos (novos)

2. ✅ Mover conteúdo atual para submódulo principal:
   - `pages/` → `{submodulo-principal}/pages/`
   - `components/` → `{submodulo-principal}/components/` ou `shared/components/`
   - `hooks/` → `{submodulo-principal}/hooks/` ou `shared/hooks/`
   - `services/` → `{submodulo-principal}/services/` ou `shared/services/`

3. ✅ Atualizar `config/module.config.ts`:
   - Adicionar `database.submodules`
   - Definir rotas para cada submódulo
   - Atualizar menu para incluir submódulos

4. ✅ Criar `config/database.config.ts`:
   - Agrupar migrations dos submódulos
   - Definir tabelas do supermódulo

5. ✅ Atualizar imports:
   - Atualizar todos os imports para refletir nova estrutura
   - Usar `@/modules/{supermodulo}/{submodulo}/...`

---

## 🎯 PRÓXIMOS PASSOS

1. ✅ Criar estrutura de pastas para cada supermódulo
2. ✅ Mover conteúdo atual para submódulos
3. ✅ Criar configurações de supermódulo
4. ✅ Atualizar imports
5. ✅ Testar instalação e funcionamento

---

**Fim do Plano**





