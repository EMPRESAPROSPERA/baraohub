# Barao dos Moveis - validacao operacional

Data: 2026-07-05
Empresa: `f7e8d9c0-1234-5678-9abc-def012345678`

## Resultado

GO operacional para:

- Auth/Core
- RH
- Comercial/orcamentos
- Conversao de orcamento em pedido/OS
- Financeiro automatico do orcamento ganho
- Recebimento parcial/sinal por parcelas

Ressalva operacional:

- Os orcamentos antigos ja ganhos antes deste modulo nao foram parcelados automaticamente. Existem 27 orcamentos antigos sem parcelas. Isso foi proposital para nao criar divida em aberto falsa caso o cliente ja tenha recebido fora do sistema.
- Para orcamento antigo, o operador deve abrir o orcamento ganho e usar a acao de recebimentos para gerar as parcelas antes de registrar sinal/pagamento.

## Correcoes aplicadas em producao

### Auth/Core/RH

Foram corrigidos vinculos reais de funcionarios do RH da Barao dos Moveis:

- 4 perfis Core atualizados com `hub_company_id`, `status = approved` e `is_active = true`.
- 3 vinculos em `vw_core_user_companies` criados para a empresa Moveis.
- 1 perfil Core teve nome preenchido a partir do RH.

Depois da correcao:

- `core_profiles_moveis`: 6
- `rh_employees_moveis`: 6
- usuarios Core aprovados sem funcionario RH: 0
- funcionarios RH sem usuario: 0
- emails duplicados no RH: 0

Evidencia:

- `docs/audits/output/20260704_moveis_auth_rh_finance_audit_final.out`

## Validacao de fluxo real

Foi executado teste transacional com `ROLLBACK`, sem deixar dados de teste:

1. Criou cliente temporario.
2. Criou orcamento temporario Moveis.
3. Criou item de orcamento.
4. Mudou status para `won`.
5. Chamou `generate_production_order_v2_from_quote`.
6. Conferiu financeiro e producao.
7. Executou `ROLLBACK`.

Resultado:

- `transaction_count`: 1
- `transaction_amount`: 1000.00
- `cash_entry_count`: 0
- `order_count`: 1
- `order_item_count`: 1

Isso confirma que o fluxo atual cria financeiro uma unica vez, com valor correto, e cria OS com item.

Evidencia:

- `docs/audits/output/20260705_moveis_rollback_flow_validation.out`

## Build

`npm run build` passou com:

```bash
NODE_OPTIONS=--max-old-space-size=4096 npm run build
```

Observacao: o build com heap padrao falha por memoria em projeto grande; com 4GB concluiu normalmente.

## Modulo de recebimento parcial

Implementado em 2026-07-05:

- Migration `supabase/migrations/20260705120000_moveis_partial_payments.sql`.
- Tabela `mod_finance.installment_payments` para historico de pagamentos por parcela.
- Vinculo de parcelas com `crm_quote_id` e `production_order_id`.
- Views publicas `vw_mod_finance_installments` e `vw_mod_finance_installment_payments`.
- RPC `create_moveis_installments_from_quote(p_quote_id)` para gerar parcelas do orcamento Moveis.
- RPC `register_moveis_installment_payment(...)` para registrar sinal/pagamento parcial, criar entrada de caixa e atualizar saldo/status da parcela.
- Aba `Recebimentos` no financeiro.
- Acao `Receber` nos orcamentos ganhos da Barao dos Moveis.

Validacao transacional com `ROLLBACK`:

- Criou orcamento Moveis temporario de R$ 1.200,00.
- Gerou 12 parcelas pela condicao de pagamento.
- Registrou pagamento parcial de R$ 50,00 na primeira parcela.
- Conferiu saldo total de R$ 1.150,00.
- Conferiu status `partial` na primeira parcela.
- Conferiu uma entrada de caixa vinculada ao pagamento.
- Executou `ROLLBACK` sem deixar dados de teste.

Conferencia pos-teste:

- clientes de teste restantes: 0
- orcamentos de teste restantes: 0
- itens de teste restantes: 0
- pagamentos parciais de teste restantes: 0
- parcelas de teste restantes: 0
- entradas de caixa de teste restantes: 0

Situacao inicial apos implantacao:

- parcelas reais existentes: 0
- pagamentos parciais reais existentes: 0
- orcamentos Moveis antigos ganhos sem parcelas: 27

## Qualidade tecnica

`npm run lint -- --max-warnings=0` foi executado e falhou por divida existente ampla do repositorio, principalmente em:

- `.aios-core` / `.aiox-core`
- `backend/dist`
- `backend/src`
- modulos legados fora do fluxo validado

Esse resultado nao veio de erro novo do fluxo Moveis validado aqui, mas significa que o repositorio ainda nao tem lint global limpo.

Nao ha scripts `typecheck` ou `test` no `package.json` raiz.

## Limpeza de testes

Os testes transacionais foram executados com `ROLLBACK`.

Conferencia final:

- clientes de teste restantes: 0
- orcamentos de teste restantes: 0
- itens de teste restantes: 0
- financeiros de teste restantes: 0
- OS de teste restantes: 0

## Recomendacao de operacao hoje

1. Criar e manter vendedores pelo RH.
2. Para usuario com acesso ao sistema, sempre cadastrar e-mail no RH.
3. Conferir que o funcionario aparece no RH antes de usar no comercial.
4. Orçamento Moveis pode ser salvo, editado e convertido.
5. Ao ganhar/converter, o financeiro automatico cria uma receita pendente ligada ao orçamento.
6. Para pagamento parcial/sinal, abrir o orcamento ganho e clicar em `Receber`.
7. Se for orcamento antigo sem parcelas, clicar primeiro em `Gerar parcelas`.
8. Registrar o valor recebido, forma de pagamento, conta bancaria e data.
9. O sistema atualiza saldo, status da parcela e cria entrada no caixa/financeiro.

## Proxima melhoria recomendada

Depois da entrada em operacao, evoluir o modulo para:

- relatorio de inadimplencia por cliente;
- baixa em lote de parcelas;
- recibo PDF de pagamento parcial;
- conciliacao bancaria automatica;
- dashboard de saldo em aberto por vendedor.
