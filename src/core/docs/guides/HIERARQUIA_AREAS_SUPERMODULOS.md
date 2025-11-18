# 🏗️ HIERARQUIA DE MÓDULOS: ÁREAS → SUPERMÓDULOS → SUBMÓDULOS

**Data:** 2025-01-XX  
**Objetivo:** Definir hierarquia clara e separação em ERP, CRM, etc.

---

## 🎯 CONCEITOS

### **1. ÁREAS (Nível 1 - Mais Alto)**

**Áreas** são os grandes domínios funcionais do sistema, equivalentes a sistemas completos (ERP, CRM, etc.).

**Exemplos:**
- **CRM** (Customer Relationship Management)
- **ERP** (Enterprise Resource Planning)
- **HR** (Human Resources)
- **Marketing**
- **Finance**

**Características:**
- ✅ Agrupam múltiplos supermódulos relacionados
- ✅ Podem ser instalados/desinstalados independentemente
- ✅ Têm escopo de dados próprio
- ✅ Podem ter configurações globais

---

### **2. SUPERMÓDULOS (Nível 2 - Intermediário)**

**Supermódulos** são agrupamentos funcionais dentro de uma área, equivalentes a "áreas funcionais" do dashboard.

**Exemplos dentro de CRM:**
- **Comercial** (agrupa CRM, Atendimento, Vendas, Disparo, Indicadores)
- **Pós-venda** (agrupa NPS, Suporte, Garantias)

**Exemplos dentro de ERP:**
- **Financeiro** (agrupa Fluxo de Caixa, Contas a Pagar, Contas a Receber, DRE)
- **Produção** (agrupa Controle, Qualidade, Cronograma, Recursos)
- **Estoque** (agrupa Inventário, Alertas, Movimentações, Relatórios)
- **Logística** (agrupa Rotas, Rastreamento, Frota, Custos)
- **Fornecedores** (agrupa Cadastro, Cotações, Pedidos, Avaliação)

**Características:**
- ✅ Agrupam múltiplos submódulos relacionados
- ✅ Têm página principal com tabs/navegação
- ✅ Compartilham recursos (`shared/`)
- ✅ Podem ter migrations agrupadas

---

### **3. SUBMÓDULOS (Nível 3 - Mais Baixo)**

**Submódulos** são funcionalidades específicas dentro de um supermódulo.

**Exemplos dentro de Comercial:**
- **CRM** (Gestão de funis e negócios)
- **Atendimento** (Chat e conversas)
- **Vendas** (Orçamentos e propostas)
- **Disparo** (Envio em massa)
- **Indicadores** (Métricas e KPIs)

**Características:**
- ✅ Funcionalidade específica e auto-contida
- ✅ Tem suas próprias páginas, componentes, hooks
- ✅ Pode ter migrations próprias
- ✅ Pode ser usado independentemente dentro do supermódulo

---

## 📊 MAPEAMENTO: ÁREAS → SUPERMÓDULOS → SUBMÓDULOS

### **ÁREA: CRM (Customer Relationship Management)**

```
CRM/
├── Comercial/                    ← Supermódulo
│   ├── CRM/                      ← Submódulo
│   ├── Atendimento/              ← Submódulo
│   ├── Vendas/                   ← Submódulo
│   ├── Disparo/                  ← Submódulo
│   ├── Indicadores/              ← Submódulo
│   └── shared/                   ← Recursos compartilhados
│
└── Pós-venda/                    ← Supermódulo
    ├── NPS/                      ← Submódulo
    ├── Suporte/                  ← Submódulo
    ├── Garantias/                ← Submódulo
    └── shared/                   ← Recursos compartilhados
```

**Tabelas:** `mod_comercial_*`, `mod_pos_venda_*`

---

### **ÁREA: ERP (Enterprise Resource Planning)**

```
ERP/
├── Financeiro/                   ← Supermódulo
│   ├── FluxoCaixa/              ← Submódulo
│   ├── ContasPagar/             ← Submódulo
│   ├── ContasReceber/           ← Submódulo
│   ├── DRE/                      ← Submódulo
│   └── shared/                   ← Recursos compartilhados
│
├── Produção/                     ← Supermódulo
│   ├── Controle/                 ← Submódulo
│   ├── Qualidade/                ← Submódulo
│   ├── Cronograma/               ← Submódulo
│   ├── Recursos/                 ← Submódulo
│   └── shared/                   ← Recursos compartilhados
│
├── Estoque/                      ← Supermódulo
│   ├── Inventario/               ← Submódulo
│   ├── Alertas/                  ← Submódulo
│   ├── Movimentacoes/            ← Submódulo
│   ├── Relatorios/               ← Submódulo
│   └── shared/                   ← Recursos compartilhados
│
├── Logística/                    ← Supermódulo
│   ├── Rotas/                    ← Submódulo
│   ├── Rastreamento/             ← Submódulo
│   ├── Frota/                    ← Submódulo
│   ├── Custos/                   ← Submódulo
│   └── shared/                   ← Recursos compartilhados
│
└── Fornecedores/                 ← Supermódulo
    ├── Cadastro/                 ← Submódulo
    ├── Cotacoes/                 ← Submódulo
    ├── Pedidos/                  ← Submódulo
    ├── Avaliacao/                ← Submódulo
    └── shared/                   ← Recursos compartilhados
```

