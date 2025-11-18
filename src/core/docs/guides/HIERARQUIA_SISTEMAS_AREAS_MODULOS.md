# HIERARQUIA COMPLETA: SISTEMAS → ÁREAS → MÓDULOS

**Data:** 2025-01-XX  
**Objetivo:** Documentar a hierarquia completa de organização dos módulos

---

## CONCEITOS

### Nível 1: Sistemas de Gestão

**Sistemas de Gestão** são os grandes domínios funcionais do sistema, equivalentes a sistemas completos de gestão empresarial.

**Exemplos:**
- **CRM** (Customer Relationship Management)
- **ERP** (Enterprise Resource Planning)
- **HR** (Human Resources)
- **Marketing**
- **Gestão**
- **Precificação**
- **Parcerias**
- **Sistema** (Core/Infrastructure)

**Características:**
- ✅ Agrupam múltiplas áreas funcionais relacionadas
- ✅ Podem ser instalados/desinstalados independentemente
- ✅ Têm escopo de dados próprio
- ✅ Podem ter configurações globais

---

### Nível 2: Áreas

**Áreas** são agrupamentos funcionais dentro de um sistema, equivalentes a "áreas funcionais" do dashboard.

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
- ✅ Agrupam múltiplos módulos relacionados
- ✅ Têm página principal com tabs/navegação (se supermódulo)
- ✅ Compartilham recursos (`shared/`) dentro da área
- ✅ Podem ter migrations agrupadas

---

### Nível 3: Módulos

**Módulos** são funcionalidades específicas dentro de uma área.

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
- ✅ Pode ser usado independentemente dentro da área

---

## MAPEAMENTO COMPLETO

### SISTEMA: CRM (Customer Relationship Management)

```
CRM/
├── Área: Comercial (Supermódulo)
│   ├── Módulo: CRM
│   ├── Módulo: Atendimento
│   ├── Módulo: Vendas
│   ├── Módulo: Disparo
│   └── Módulo: Indicadores
│
└── Área: Pós-venda
    ├── Módulo: NPS
    ├── Módulo: Suporte
    └── Módulo: Garantias
```

**Tabelas:** `mod_comercial_*`, `mod_pos_venda_*`

---

### SISTEMA: ERP (Enterprise Resource Planning)

```
ERP/
├── Área: Financeiro
│   ├── Módulo: Fluxo de Caixa
│   ├── Módulo: Contas a Pagar
│   ├── Módulo: Contas a Receber
│   └── Módulo: DRE
│
├── Área: Produção
│   ├── Módulo: Controle
│   ├── Módulo: Qualidade
│   ├── Módulo: Cronograma
│   └── Módulo: Recursos
│
├── Área: Estoque
│   ├── Módulo: Inventário
│   ├── Módulo: Alertas
│   ├── Módulo: Movimentações
│   └── Módulo: Relatórios
│
├── Área: Logística
│   ├── Módulo: Rotas
│   ├── Módulo: Rastreamento
│   ├── Módulo: Frota
│   └── Módulo: Custos
│
└── Área: Fornecedores
    ├── Módulo: Cadastro
    ├── Módulo: Cotações
    ├── Módulo: Pedidos
    └── Módulo: Avaliação
```

**Tabelas:** `mod_financeiro_*`, `mod_producao_*`, `mod_estoque_*`, `mod_logistica_*`, `mod_compras_*`

---

### SISTEMA: HR (Human Resources)

```
HR/
└── Área: RH
    ├── Módulo: Funcionários
    ├── Módulo: Ponto
    ├── Módulo: Folha
    └── Módulo: Treinamentos
```

**Tabelas:** `mod_rh_*`

---

### SISTEMA: Marketing

```
Marketing/
└── Área: Marketing
    ├── Módulo: Google Ads
    ├── Módulo: Meta Ads
    ├── Módulo: Analytics
    └── Módulo: Landing Pages
```

**Tabelas:** `mod_marketing_*`

---

### SISTEMA: Gestão

