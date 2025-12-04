# 🎁 Módulo Indicações

**Versão**: 1.0.0  
**Tipo**: Módulo de Negócio  
**Status**: Ativo

---

## 📝 Descrição

Módulo responsável pelo gerenciamento do programa de indicações (referral program), permitindo que clientes indiquem novos clientes e sejam recompensados por isso.

---

## ✨ Funcionalidades

- 📊 Dashboard de indicações com métricas
- ➕ Criar novas indicações
- 📋 Listar indicações (pendentes, convertidas, expiradas)
- 💰 Gestão de recompensas por indicação
- 📈 Acompanhamento de taxa de conversão
- 🔗 Vínculo automático com vendas convertidas
- 📧 Notificações automáticas de status

---

## 🏗️ Estrutura

```
indicacoes/
├── config/
│   ├── module.config.ts      # Configuração do módulo
│   ├── menu.config.ts         # Menu de indicações
│   └── index.ts
│
├── components/
│   └── referrals/
│       ├── CreateReferralModal.tsx    # Modal de criação
│       └── ReferralTable.tsx          # Tabela de indicações
│
├── hooks/
│   ├── useReferrals.ts               # CRUD de indicações
│   └── index.ts
│
├── pages/
│   ├── Indicacoes.tsx                # Página principal
│   └── index.ts
│
└── README.md                          # Este arquivo
```

---

## 🚀 Como Usar

### Acessar o Módulo

1. No menu lateral, clique em **Indicações**
2. Visualize o dashboard com métricas gerais
3. Use os filtros para encontrar indicações específicas
4. Crie novas indicações através do botão "Nova Indicação"

### Criar Indicação

```typescript
import { useReferrals } from '@/modules/indicacoes/hooks';

function MyComponent() {
  const { createReferral } = useReferrals();
  
  const handleCreate = async () => {
    await createReferral({
      referrer_id: userId,
      referred_name: 'João Silva',
      referred_email: 'joao@email.com',
      referred_phone: '11999999999',
      notes: 'Interessado em consórcio imobiliário'
    });
  };
}
```

### Listar Indicações

```typescript
import { useReferrals } from '@/modules/indicacoes/hooks';

function ReferralsList() {
  const { data: referrals, isLoading } = useReferrals();
  
  if (isLoading) return <Loading />;
  
  return (
    <div>
      {referrals?.map(referral => (
        <ReferralCard key={referral.id} data={referral} />
      ))}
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
- `@/lib/utils` - Utilitários gerais
- `react-query` - Gerenciamento de estado
- `lucide-react` - Ícones

### ⚠️ Dependências Cross-Module Detectadas

Durante a auditoria, foram detectadas **3 dependências cross-module**:

- `@/modules/indicacoes` - Imports circulares internos (2)
- `@/modules/financeiro` - Cálculo de comissões (1)

**Status:** Em refatoração para eliminar dependências externas.

---

## 📊 Banco de Dados

### Tabelas Utilizadas

- `referrals` - Indicações
- `referral_rewards` - Recompensas por indicação
- `profiles` - Perfis de usuários

### Schema Simplificado

```sql
-- Tabela de indicações
CREATE TABLE referrals (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  referrer_id UUID REFERENCES profiles(id),
  referred_name TEXT NOT NULL,
  referred_email TEXT,
  referred_phone TEXT,
  status TEXT DEFAULT 'pending',
  converted_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de recompensas
CREATE TABLE referral_rewards (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  referral_id UUID REFERENCES referrals(id),
  amount DECIMAL(10,2),
  status TEXT DEFAULT 'pending',
  paid_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

---

## 🎯 Roadmap

### Em Desenvolvimento

- [ ] Gamificação (ranking de indicadores)
- [ ] Sistema de níveis e badges
- [ ] Integração com programa de fidelidade

### Planejado

- [ ] Dashboard analítico avançado
- [ ] Relatórios de ROI do programa
- [ ] Integração com marketing automation
- [ ] API pública para parceiros

---

## 📈 Métricas

O módulo rastreia automaticamente:

- Total de indicações (pendentes, convertidas, expiradas)
- Taxa de conversão
- Valor total de recompensas
- Top indicadores (ranking)
- Tempo médio de conversão

---

## 🔒 Permissões

- **Vendedores**: Podem criar e visualizar suas próprias indicações
- **Gerentes**: Podem visualizar todas as indicações da equipe
- **Admin**: Pode gerenciar recompensas e configurações
- **SuperAdmin**: Acesso total ao módulo

---

## 🐛 Troubleshooting

### Indicação não aparece na lista

**Causa:** Filtros aplicados ou cache desatualizado

**Solução:**
1. Limpar filtros
2. Atualizar página
3. Verificar permissões de visualização

### Erro ao criar indicação

**Causa:** Campos obrigatórios faltando

**Solução:**
1. Verificar que `referred_name` está preenchido
2. Verificar que usuário está autenticado
3. Verificar logs no console

---

## 🔄 Changelog

### v1.0.0 (Atual)
- ✅ CRUD completo de indicações
- ✅ Dashboard com métricas
- ✅ Sistema de recompensas
- ✅ Notificações de status
- ✅ Integração com vendas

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

