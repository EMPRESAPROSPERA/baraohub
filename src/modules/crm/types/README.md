# 🎯 CRM Types

Tipos TypeScript centralizados para o módulo CRM.

---

## 📁 Estrutura

```
src/modules/crm/types/
├── negocio.ts          - Negócios, Funis e Stages
├── customer.ts         - Clientes
├── campaign.ts         - Campanhas e Leads processados
├── index.ts            - Export central
├── index.legacy.ts     - Backup (de src/types/)
└── README.md           - Este arquivo
```

---

## 🎯 Tipos Disponíveis

### Negócios (`negocio.ts`)
```typescript
import { Negocio, Funnel, Stage } from '@/modules/crm/types';
```

- **`Negocio`** - Representa um negócio/deal no CRM
- **`Funnel`** - Funil de vendas
- **`Stage`** - Estágio dentro de um funil

---

### Clientes (`customer.ts`)
```typescript
import { Customer } from '@/modules/crm/types';
```

- **`Customer`** - Informações de cliente

---

### Campanhas (`campaign.ts`)
```typescript
import { ProcessedLead, CampaignData } from '@/modules/crm/types';
```

- **`ProcessedLead`** - Lead processado para disparo
- **`CampaignData`** - Dados de campanha de marketing/disparo

---

## 💡 Como Usar

### Import único
```typescript
import { 
  Negocio, 
  Funnel, 
  Stage, 
  Customer,
  ProcessedLead,
  CampaignData 
} from '@/modules/crm/types';
```

### Import específico
```typescript
import { Negocio } from '@/modules/crm/types/negocio';
import { Customer } from '@/modules/crm/types/customer';
```

---

## 🗂️ Onde Usar

Estes tipos são **compartilhados** entre submódulos do CRM:

- ✅ `crm/comercial/crm/` - Usa Negocio, Funnel, Stage, Customer
- ✅ `crm/comercial/disparo/` - Usa ProcessedLead, CampaignData
- ✅ `crm/comercial/vendas/` - Usa Negocio, Customer
- ✅ `crm/comercial/atendimento/` - Usa Customer, ProcessedLead
- ✅ `crm/pos-venda/` - Usa Customer

---

## 📝 Tipos Específicos de Submódulos

Para tipos **específicos** de um submódulo, use a pasta `types/` local:

```
crm/comercial/
├── atendimento/types/    - Tipos só de atendimento
├── disparo/types/        - Tipos só de disparo
├── indicadores/types/    - Tipos só de indicadores
└── vendas/types/         - Tipos só de vendas
```

---

## 🆕 Adicionar Novos Tipos

### Tipo compartilhado entre submódulos CRM:
Adicione em `src/modules/crm/types/[arquivo].ts`

### Tipo específico de um submódulo:
Adicione em `src/modules/crm/[submódulo]/types/`

---

## 📚 Documentação Completa

Ver: **`REORGANIZACAO_TYPES.md`** (na raiz do projeto)

---

**Atualizado**: 04/12/2025

