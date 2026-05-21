# Manual Operacional Completo — Barão dos Móveis Rústicos

**Versão 3 — Visão geral de todos os módulos (sistema congelado em 26/04/2026)**

Este manual é o guia oficial do operador do Barão dos Móveis. Cobre todos os módulos visíveis ao usuário, com foco em "o que cada tela faz" e "o que NÃO fazer". O fluxo Produção → Qualidade → Logística foi validado em produção assistida e está congelado.

---

## Sumário

1. Apresentação e como navegar
2. Comercial — CRM externo, Orçamentos, Vendas, Pós-venda, Indicações
3. Produção — OS, status, Qualidade, Aprovar e Finalizar
4. Logística — entrega automática, status, rotas
5. Estoque — produtos, categorias, entradas, saídas, ajustes
6. Fornecedores
7. Financeiro — receitas, despesas, fluxo, parcelas, plano de contas, DRE
8. RH — colaborador, presença, horas, indicadores
9. Marketing — campanhas, métricas, demanda
10. Gestão — reuniões, planos 5W2H, indicadores, direcionamento, parceiros
11. Plataforma — configurações, integrações, sistema
12. Módulos ocultos no Móveis
13. Checklist diário do operador
14. FAQ
15. Status de congelamento

---

## 1. Apresentação e como navegar

- **Login**: acesse a URL do sistema, informe e-mail e senha. Esqueceu? Clique em "Esqueci minha senha".
- **Seletor de empresa**: sempre confira se está em **Barão dos Móveis** no topo do dashboard. Dados de outra empresa não aparecem aqui (isolamento total).
- **Dashboard**: cards de indicadores no topo + seção "Módulos do Sistema" com acesso a cada área. Os botões **Manual de Instruções PDF** e **IA de Funções** ficam visíveis na home.

---

## 2. Comercial

### 2.1 CRM
O **CRM interno está oculto** no Móveis. Toda gestão de leads/oportunidades acontece no **CRM externo** integrado. Indicações e orçamentos continuam dentro do sistema.

### 2.2 Orçamentos
1. Acesse Comercial → Orçamentos → **Novo Orçamento**.
2. Selecione o cliente.
3. Adicione produtos (busca por nome ou SKU). Defina quantidade, valor, desconto.
4. Informe condição de pagamento e vendedor.
5. Salve. Use **Gerar PDF** para imprimir.
6. Quando o cliente aceitar, clique em **Aprovar Orçamento**.

### 2.3 Vendas / Pedidos
Ao aprovar o orçamento, o sistema gera o **pedido comercial** e dispara a **OS na Produção** automaticamente.

### 2.4 Pós-venda
Em Comercial → Pós-venda registre contatos, satisfação e ocorrências após a entrega. Alimenta indicadores de relacionamento.

### 2.5 Indicações
Em Comercial → Indicações registre quem indicou e o cliente indicado. Vincule ao orçamento/pedido para medir conversão.

---

## 3. Produção

### 3.1 Como funciona a OS
A OS nasce automaticamente do orçamento aprovado. Acompanhe em Produção.

### 3.2 Status da OS
| Status | Significado |
|---|---|
| `aguardando` | OS recém-criada |
| `pending` | Em fila |
| `produzindo` | Em fabricação |
| `quality_check` / **Aguardando Qualidade** | Pronta para o checklist |
| `finalizado` | Qualidade aprovada |
| `cancelada` | OS cancelada |

### 3.3 Qualidade — fluxo congelado
Quando a OS atinge **Aguardando Qualidade**:

1. Clique em **Realizar Qualidade** (botão só aparece neste status).
2. Preencha o checklist.
3. Clique em **Aprovar e Finalizar**.

Resultado automático: OS → `finalizado`, itens → "concluído", controle de qualidade registrado, **entrega criada na Logística com status `pending`**.

### 3.4 OS / PDF
A impressão exibe: cliente, telefone, endereço, vendedor, condição de pagamento, item principal, previsão de entrega, status.

---

## 4. Logística

- **Entrega automática**: nasce ao Aprovar e Finalizar a OS. Nunca crie manualmente.
- **Status**: `pending` (recém-criada) → em rota → entregue.
- A entrega traz: cliente, endereço, vínculo com pedido comercial, observação com ID da OS (ex.: `OP-2026-0001`).
- **Sem duplicação**: o sistema bloqueia entregas duplicadas para o mesmo pedido.
- **Sem pedido comercial vinculado**: a liberação para logística é bloqueada.

---

## 5. Estoque

- **Produtos**: cadastrar, editar, definir categorias. Nunca use categorias marcadas `LEGADO`.
- **Consultar estoque**: filtre por nome/SKU/categoria.
- **Entradas**: cadastre nota/origem, quantidade e custo.
- **Saídas**: registradas automaticamente pela venda; manuais apenas em ajuste.
- **Ajustes** e **Conferência**: para corrigir divergências de inventário.