```
Gestão/
├── Área: Gestão Interna
│   ├── Módulo: Reuniões
│   ├── Módulo: Atas
│   ├── Módulo: Plano de Ação
│   └── Módulo: Relatórios IA
│
├── Área: Planejamento
│   ├── Módulo: Orçamento
│   └── Módulo: OKRs
│
└── Área: Gestão (Módulo Simples)
```

**Tabelas:** `mod_gestao_*`, `mod_planejamento_*`

---

### SISTEMA: Precificação

```
Precificação/
├── Área: Precificação Madeiras (Módulo Simples)
└── Área: Precificação Móveis (Módulo Simples)
```

**Tabelas:** `mod_precificacao_*`

---

### SISTEMA: Parcerias

```
Parcerias/
├── Área: Parceiros (Módulo Simples)
└── Área: Indicações (Módulo Simples)
```

**Tabelas:** `mod_parceiros_*`, `mod_indicacoes_*`

---

### SISTEMA: Sistema (Core/Infrastructure)

```
Sistema/
├── Área: Dashboard (Módulo Simples)
├── Área: Configurações (Módulo Simples)
├── Área: Sistema (Módulo Simples)
├── Área: Integrações (Módulo Simples)
└── Área: Relatórios (Módulo Simples)
```

**Tabelas:** `core_*`, `core_hub_*`

---

## IMPLEMENTAÇÃO TÉCNICA

### Tipos TypeScript

**Arquivo:** `src/core/systems/module-loader/types.ts`

```typescript
export type SystemType = 
  | 'crm'
  | 'erp'
  | 'hr'
  | 'marketing'
  | 'gestao'
  | 'precificacao'
  | 'parcerias'
  | 'sistema';

export interface ModuleConfig {
  id: string;
  name: string;
  version: string;
  description?: string;
  
  // Hierarquia
  system: SystemType;
  area: string;
  isSupermodule?: boolean;
  submodules?: string[];
  
  // ... resto da config
}
```

### Mapeamento de Sistemas

**Arquivo:** `src/core/systems/module-loader/systemMapping.ts`

Contém:
- `SYSTEMS`: Objeto com todos os sistemas e suas áreas
- `getSystem()`: Obter configuração de um sistema
- `getArea()`: Obter configuração de uma área
- `getSystemForModule()`: Obter sistema de um módulo
- `getAreaForModule()`: Obter área de um módulo
- `getModulesForSystem()`: Listar módulos de um sistema
- `getAreasForSystem()`: Listar áreas de um sistema
- `isSupermodule()`: Verificar se é supermódulo
- `getSubmodules()`: Obter submódulos

### Hook para Agrupamento

**Arquivo:** `src/core/systems/module-loader/hooks/useGroupedModules.ts`

```typescript
import { useGroupedModules } from '@/core/systems/module-loader';

function Dashboard() {
  const groupedModules = useGroupedModules();
  
  // groupedModules = [
  //   {
  //     system: 'crm',
  //     systemName: 'CRM',
  //     areas: [
  //       {
  //         area: 'comercial',
  //         areaName: 'Comercial',
  //         modules: [...]
  //       }
  //     ]
  //   },
  //   ...
  // ]
}
```

---

## CONVENÇÕES DE NOMENCLATURA

### Tabelas do Banco de Dados

Padrão: `mod_[área]_[módulo]_[entidade]`

**Exemplos:**
- `mod_comercial_crm_funnels` → Sistema: CRM, Área: comercial, Módulo: crm
- `mod_financeiro_core_cash_entries` → Sistema: ERP, Área: financeiro, Módulo: core
- `mod_rh_selecao_candidates` → Sistema: HR, Área: rh, Módulo: selecao

### Estrutura de Pastas

```
src/modules/
├── comercial/          ← Área (Supermódulo)
│   ├── config/
│   ├── crm/            ← Módulo
│   ├── atendimento/    ← Módulo
│   ├── vendas/         ← Módulo
│   ├── disparo/        ← Módulo
│   ├── indicadores/    ← Módulo
│   └── shared/         ← Recursos compartilhados da área
│
├── financeiro/         ← Área (Módulo Simples)
│   ├── config/
│   ├── pages/
│   ├── components/
│   └── ...
│
└── ...
```

