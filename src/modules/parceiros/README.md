# 🤝 Módulo Parceiros

**Versão**: 1.0.0  
**Tipo**: Módulo de Negócio  
**Status**: Ativo

---

## 📝 Descrição

Módulo responsável pelo gerenciamento de parceiros comerciais, permitindo cadastro, acompanhamento de vendas, comissões e performance de cada parceiro.

---

## ✨ Funcionalidades

- 📊 Dashboard de parceiros com métricas
- ➕ Cadastro e gestão de parceiros
- 📋 Listagem com filtros avançados
- 💰 Gestão de comissões e repasses
- 📈 Acompanhamento de performance
- 📄 Contratos e documentação
- 🎯 Metas e objetivos por parceiro
- 📧 Comunicação e notificações

---

## 🏗️ Estrutura

```
parceiros/
├── config/
│   ├── module.config.ts      # Configuração do módulo
│   ├── menu.config.ts         # Menu de parceiros
│   └── index.ts
│
├── components/
│   ├── CreatePartnerModal.tsx        # Modal de criação
│   ├── PartnerCard.tsx               # Card de parceiro
│   ├── PartnerCommissions.tsx        # Comissões
│   ├── PartnerContracts.tsx          # Contratos
│   ├── PartnerDashboard.tsx          # Dashboard
│   ├── PartnerDetails.tsx            # Detalhes
│   ├── PartnerDocuments.tsx          # Documentos
│   ├── PartnerMetrics.tsx            # Métricas
│   ├── PartnerPerformance.tsx        # Performance
│   └── PartnerTable.tsx              # Tabela
│
├── hooks/
│   ├── usePartners.ts                # CRUD de parceiros
│   ├── usePartnerCommissions.ts      # Comissões
│   ├── usePartnerMetrics.ts          # Métricas
│   └── index.ts
│
├── pages/
│   ├── Parceiros.tsx                 # Página principal
│   └── index.ts
│
└── README.md                          # Este arquivo
```

---

## 🚀 Como Usar

### Acessar o Módulo

1. No menu lateral, clique em **Parceiros**
2. Visualize a lista de parceiros cadastrados
3. Use filtros para buscar parceiros específicos
4. Clique em um parceiro para ver detalhes

### Cadastrar Parceiro

```typescript
import { usePartners } from '@/modules/parceiros/hooks';

function MyComponent() {
  const { createPartner } = usePartners();
  
  const handleCreate = async () => {
    await createPartner({
      name: 'Empresa Parceira LTDA',
      cnpj: '12.345.678/0001-90',
      contact_name: 'João Silva',
      contact_email: 'joao@parceira.com',
      contact_phone: '11999999999',
      commission_rate: 5.0, // 5%
      status: 'active'
    });
  };
}
```

### Consultar Comissões

```typescript
import { usePartnerCommissions } from '@/modules/parceiros/hooks';

function CommissionsList({ partnerId }) {
  const { data: commissions } = usePartnerCommissions(partnerId);
  
  return (
    <div>
      <h3>Comissões</h3>
      {commissions?.map(commission => (
        <CommissionCard key={commission.id} data={commission} />
      ))}
    </div>
  );
}
```

### Ver Métricas

```typescript
import { usePartnerMetrics } from '@/modules/parceiros/hooks';

function PartnerMetrics({ partnerId }) {
  const { data: metrics } = usePartnerMetrics(partnerId);
  
  return (
    <div>
      <p>Total de Vendas: {metrics?.total_sales}</p>
      <p>Comissões Pagas: {metrics?.total_commissions}</p>
      <p>Taxa de Conversão: {metrics?.conversion_rate}%</p>
    </div>
  );
}
```

---

## 🔗 Dependências

### Dependências Permitidas (Core)

