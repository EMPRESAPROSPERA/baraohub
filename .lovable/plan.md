
Diagnóstico confirmado, sem tentativa “no escuro”:

1. O front atual do fluxo de orçamento não está indo para uma tabela aleatória. O caminho real é:
   `SalesQuotationDialog.tsx` → `GenericSalesWizard.tsx` → `WoodCustomerStepAdapter.tsx` → `WoodQuotationCustomerStep.tsx` → `NewCustomerModal.tsx` → `src/modules/comercial/crm/nicho/madereira/hooks/useCustomers.ts` → `TABLES.CRM_CUSTOMERS` = `public.vw_mod_crm_customers`.

2. O problema mais forte não está só no formulário. Há uma regressão estrutural no banco:
   - a migration `20260414150913...` criou `vw_mod_crm_customers` com contrato gravável via `INSTEAD OF INSERT/UPDATE/DELETE`;
   - depois a migration `20260419123057...` deu `DROP VIEW ... CASCADE` e recriou a view como view simples.
   Isso provavelmente destruiu o contrato anterior e mudou o comportamento esperado da view.

3. O erro persistente de `company_id` mostra que o ecossistema ainda tem caminhos legados esperando essa coluna no contrato da view. Mesmo que este modal já tente remover `company_id`, o sistema continua dependente dessa compatibilidade em algum ponto do acesso PostgREST/schema cache.

4. Há um segundo problema separado no UX:
   - `NewCustomerModal` só faz reset no sucesso;
   - se o modal for fechado e reaberto, o estado do reducer pode continuar preenchido.
   Então faz sentido a sua exigência: depois de criar o cliente, o formulário não deve permanecer com os dados.

Plano de implementação cirúrgico para o Barão dos Móveis:

1. Restaurar o contrato correto da view `public.vw_mod_crm_customers`
   - criar uma nova migration para recriar a view de forma compatível;
   - expor `hub_company_id` e também um alias de compatibilidade `company_id`;
   - manter os campos de endereço hoje usados pelo formulário;
   - recriar os `INSTEAD OF` triggers/functions de `INSERT`, `UPDATE` e `DELETE`;
   - nos triggers, mapear gravação para `mod_crm.customers` usando `COALESCE(NEW.hub_company_id, NEW.company_id)` e ignorar campos não persistíveis.
   Objetivo: parar o erro de schema cache e estabilizar todos os callers legados do CRM.

2. Blindar o hook de criação/edição de clientes no front
   - em `src/modules/comercial/crm/nicho/madereira/hooks/useCustomers.ts`, trocar o spread amplo por uma allowlist explícita de colunas graváveis;
   - nunca enviar `company_id` no payload do front;
   - garantir que o `hub_company_id` venha apenas do contexto correto da empresa.
   Objetivo: evitar que campos legados ou invisíveis escapem para a view.

3. Corrigir o reset do modal de criação
   - em `src/modules/comercial/vendas/nicho/madereira/components/NewCustomerModal.tsx`, resetar o reducer:
     - após sucesso;
     - e também sempre que o modal fechar.
   Objetivo: ao criar ou cancelar, reabrir o modal sempre limpo.

4. Validar o fluxo real do wizard atual
   - testar especificamente o caminho usado hoje no orçamento de Móveis, não o legado;
   - confirmar:
     - cria cliente sem erro;
     - cliente novo volta selecionado no wizard;
     - reabrir “Novo Cliente” mostra formulário vazio;
     - edição de cliente existente continua funcionando.

5. Checagem de regressão mínima
   - verificar que o mesmo hook não quebrou o fluxo de Madeiras, já que o arquivo está em estrutura compartilhada do nicho `madereira`, mas o ajuste será cirúrgico e focado no contrato da view + sanitização do payload.

Detalhes técnicos dos arquivos a alterar quando você aprovar:
- `supabase/migrations/<nova_migration>.sql`
- `src/modules/comercial/crm/nicho/madereira/hooks/useCustomers.ts`
- `src/modules/comercial/vendas/nicho/madereira/components/NewCustomerModal.tsx`

Escopo:
- sem refatoração global;
- sem unificação de módulos;
- sem mexer no fluxo legado além do necessário;
- foco exclusivo em resolver o erro persistente de criação de cliente no Barão dos Móveis e limpar o formulário após criação/fechamento.