---

## COMO ADICIONAR NOVOS MÓDULOS

### 1. Definir Sistema e Área

Determine em qual sistema e área o novo módulo se encaixa:

- **CRM**: Comercial, Pós-venda
- **ERP**: Financeiro, Produção, Estoque, Logística, Fornecedores
- **HR**: RH
- **Marketing**: Marketing
- **Gestão**: Gestão Interna, Planejamento, Gestão
- **Precificação**: Precificação Madeiras, Precificação Móveis
- **Parcerias**: Parceiros, Indicações
- **Sistema**: Dashboard, Configurações, Sistema, Integrações, Relatórios

### 2. Atualizar `systemMapping.ts`

Se necessário, adicionar nova área ou módulo ao mapeamento:

```typescript
export const SYSTEMS: Record<SystemType, SystemConfig> = {
  // ...
  crm: {
    areas: {
      comercial: {
        modules: ['crm', 'atendimento', 'vendas', 'disparo', 'indicadores', 'novo-modulo'] // ← Adicionar aqui
      }
    }
  }
};
```

### 3. Criar Configuração do Módulo

**Arquivo:** `src/modules/[área]/config/module.config.ts`

```typescript
export const novoModuloConfig: ModuleConfig = {
  id: 'novo-modulo',
  name: 'Novo Módulo',
  version: '1.0.0',
  description: 'Descrição do módulo',
  
  // Hierarquia
  system: 'crm',           // ← Sistema
  area: 'comercial',      // ← Área
  
  routes: [...],
  menu: [...],
  settings: [...],
  order: 5,
  enabled: true
};
```

### 4. Registrar no `moduleRegistry.ts`

```typescript
import novoModuloConfig from '@/modules/comercial/novo-modulo/config';

export function initializeModules(): void {
  // ...
  registerModule(novoModuloConfig);
}
```

---

## VALIDAÇÃO

### Checklist para Novos Módulos

- [ ] Sistema definido corretamente (`system: SystemType`)
- [ ] Área definida corretamente (`area: string`)
- [ ] Se supermódulo, `isSupermodule: true` e `submodules` definidos
- [ ] Módulo registrado em `moduleRegistry.ts`
- [ ] Mapeamento atualizado em `systemMapping.ts` (se necessário)
- [ ] Tabelas seguem padrão `mod_[área]_[módulo]_[entidade]`
- [ ] Documentação atualizada

---

## EXEMPLOS DE USO

### Obter Módulos Agrupados no Dashboard

```typescript
import { useGroupedModules } from '@/core/systems/module-loader';

function Dashboard() {
  const groupedModules = useGroupedModules();
  
  return (
    <div>
      {groupedModules.map(system => (
        <div key={system.system}>
          <h2>{system.systemName}</h2>
          <p>{system.systemDescription}</p>
          
          {system.areas.map(area => (
            <div key={area.area}>
              <h3>{area.areaName}</h3>
              {area.modules.map(module => (
                <ModuleCard key={module.id} module={module} />
              ))}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
```

### Verificar Sistema de um Módulo

```typescript
import { getSystemForModule } from '@/core/systems/module-loader';

const system = getSystemForModule('crm'); // Retorna 'crm'
```

### Verificar Área de um Módulo

```typescript
import { getAreaForModule } from '@/core/systems/module-loader';

const areaInfo = getAreaForModule('crm');
// Retorna: { system: 'crm', area: { id: 'comercial', name: 'Comercial', ... } }
```

---

## CONCLUSÃO

A hierarquia **Sistemas → Áreas → Módulos** fornece:

- ✅ Organização clara e escalável
- ✅ Facilita instalação/desinstalação de sistemas completos
- ✅ Alinha com conceitos de ERP, CRM, etc.
- ✅ Permite agrupamento lógico no dashboard
- ✅ Mantém estrutura física simples (sem refatoração de pastas)

**Fim do Documento**