**Tabelas:** `mod_financeiro_*`, `mod_producao_*`, `mod_estoque_*`, `mod_logistica_*`, `mod_compras_*`

---

### **ÁREA: HR (Human Resources)**

```
HR/
└── RH/                           ← Supermódulo
    ├── Funcionarios/             ← Submódulo
    ├── Ponto/                    ← Submódulo
    ├── Folha/                    ← Submódulo
    ├── Treinamentos/             ← Submódulo
    └── shared/                   ← Recursos compartilhados
```

**Tabelas:** `mod_rh_*`

---

### **ÁREA: Marketing**

```
Marketing/
└── Marketing/                    ← Supermódulo
    ├── GoogleAds/                ← Submódulo
    ├── MetaAds/                  ← Submódulo
    ├── Analytics/                ← Submódulo
    ├── LandingPages/             ← Submódulo
    └── shared/                   ← Recursos compartilhados
```

**Tabelas:** `mod_marketing_*`

---

### **ÁREA: Gestão**

```
Gestao/
├── GestaoInterna/               ← Supermódulo
│   ├── Reunioes/                 ← Submódulo
│   ├── Atas/                     ← Submódulo
│   ├── PlanoAcao/                ← Submódulo
│   ├── RelatoriosIA/             ← Submódulo
│   └── shared/                   ← Recursos compartilhados
│
└── Planejamento/                 ← Supermódulo
    ├── Orcamento/                ← Submódulo
    ├── OKRs/                     ← Submódulo
    └── shared/                   ← Recursos compartilhados
```

**Tabelas:** `mod_gestao_*`, `mod_planejamento_*`

---

### **ÁREA: Sistema (Core/Infrastructure)**

```
Sistema/
├── Dashboard/                    ← Módulo simples
├── Configuracoes/               ← Módulo simples
├── Sistema/                      ← Módulo simples
├── Integracoes/                  ← Módulo simples
└── Relatorios/                   ← Módulo simples
```

**Tabelas:** `core_*`, `core_hub_*`

---

## 🗂️ ESTRUTURA DE PASTAS PROPOSTA

### **Opção 1: Por Área (Recomendada)**

```
src/modules/
├── areas/                        ← Novo: Agrupamento por área
│   ├── crm/                     ← Área CRM
│   │   ├── comercial/           ← Supermódulo Comercial
│   │   │   ├── config/
│   │   │   ├── crm/            ← Submódulo CRM
│   │   │   ├── atendimento/    ← Submódulo Atendimento
│   │   │   ├── vendas/         ← Submódulo Vendas
│   │   │   ├── disparo/        ← Submódulo Disparo
│   │   │   ├── indicadores/    ← Submódulo Indicadores
│   │   │   └── shared/
│   │   │
│   │   └── pos-venda/          ← Supermódulo Pós-venda
│   │       ├── config/
│   │       ├── nps/
│   │       ├── suporte/
│   │       └── shared/
│   │
│   ├── erp/                    ← Área ERP
│   │   ├── financeiro/         ← Supermódulo Financeiro
│   │   ├── producao/           ← Supermódulo Produção
│   │   ├── estoque/            ← Supermódulo Estoque
│   │   ├── logistica/          ← Supermódulo Logística
│   │   └── fornecedores/       ← Supermódulo Fornecedores
│   │
│   ├── hr/                     ← Área HR
│   │   └── rh/                 ← Supermódulo RH
│   │
│   ├── marketing/              ← Área Marketing
│   │   └── marketing/          ← Supermódulo Marketing
│   │
│   └── gestao/                 ← Área Gestão
│       ├── gestao-interna/     ← Supermódulo Gestão Interna
│       └── planejamento/       ← Supermódulo Planejamento
│
└── sistema/                    ← Área Sistema (Core)
    ├── dashboard/
    ├── configuracoes/
    ├── sistema/
    ├── integracoes/
    └── relatorios/
```

**Vantagens:**
- ✅ Separação clara por domínio de negócio
- ✅ Facilita instalação/desinstalação de áreas completas
- ✅ Alinha com conceitos de ERP, CRM, etc.

**Desvantagens:**
- ❌ Requer refatoração significativa
- ❌ Imports precisam ser atualizados

---

### **Opção 2: Manter Estrutura Atual + Metadados (Mais Prático)**

```
src/modules/
├── comercial/                  ← Supermódulo (área: CRM)
├── financeiro/                 ← Supermódulo (área: ERP)
├── producao/                   ← Supermódulo (área: ERP)
├── estoque/                    ← Supermódulo (área: ERP)
├── logistica/                  ← Supermódulo (área: ERP)
├── fornecedores/                ← Supermódulo (área: ERP)
├── rh/                         ← Supermódulo (área: HR)
├── marketing/                  ← Supermódulo (área: Marketing)
├── gestao-interna/             ← Supermódulo (área: Gestão)
└── ...
```

