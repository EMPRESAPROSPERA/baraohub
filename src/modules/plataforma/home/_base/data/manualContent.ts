export const MANUAL_MOVEIS_CONTENT = `# Manual de Instruções Operacional - Barão dos Móveis Rústicos

Este manual descreve o funcionamento do sistema Baron Uni Nexus configurado para a operação da Barão dos Móveis Rústicos.

## 1. Apresentação
O sistema Baron Uni Nexus centraliza toda a operação da empresa, integrando os departamentos comercial, produção, qualidade, logística e financeiro em um fluxo contínuo e rastreável. O objetivo da operação assistida é garantir que todos os lançamentos e processos sejam realizados conforme o fluxo validado, assegurando a integridade dos dados e a precisão dos relatórios financeiros (DRE e Fluxo de Caixa).

## 2. Acesso ao Sistema
*   **Entrada:** Utilize seu e-mail e senha cadastrados.
*   **Empresa:** Ao entrar, certifique-se de que a empresa selecionada é "Barão dos Móveis Rústicos".
*   **Segurança:** Suas permissões são restritas ao seu cargo. Nunca compartilhe sua senha.

## 3. Comercial / Orçamentos
O ciclo operacional começa aqui.
1.  Acesse o módulo **Comercial**.
2.  Clique em **Novo Orçamento**.
3.  **Cliente:** Selecione um cliente existente ou cadastre um novo preenchendo os dados obrigatórios (Nome, CPF/CNPJ, Endereço completo).
4.  **Produtos:**
    *   **Catálogo:** Selecione itens já cadastrados no estoque.
    *   **Personalizado:** Para móveis sob medida, adicione um item e descreva detalhadamente no campo de observações o acabamento, medidas (Alt x Larg x Prof) e detalhes técnicos.
5.  **Revisão:** Verifique preços, descontos e condições de pagamento.
6.  **PDF:** Gere o PDF para enviar ao cliente. Ele contém todos os valores.
7.  **Aprovação:** Clique em "Aprovar" somente quando a venda for confirmada.

## 4. PDF (Orçamento vs. OS)
*   **Orçamento:** Destinado ao cliente. Mostra descrição completa e PREÇOS.
*   **Ordem de Serviço (OS):** Destinada à fábrica. Mostra descrição e acabamento, mas NÃO mostra preços.
*   **Romaneio:** Destinado à entrega. Mostra o que deve ser entregue e o endereço, mas NÃO mostra preços.

## 5. Aprovação do Orçamento (O que acontece?)
Ao clicar em aprovar, o sistema realiza 3 ações automáticas:
1.  Transforma o orçamento em um **Pedido**.
2.  Gera a **Ordem de Serviço (OS)** no módulo de Produção.
3.  Cria um **Lançamento Financeiro Pendente** com o valor total.
*Nota: Evite aprovar o mesmo orçamento múltiplas vezes para não duplicar OS ou financeiro.*

## 6. Produção / OS
1.  Acesse o módulo **Produção**.
2.  Veja a lista de pedidos aprovados.
3.  Abra a OS para ver os itens (sem preço).
4.  Acompanhe as etapas da produção e defina o responsável por cada fase.
5.  Registre observações relevantes durante a fabricação.
6.  Ao concluir a fabricação, envie a OS para o módulo de **Qualidade**.

## 7. Qualidade
1.  A Qualidade revisa o móvel finalizado.
2.  **Aprovar:** Se estiver conforme, o sistema libera automaticamente para a Logística.
3.  **Reprovar:** Se houver defeito, a OS volta para o status de "Retrabalho" na produção.

## 8. Logística / Entrega
1.  Acesse o módulo **Logística**.
2.  As entregas liberadas pela qualidade aparecerão aqui.
3.  **Agendar:** Defina a data e o horário da entrega.
4.  **Responsável:** Defina o motorista ou transportadora.
5.  **Romaneio:** Imprima o documento de entrega (sem preços).
6.  **Concluir:** Após a entrega feita, marque como "Entregue" no sistema.

## 9. Financeiro
1.  **Lançamentos:** Visualize os valores a receber (vindos do comercial) e a pagar.
2.  **Status:**
    *   **Pendente:** Valor aguardando pagamento/recebimento.
    *   **Conciliado:** Valor confirmado no banco.
3.  **Fila de Revisão:** Acesse para classificar lançamentos que estão "Amarelos" ou "Vermelhos". Utilize o plano de contas correto.
4.  **Auditoria:** Clique no ícone de histórico para ver quem reclassificou o item e quando.
5.  **Relatórios:** O DRE e o Fluxo de Caixa são atualizados instantaneamente após a classificação.

## 10. Regras de Ouro
*   **NÃO use categorias "LEGADO"**: Elas servem apenas para histórico antigo.
*   **Não apague dados**: Caso erre, use as funções de "Cancelar" ou "Estornar".
*   **Não misture empresas**: O que é da Móveis fica na Móveis.
*   **Valide tudo antes de Aprovar**: A aprovação dispara vários processos automáticos difíceis de reverter.

---

### Checklist Diário do Usuário
- [ ] Conferir se há novos orçamentos para enviar aos clientes.
- [ ] Verificar quais orçamentos foram aprovados hoje.
- [ ] Acompanhar o status das OS em produção.
- [ ] Validar peças que estão na Qualidade.
- [ ] Agendar entregas para as peças aprovadas.
- [ ] Classificar lançamentos na Fila de Revisão Financeira.

### Glossário Simples
*   **Quote ID**: Identificador único que liga o Orçamento ao Pedido, OS e Financeiro.
*   **DRE**: Relatório que mostra se a empresa deu lucro ou prejuízo.
*   **Fluxo de Caixa**: Mostra a movimentação de dinheiro (o que entra e sai).
*   **Reclassificação**: Ato de corrigir a categoria de um lançamento financeiro.
*   **Operação Assistida**: Período de acompanhamento técnico para tirar dúvidas em tempo real.

---
**Em caso de dúvidas ou erros, procure a supervisão antes de prosseguir.**`;
