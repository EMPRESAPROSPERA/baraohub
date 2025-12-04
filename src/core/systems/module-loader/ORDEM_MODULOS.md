# 🔢 ORDEM DE EXIBIÇÃO DOS MÓDULOS

**Atualizado**: 04/12/2025

---

## 🎯 COMO FUNCIONA

A ordem de exibição no **sidebar** é determinada pela propriedade `order` definida em cada módulo.

---

## 📋 DEFINIR ORDEM

### No arquivo de configuração do módulo:

```typescript
// src/modules/[modulo]/config/module.config.ts

export const meuModuloConfig: ModuleConfig = {
  id: 'meu-modulo',
  name: 'Meu Módulo',
  system: 'crm',  // Sistema ao qual pertence
  area: 'vendas', // Área dentro do sistema
  order: 5,       // ← ORDEM DE EXIBIÇÃO (1 = primeiro)
  // ...
};
```

---

## 🎨 AGRUPAMENTO NO SIDEBAR

Os módulos são agrupados por **Sistema** e ordenados assim:

### 1. **Sistemas** são ordenados pelo `order` do primeiro módulo de cada sistema

Exemplo:
```
Sistema CRM:
  - Comercial (order: 2) ← Este é o menor, então CRM aparece em 2º
  - Pós-venda (order: 3)

Sistema ERP:
  - Financeiro (order: 4) ← Este é o menor, então ERP aparece em 4º
  - Estoque (order: 5)
```

### 2. **Áreas** dentro de cada sistema seguem o `order` dos módulos

### 3. **Menu items** dentro de cada área seguem:
   - Propriedade `order` do menu item
   - Se não definido, ordem alfabética

---

## 📊 ORDEM ATUAL

| Order | Módulo | Sistema |
|-------|--------|---------|
| **1** | Dashboard | Sistema |
| **2** | Comercial | CRM |
| **3** | Pós-venda | CRM |
| **4** | Financeiro | ERP |
| **5** | Marketing | Marketing |
| **5** | Estoque | ERP |
| **6** | Produção | ERP |
| **6** | Parceiros | Parcerias |
| **7** | Indicações | Parcerias |
| **7** | RH | HR |
| **8** | Planejamento | Gestão |
| **8** | Fornecedores | ERP |
| **9** | Gestão | Gestão |
| **9** | Logística | ERP |
| **10** | Relatórios | Sistema |
| **11** | Precificação Madeiras | Precificação |
| **12** | Precificação Móveis | Precificação |
| **13** | Gestão Interna | Gestão |
| **30** | Integrações | Sistema |
| **100** | Configurações | Sistema |

---

## 🔧 COMO MUDAR A ORDEM

### Exemplo: Colocar CRM antes de Sistema

#### 1. Edite o Dashboard:
```typescript
// src/modules/sistema/dashboard/config/module.config.ts
order: 2, // Mude de 1 para 2
```

#### 2. Edite o Comercial:
```typescript
// src/modules/crm/comercial/config/module.config.ts
order: 1, // Mude de 2 para 1
```

#### 3. Reinicie a aplicação:
```bash
npm run dev
```

**Resultado**: CRM aparecerá primeiro no sidebar!

---

## 📝 CONVENÇÕES

### Ordem Recomendada:

- **1-10**: Módulos principais (Dashboard, CRM, ERP, etc.)
- **11-50**: Módulos secundários (Precificação, Parcerias, etc.)
- **51-99**: Módulos adicionais
- **100+**: Configurações e sistema (sempre no final)
- **999**: Templates e desenvolvimento

---

## 🎯 DICAS

### 1. Use múltiplos de 10 para facilitar inserção futura:
```typescript
Dashboard:       order: 10
Comercial:       order: 20
Financeiro:      order: 30
Marketing:       order: 40
// Fácil inserir algo entre Comercial e Financeiro (order: 25)
```

### 2. Módulos relacionados devem ter orders próximos:
```typescript
Comercial:       order: 20
Pós-venda:       order: 21
Vendas:          order: 22
```

### 3. Configurações sempre no final:
```typescript
Configurações:   order: 100
```

---

## 🔍 ONDE ESTÁ IMPLEMENTADO

### Hook que processa a ordem:
**Arquivo**: `src/core/systems/module-loader/hooks/useGroupedModuleMenu.ts`

**Linha 290-302**: Ordenação dinâmica por `order` dos módulos

```typescript
result.sort((a, b) => {
  const aMinOrder = Math.min(...modules
    .filter(m => m.system === a.system)
    .map(m => m.order ?? 999));
  const bMinOrder = Math.min(...modules
    .filter(m => m.system === b.system)
    .map(m => m.order ?? 999));
  
  return aMinOrder - bMinOrder;
});
```

---

## ✅ RESULTADO

Agora o sidebar **respeita automaticamente** a ordem definida nos módulos!

- ✅ Ordem configurável via `order` de cada módulo
- ✅ Sistemas aparecem na ordem do primeiro módulo
- ✅ Fácil de ajustar sem modificar código do sidebar

---

**Atualizado**: 04/12/2025  
**Status**: ✅ Implementado e funcionando