**Adicionar metadados em `module.config.ts`:**

```typescript
export const comercialModuleConfig: ModuleConfig = {
  id: 'comercial',
  name: 'Comercial',
  area: 'crm',                    // ← NOVO: Área funcional
  supermodule: true,              // ← NOVO: É supermódulo?
  submodules: ['crm', 'atendimento', 'vendas', 'disparo', 'indicadores'],
  // ...
};
```

**Vantagens:**
- ✅ Não requer refatoração de pastas
- ✅ Metadados permitem agrupamento lógico
- ✅ Dashboard pode agrupar por área

**Desvantagens:**
- ❌ Estrutura física não reflete hierarquia lógica

---

## 🎯 RECOMENDAÇÃO: OPÇÃO 2 + MELHORIAS

### **1. Adicionar Metadados de Área**

```typescript
// src/core/systems/module-loader/types.ts

export interface ModuleConfig {
  id: string;
  name: string;
  version: string;
  description?: string;
  
  // NOVO: Metadados de área
  area?: 'crm' | 'erp' | 'hr' | 'marketing' | 'gestao' | 'sistema';
  supermodule?: boolean;  // Se é supermódulo (agrupa submódulos)
  submodules?: string[];  // IDs dos submódulos (se supermódulo)
  parentArea?: string;    // Área pai (se submódulo)
  
  // ... resto da config
}
```

### **2. Criar Agrupamento Lógico no Dashboard**

```typescript
// src/modules/dashboard/hooks/useDashboardData.ts

const areas = {
  crm: {
    name: 'CRM',
    supermodules: ['comercial', 'pos-venda'],
    icon: Users
  },
  erp: {
    name: 'ERP',
    supermodules: ['financeiro', 'producao', 'estoque', 'logistica', 'fornecedores'],
    icon: Factory
  },
  hr: {
    name: 'Recursos Humanos',
    supermodules: ['rh'],
    icon: UserCheck
  },
  marketing: {
    name: 'Marketing',
    supermodules: ['marketing'],
    icon: TrendingUp
  },
  gestao: {
    name: 'Gestão',
    supermodules: ['gestao-interna', 'planejamento'],
    icon: Calendar
  }
};
```

### **3. Atualizar Nomenclatura de Tabelas**

Manter padrão atual: `mod_[area]_[module]_[entity]`

**Exemplos:**
- `mod_comercial_crm_funnels` → Área: comercial, Módulo: crm
- `mod_financeiro_core_cash_entries` → Área: financeiro, Módulo: core
- `mod_rh_selecao_candidates` → Área: rh, Módulo: selecao

---

## 📋 MAPEAMENTO COMPLETO: ÁREAS → SUPERMÓDULOS

| Área | Supermódulo | Submódulos | Tabelas |
|------|-------------|------------|---------|
| **CRM** | Comercial | CRM, Atendimento, Vendas, Disparo, Indicadores | `mod_comercial_*` |
| **CRM** | Pós-venda | NPS, Suporte, Garantias | `mod_pos_venda_*` |
| **ERP** | Financeiro | FluxoCaixa, ContasPagar, ContasReceber, DRE | `mod_financeiro_*` |
| **ERP** | Produção | Controle, Qualidade, Cronograma, Recursos | `mod_producao_*` |
| **ERP** | Estoque | Inventario, Alertas, Movimentacoes, Relatorios | `mod_estoque_*` |
| **ERP** | Logística | Rotas, Rastreamento, Frota, Custos | `mod_logistica_*` |
| **ERP** | Fornecedores | Cadastro, Cotacoes, Pedidos, Avaliacao | `mod_compras_*` |
| **HR** | RH | Funcionarios, Ponto, Folha, Treinamentos | `mod_rh_*` |
| **Marketing** | Marketing | GoogleAds, MetaAds, Analytics, LandingPages | `mod_marketing_*` |
| **Gestão** | Gestão Interna | Reunioes, Atas, PlanoAcao, RelatoriosIA | `mod_gestao_*` |
| **Gestão** | Planejamento | Orcamento, OKRs | `mod_planejamento_*` |
| **Sistema** | Dashboard | - | `core_*` |
| **Sistema** | Configurações | - | `core_*` |
| **Sistema** | Sistema | - | `core_*` |
| **Sistema** | Integrações | - | `core_*` |
| **Sistema** | Relatórios | - | `core_*` |

---

## ✅ CONCLUSÃO

**Sim, supermódulos podem ser considerados "áreas" funcionais!**

**Hierarquia proposta:**
1. **Área** (ERP, CRM, HR, etc.) → Agrupamento lógico de supermódulos
2. **Supermódulo** (Comercial, Financeiro, etc.) → Agrupamento funcional de submódulos
3. **Submódulo** (CRM, Atendimento, etc.) → Funcionalidade específica

**Implementação recomendada:**
- ✅ Manter estrutura física atual
- ✅ Adicionar metadados de área em `module.config.ts`
- ✅ Agrupar logicamente no dashboard por área
- ✅ Manter nomenclatura de tabelas atual (`mod_[area]_[module]_[entity]`)

---

**Fim do Documento**