- `@/core/auth` - Autenticação de usuários
- `@/core/page-system` - Sistema de páginas
- `@/integrations/supabase` - Banco de dados
- `@/components/ui/*` - Componentes UI (shadcn)
- `@/shared/utils` - Utilitários compartilhados
- `@/lib/utils` - Utilitários gerais
- `react-query` - Gerenciamento de estado
- `lucide-react` - Ícones

### ⚠️ Dependências Cross-Module Detectadas

Durante a auditoria, foram detectadas **8 dependências cross-module**:

- `@/modules/parceiros` - Imports circulares internos (6)
- `@/modules/pos-venda` - Integração com pós-venda (2)

**Status:** Em refatoração para eliminar dependências externas.  
**Prioridade:** Média

**Plano de Ação:**
1. Mover código compartilhado com pós-venda para `src/shared/`
2. Corrigir imports circulares internos
3. Usar interfaces em vez de implementações concretas

---

## 📊 Banco de Dados

### Tabelas Utilizadas

- `partners` - Parceiros
- `partner_contracts` - Contratos
- `partner_commissions` - Comissões
- `partner_documents` - Documentos
- `partner_sales` - Vendas por parceiro

### Schema Simplificado

```sql
-- Tabela de parceiros
CREATE TABLE partners (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  cnpj TEXT UNIQUE,
  contact_name TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  commission_rate DECIMAL(5,2) DEFAULT 5.0,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de comissões
CREATE TABLE partner_commissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  partner_id UUID REFERENCES partners(id),
  sale_id UUID,
  amount DECIMAL(10,2),
  status TEXT DEFAULT 'pending',
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de contratos
CREATE TABLE partner_contracts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  partner_id UUID REFERENCES partners(id),
  contract_number TEXT UNIQUE,
  start_date DATE,
  end_date DATE,
  terms TEXT,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 🎯 Roadmap

### Em Desenvolvimento

- [ ] Portal do parceiro (self-service)
- [ ] Relatórios customizados por parceiro
- [ ] Integração com sistema de pagamentos

### Planejado

- [ ] App mobile para parceiros
- [ ] Sistema de gamificação
- [ ] Marketplace de oportunidades
- [ ] API pública para integração

---

## 📈 Métricas

O módulo rastreia automaticamente:

- Total de parceiros (ativos, inativos)
- Vendas por parceiro
- Comissões (pagas, pendentes, total)
- Taxa de conversão por parceiro
- Performance mensal
- Ranking de parceiros

---

## 🔒 Permissões

- **Vendedores**: Podem visualizar parceiros relacionados
- **Gerentes**: Podem gerenciar parceiros da equipe
- **Admin**: Pode criar, editar e visualizar todos os parceiros
- **SuperAdmin**: Acesso total + configurações sensíveis

---

## 🐛 Troubleshooting

### Parceiro não aparece na lista

**Causa:** Filtros aplicados ou status inativo

**Solução:**
1. Verificar filtros de status
2. Limpar filtros temporários
3. Verificar se parceiro foi desativado

### Erro ao calcular comissões

**Causa:** Taxa de comissão não configurada

**Solução:**
1. Editar parceiro
2. Definir `commission_rate`
3. Salvar alterações

### Documentos não carregam

**Causa:** Permissões de storage ou arquivo muito grande

**Solução:**
1. Verificar permissões no Supabase Storage
2. Verificar tamanho do arquivo (max 10MB)
3. Verificar formato permitido

---

## 🔄 Changelog

### v1.0.0 (Atual)
- ✅ CRUD completo de parceiros
- ✅ Gestão de comissões
- ✅ Upload de documentos
- ✅ Dashboard com métricas
- ✅ Contratos e termos
- ✅ Sistema de notificações

---

## 📞 Suporte

Para dúvidas ou problemas:

1. Consulte a documentação geral: `docs/MODULOS_INDEX.md`
2. Verifique exemplos: `src/modules/__template__/`
3. Revise o código fonte do módulo

---

**Desenvolvido por:** Equipe de Desenvolvimento  
**Última atualização:** 16/10/2025  
**Versão:** 1.0.0