> **Importante**: na primeira semana de go-live, o estoque do Móveis aceita ajustes manuais; a dedução automática por venda está em NO-OP até reativação.

---

## 6. Fornecedores

Em Operacional → Fornecedores cadastre razão social, CNPJ, contato e condições. Editáveis a qualquer momento. Não confundir com Parceiros (Gestão).

---

## 7. Financeiro

- **Receitas**: lance valores recebidos, com data, categoria e cliente.
- **Despesas**: lance valores pagos, com fornecedor e categoria.
- **Fluxo de caixa**: visão consolidada por período.
- **Parcelas**: gerencie boletos/parcelamentos.
- **Plano de contas**: estrutura hierárquica das categorias. Use a fila de revisão antes de aprovar mudanças sensíveis.
- **DRE**: relatório de Demonstração de Resultado por período.

> **Nunca apague lançamentos** para corrigir erro — use estorno ou reclassificação.

---

## 8. RH

- **Cadastro de colaborador**: dados pessoais, cargo, salário, documentos. Criação de usuário é feita por edge function (não tente criar pelo painel Auth).
- **Presença**: registro diário, justificativas.
- **Horas**: banco de horas, extras.
- **Indicadores**: turnover, absenteísmo, headcount.

---

## 9. Marketing

- **Campanhas**: planeje e acompanhe ações.
- **Métricas**: acompanhe alcance, engajamento e conversões.
- **Demanda**: análise de demanda do mercado.

A IA do Marketing aceita geração de conteúdo (copy, criativos, mineração). As alterações estruturais no módulo Marketing são cirúrgicas — restritas à equipe técnica.

---

## 10. Gestão

- **Reuniões**: agende, registre atas e decisões.
- **Planos de Ação (5W2H)**: O quê, Por quê, Onde, Quando, Quem, Como, Quanto. Atribua responsável e prazo.
- **Tarefas**: Pendente → Em andamento → Concluída.
- **Indicadores**: KPIs gerais por período.
- **Direcionamento**: objetivos estratégicos vinculados a planos de ação.
- **Parceiros**: rede de parceiros estratégicos (diferente de Fornecedores).

---

## 11. Plataforma

- **Configurações**: dados da empresa, usuários, papéis (`superadmin`, `admin`, `manager`, `user`). Alterações de papel apenas por admin/superadmin.
- **Integrações**: WhatsApp/Evolution, n8n, webhooks. Informe URL, token, salve e teste.
- **Sistema**: auditoria, manutenção, status. Use a fila de revisão antes de aplicar mudanças sensíveis.

---

## 12. Módulos ocultos no Móveis

Intencionalmente fora do escopo deste nicho:

- **CRM interno** — oculto; usar CRM externo.
- **Precificação Móveis** — oculto no go-live.
- **DOF (Documento de Origem Florestal)** — não se aplica a Móveis (é do Madeiras).
- **Atendimento** — módulo **congelado**, nenhuma alteração permitida.

A Barão das Madeiras opera em paralelo com fluxo próprio (cor verde) e dados totalmente isolados.

---

## 13. Checklist diário do operador

- [ ] Empresa correta selecionada (Barão dos Móveis)
- [ ] Orçamentos do dia revisados
- [ ] OS em Produção acompanhadas
- [ ] OS em Aguardando Qualidade processadas (Realizar Qualidade → Aprovar e Finalizar)
- [ ] Entregas conferidas na Logística
- [ ] Lançamentos financeiros do dia registrados
- [ ] RH: presenças e ocorrências registradas
- [ ] Indicadores conferidos

---

## 14. FAQ

**1. Preciso criar entrega manualmente?**
Não. É automática após Aprovar e Finalizar.

**2. Onde aprovo a qualidade?**
Botão **Realizar Qualidade** na OS quando estiver em Aguardando Qualidade.

**3. Não vejo o botão Realizar Qualidade.**
Ele só aparece em Aguardando Qualidade. Verifique o status.

**4. Por que não vejo CRM no Móveis?**
O CRM interno está oculto — usamos CRM externo.

**5. Posso apagar lançamento financeiro errado?**
Não. Use estorno ou reclassificação.

**6. Posso criar usuário direto no Auth?**
Não. Use o fluxo de RH — a criação passa por edge function.

**7. Estou vendo dados do Madeiras.**
Errado. Troque a empresa para Barão dos Móveis no seletor. O isolamento é total.

**8. O sistema está congelado?**
Sim, desde 26/04/2026. Está liberado para uso. Mudanças exigem avaliação técnica prévia.

---

## 15. Status de congelamento

Fluxo **validado em produção assistida** e **congelado em 26/04/2026**. Operação liberada. Qualquer ajuste futuro deve passar por avaliação técnica antes de tocar em código, banco ou interface. A Barão das Madeiras segue em desenvolvimento ativo (escopo separado).
