/**
 * Base de conhecimento local da IA de Funções (Barão dos Móveis).
 * Sem rede, sem dependências externas. Busca por keywords + intents.
 * Estrutura espelha madeirasHelpKnowledge mas é totalmente independente.
 */

export interface KnowledgeEntry {
  id: string;
  title: string;
  intents: string[];
  keywords: string[];
  answer: string;
}

const normalize = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const knowledge: KnowledgeEntry[] = [
  // ===== Acesso e dashboard =====
  {
    id: "login",
    title: "Como fazer login",
    intents: ["fazer login", "entrar no sistema", "acessar"],
    keywords: ["login", "entrar", "acesso", "senha", "esqueci"],
    answer:
      "Para entrar no Barão Hub:\n\n1. Acesse a URL do sistema.\n2. Informe seu e-mail e senha.\n3. Se esquecer a senha, clique em 'Esqueci minha senha' para receber o link de redefinição.\n4. Após o login, selecione a empresa Barão dos Móveis no seletor de empresa.",
  },
  {
    id: "empresa-correta",
    title: "Como saber se estou na empresa certa",
    intents: ["empresa selecionada", "trocar empresa", "barao dos moveis"],
    keywords: ["empresa", "selecionar", "moveis", "madeiras", "trocar", "qual"],
    answer:
      "Sempre confira o nome da empresa exibido no topo do dashboard.\n\n1. Clique no seletor de empresa.\n2. Escolha Barão dos Móveis.\n3. Os dados de produtos, comercial, produção e financeiro passam a refletir esta empresa.",
  },
  {
    id: "dashboard",
    title: "Como navegar no dashboard",
    intents: ["dashboard", "tela inicial", "home"],
    keywords: ["dashboard", "home", "tela", "inicial", "modulos", "menu"],
    answer:
      "No dashboard você encontra:\n\n• Cards superiores: indicadores rápidos (faturamento, metas, alertas).\n• Seção 'Módulos do Sistema': acesso a Comercial, Produção, Logística, Financeiro, RH, Marketing e mais.\n• Botões 'Manual de Instruções PDF' e 'IA de Funções' (este aqui!) para apoio operacional.",
  },

  // ===== Gestão Interna =====
  {
    id: "gi-reuniao",
    title: "Como criar uma reunião",
    intents: ["criar reuniao", "nova reuniao", "agendar reuniao"],
    keywords: ["reuniao", "agendar", "criar", "marcar", "gestao"],
    answer:
      "Para criar uma reunião:\n\n1. Acesse Gestão Interna → Reuniões.\n2. Clique em Nova Reunião.\n3. Informe título, data, local, participantes e pauta.\n4. Salve.\n\nApós a reunião, registre a ata com decisões e próximos passos.",
  },
  {
    id: "gi-plano",
    title: "Como criar um plano de ação",
    intents: ["criar plano de acao", "novo plano", "5w2h"],
    keywords: ["plano", "acao", "5w2h", "tarefa", "responsavel"],
    answer:
      "Para criar um plano de ação:\n\n1. Acesse Gestão Interna → Planos de Ação.\n2. Clique em Novo Plano.\n3. Use o formato 5W2H: O quê, Por quê, Onde, Quando, Quem, Como, Quanto.\n4. Atribua responsável e prazo.\n5. Salve.",
  },
  {
    id: "gi-tarefas",
    title: "Como acompanhar tarefas e marcar como concluído",
    intents: ["acompanhar tarefa", "concluir tarefa"],
    keywords: ["tarefa", "acompanhar", "concluir", "status", "pendente"],
    answer:
      "Para acompanhar e concluir tarefas:\n\n1. Em Gestão Interna, filtre por responsável, status ou prazo.\n2. Atualize cada tarefa: Pendente → Em andamento → Concluída.\n3. Para concluir, abra o plano/tarefa, mude o status para Concluído e salve.",
  },

  // ===== Marketing =====
  {
    id: "mkt-campanha",
    title: "Como criar uma campanha",
    intents: ["criar campanha", "nova campanha", "campanha de marketing"],
    keywords: ["campanha", "criar", "marketing", "anuncio", "publico"],
    answer:
      "Para criar uma campanha:\n\n1. Acesse Marketing → Campanhas.\n2. Clique em Nova Campanha.\n3. Defina objetivo, público, orçamento, canais e período.\n4. Salve e ative a campanha.",
  },
  {
    id: "mkt-metricas",
    title: "Como acompanhar métricas (ROAS, CAC, CTR)",
    intents: ["acompanhar metricas", "roas cac ctr", "ver metricas"],
    keywords: ["metrica", "roas", "cac", "ctr", "resultado", "indicador"],
    answer:
      "Acompanhe as principais métricas em Marketing → Campanhas:\n\n• ROAS (receita ÷ investimento) — acima de 3 é saudável.\n• CAC (investimento ÷ novos clientes).\n• CTR (cliques ÷ impressões) — acima de 1% é bom.\n\nROAS baixo: revise oferta ou público. CAC alto: otimize o funil. CTR baixo: revise o criativo.",
  },
  {
    id: "mkt-demanda",
    title: "Geração de demanda com campanhas",
    intents: ["gerar demanda", "leads marketing"],
    keywords: ["demanda", "lead", "funil", "conversao", "venda"],
    answer:
      "Use campanhas para alimentar o funil comercial:\n\n1. Defina o objetivo da campanha (lead, venda direta).\n2. Acompanhe leads gerados.\n3. Verifique a conversão até o orçamento aprovado.\n4. Ajuste investimentos com base no ROAS por canal.",
  },

  // ===== Comercial =====
  {
    id: "criar-orcamento",
    title: "Como criar um orçamento",
    intents: ["criar orcamento", "novo orcamento", "fazer orcamento"],
    keywords: ["orcamento", "criar", "novo", "fazer", "comercial", "proposta"],
    answer:
      "Para criar um orçamento no Barão dos Móveis:\n\n1. Acesse Comercial → Orçamentos.\n2. Clique em Novo Orçamento.\n3. Selecione ou cadastre o cliente.\n4. Adicione os produtos com quantidade, medida e preço.\n5. Defina condições de pagamento e prazo.\n6. Salve.\n7. Gere o PDF para enviar ao cliente.\n8. Quando aprovado, mude o status para Aprovado: o sistema cria a OS e os lançamentos financeiros.",
  },
  {
    id: "adicionar-produtos-orc",
    title: "Como adicionar produtos ao orçamento",
    intents: ["adicionar produto orcamento", "produtos no orcamento"],
    keywords: ["adicionar", "produto", "orcamento", "item"],
    answer:
      "Para adicionar produtos:\n\n1. Dentro do orçamento, use a busca por nome, categoria ou medida.\n2. Confirme quantidade, valor unitário e total.\n3. Verifique se o produto está ativo no catálogo.\n4. Salve para atualizar o total do orçamento.",
  },
  {
    id: "gerar-pdf",
    title: "Como gerar PDF do orçamento",
    intents: ["gerar pdf", "pdf orcamento", "imprimir orcamento"],
    keywords: ["pdf", "imprimir", "gerar", "orcamento"],
    answer:
      "Para gerar o PDF:\n\n1. Acesse Comercial → Orçamentos.\n2. Abra o orçamento desejado.\n3. Clique em Gerar PDF.\n4. Revise os dados e envie ao cliente.",
  },
  {
    id: "aprovar-orcamento",
    title: "Como aprovar um orçamento",
    intents: ["aprovar orcamento", "converter em pedido", "gerar os"],
    keywords: ["aprovar", "aprovado", "converter", "pedido", "os", "ordem"],
    answer:
      "Para aprovar e converter em Ordem de Serviço:\n\n1. Abra o orçamento.\n2. Mude o status para Aprovado.\n3. O sistema cria automaticamente a OS em Produção.\n4. As parcelas financeiras são geradas conforme as condições de pagamento.\n5. Confira o financeiro logo após a aprovação.",
  },
  {
    id: "converter-pedido",
    title: "Como converter orçamento em pedido",
    intents: ["converter em pedido", "virar pedido"],
    keywords: ["converter", "pedido", "transformar", "aprovado"],
    answer:
      "A conversão em pedido é automática:\n\n1. Aprove o orçamento (status Aprovado).\n2. A OS é gerada em Produção.\n3. As parcelas são geradas em Financeiro.\n4. Acompanhe o pedido pelos módulos Produção e Logística.",
  },

  // ===== Produção / OS =====
  {
    id: "producao-os-ver",
    title: "Como visualizar Ordens de Serviço",
    intents: ["visualizar os", "ver os", "ordens de servico"],
    keywords: ["producao", "os", "ordem", "servico", "visualizar", "ver"],
    answer:
      "Para visualizar OS:\n\n1. Acesse Produção.\n2. Veja a lista com status, cliente e prazo.\n3. Clique em uma OS para ver detalhes: produtos, etapas e datas.",
  },
  {
    id: "producao-acompanhar",
    title: "Como acompanhar a produção",
    intents: ["acompanhar producao", "status producao"],
    keywords: ["acompanhar", "producao", "status", "andamento"],
    answer:
      "Para acompanhar a produção:\n\n1. Acesse Produção.\n2. Filtre por status: Aguardando, Em produção, Pronto, Entregue.\n3. Veja prazos críticos e atrasos no painel.",
  },
  {
    id: "producao-status",
    title: "Como alterar status da OS",
    intents: ["alterar status os", "atualizar producao"],
    keywords: ["status", "alterar", "atualizar", "os", "producao"],
    answer:
      "Para alterar o status:\n\n1. Abra a OS em Produção.\n2. Atualize o status conforme a etapa: Em produção, Pronto, Entregue.\n3. Salve.",
  },
  {
    id: "producao-finalizar",
    title: "Como finalizar a produção",
    intents: ["finalizar producao", "concluir os"],
    keywords: ["finalizar", "concluir", "pronto", "os", "producao"],
    answer:
      "Para finalizar:\n\n1. Quando a OS estiver pronta, marque o status como Pronto.\n2. A OS fica disponível para a Logística agendar a entrega.",
  },

  // ===== Logística =====
  {
    id: "log-acompanhar",
    title: "Como acompanhar entregas",
    intents: ["acompanhar entrega", "logistica entrega"],
    keywords: ["logistica", "entrega", "acompanhar", "rota"],
    answer:
      "Para acompanhar entregas:\n\n1. Acesse Logística.\n2. Veja entregas pendentes, em rota e concluídas.\n3. Clique em uma entrega para ver detalhes.",
  },
  {
    id: "log-status",
    title: "Como atualizar status da entrega",
    intents: ["atualizar entrega", "status entrega"],
    keywords: ["atualizar", "entrega", "status", "rota"],
    answer:
      "Para atualizar o status:\n\n1. Em Logística, abra a entrega.\n2. Atualize: Agendada → Em rota → Entregue ou Falha.\n3. Salve.",
  },
  {
    id: "log-rota",
    title: "Como ver pedidos em rota",
    intents: ["pedidos em rota", "ver rota"],
    keywords: ["rota", "pedido", "motorista", "veiculo"],
    answer:
      "Em Logística, o painel mostra os pedidos em rota com motorista, veículo e previsão de entrega. Use os filtros por data e status para localizar entregas específicas.",
  },
  {
    id: "log-confirmar",
    title: "Como confirmar entrega",
    intents: ["confirmar entrega"],
    keywords: ["confirmar", "entrega", "comprovante"],
    answer:
      "Para confirmar entrega:\n\n1. Abra a entrega em Logística.\n2. Marque como Entregue.\n3. Anexe o comprovante quando solicitado.\n4. O ciclo da venda é encerrado.",
  },

  // ===== RH =====
  {
    id: "rh-cadastro",
    title: "Como cadastrar colaborador",
    intents: ["cadastrar colaborador", "novo funcionario"],
    keywords: ["colaborador", "funcionario", "cadastrar", "rh", "admissao"],
    answer:
      "Para cadastrar um colaborador:\n\n1. Acesse RH → Funcionários.\n2. Clique em Novo Funcionário.\n3. Preencha dados pessoais, cargo, setor, salário e admissão.\n4. Anexe documentos.\n5. Salve.",
  },
  {
    id: "rh-presenca",
    title: "Controle de presença",
    intents: ["controle presenca", "registrar presenca"],
    keywords: ["presenca", "falta", "ponto", "atraso"],
    answer:
      "Para controlar presença:\n\n1. Em RH, registre presença diária ou por turno.\n2. Acompanhe faltas e atrasos no painel.\n3. Use o relatório mensal para fechamento.",
  },
  {
    id: "rh-horas",
    title: "Controle de horas",
    intents: ["controle horas", "horas extras"],
    keywords: ["hora", "extra", "trabalhada", "fechamento"],
    answer:
      "Para controlar horas:\n\n1. Lance horas trabalhadas e extras por colaborador.\n2. Acompanhe acúmulo no painel de RH.\n3. Use o relatório mensal para fechamento da folha.",
  },
  {
    id: "rh-indicadores",
    title: "Indicadores de equipe",
    intents: ["indicadores equipe", "produtividade rh"],
    keywords: ["indicador", "equipe", "produtividade", "absenteismo"],
    answer:
      "Em RH, acompanhe os indicadores principais:\n\n• Produtividade por colaborador.\n• Taxa de absenteísmo.\n• Horas extras acumuladas.\n\nUse esses dados para decisões sobre escala, contratação e treinamento.",
  },

  // ===== Produtos =====
  {
    id: "produto-cadastrar",
    title: "Como cadastrar um produto",
    intents: ["cadastrar produto", "novo produto", "criar produto"],
    keywords: ["produto", "cadastrar", "criar", "catalogo", "novo"],
    answer:
      "Para cadastrar um produto:\n\n1. Acesse Produtos.\n2. Clique em Novo Produto.\n3. Preencha nome, categoria, medidas, custo, preço de venda e estoque mínimo.\n4. Salve.\n\nDica: busque pelo nome antes de criar para evitar duplicidade.",
  },
  {
    id: "produto-editar",
    title: "Como editar ou buscar produto",
    intents: ["editar produto", "buscar produto"],
    keywords: ["editar", "buscar", "alterar", "produto", "encontrar"],
    answer:
      "Para editar um produto:\n\n1. Acesse Produtos.\n2. Use a busca por nome ou categoria.\n3. Clique sobre o produto.\n4. Altere os campos e salve.",
  },
  {
    id: "produto-categorias",
    title: "Como organizar categorias e medidas",
    intents: ["organizar categoria", "medidas produto"],
    keywords: ["categoria", "medida", "organizar", "agrupar"],
    answer:
      "Organize o catálogo:\n\n• Categorias agrupam produtos similares (Sofás, Mesas, Cadeiras).\n• Medidas padronizam dimensões para evitar duplicidade.\n• Sempre vincule o produto a uma categoria ao cadastrar.",
  },

  // ===== Estoque =====
  {
    id: "estoque-consultar",
    title: "Como consultar o estoque",
    intents: ["consultar estoque", "ver saldo"],
    keywords: ["estoque", "saldo", "consultar", "ver", "atual"],
    answer:
      "Para consultar o estoque:\n\n1. Acesse Estoque.\n2. Veja saldo total, valor de custo e venda, estoque crítico e movimentações.\n3. Use filtros por categoria para análise específica.",
  },
  {
    id: "estoque-entrada",
    title: "Como lançar entrada de estoque",
    intents: ["lancar entrada", "entrada de estoque"],
    keywords: ["entrada", "lancar", "estoque", "movimentacao", "compra"],
    answer:
      "Para lançar entrada:\n\n1. Acesse Estoque.\n2. Clique em Nova Movimentação → Entrada.\n3. Selecione o produto, informe quantidade e custo.\n4. Confirme.",
  },
  {
    id: "estoque-saida",
    title: "Como lançar saída de estoque",
    intents: ["lancar saida", "saida de estoque"],
    keywords: ["saida", "lancar", "estoque", "movimentacao", "baixa"],
    answer:
      "Para lançar saída:\n\n1. Acesse Estoque.\n2. Clique em Nova Movimentação → Saída.\n3. Selecione o produto e a quantidade.\n4. Confirme.",
  },
  {
    id: "estoque-ajuste",
    title: "Como fazer ajuste manual de estoque",
    intents: ["ajuste manual", "corrigir estoque", "inventario"],
    keywords: ["ajuste", "manual", "corrigir", "inventario", "divergencia"],
    answer:
      "Use o ajuste apenas para corrigir divergências de inventário:\n\n1. Em Estoque, clique em Ajuste Manual.\n2. Selecione o produto e informe a quantidade correta.\n3. Registre a justificativa.\n4. Confirme.",
  },
  {
    id: "estoque-conferencia",
    title: "Conferência de saldo",
    intents: ["conferir saldo", "contagem estoque"],
    keywords: ["conferir", "contagem", "saldo", "inventario"],
    answer:
      "Para conferir saldo:\n\n1. Faça contagens periódicas e compare com o saldo do sistema.\n2. Registre divergências via ajuste manual com justificativa clara.\n3. Use relatórios de movimentação para investigar diferenças.",
  },

  // ===== Fornecedores =====
  {
    id: "fornecedor-cadastrar",
    title: "Como cadastrar fornecedor",
    intents: ["cadastrar fornecedor", "novo fornecedor"],
    keywords: ["fornecedor", "cadastrar", "novo"],
    answer:
      "Para cadastrar um fornecedor:\n\n1. Acesse Fornecedores.\n2. Clique em Novo Fornecedor.\n3. Preencha razão social, CNPJ, telefone, e-mail e endereço.\n4. Salve.",
  },
  {
    id: "fornecedor-editar",
    title: "Como editar fornecedor",
    intents: ["editar fornecedor"],
    keywords: ["editar", "fornecedor", "alterar"],
    answer:
      "Para editar um fornecedor:\n\n1. Acesse Fornecedores.\n2. Clique sobre o fornecedor na lista.\n3. Atualize os campos necessários e salve.",
  },
  {
    id: "fornecedor-gestao",
    title: "Gestão de fornecedores",
    intents: ["gestao fornecedores"],
    keywords: ["gestao", "fornecedor", "vincular", "compra"],
    answer:
      "Gestão de fornecedores:\n\n• Vincule fornecedores em compras e despesas.\n• Acompanhe histórico de transações por fornecedor.\n• Mantenha o cadastro atualizado para emissão correta de documentos.",
  },

  // ===== Financeiro =====
  {
    id: "financeiro-receita",
    title: "Como lançar receita",
    intents: ["lancar receita", "nova receita"],
    keywords: ["receita", "lancar", "entrada", "financeiro", "recebimento"],
    answer:
      "Para lançar uma receita:\n\n1. Acesse Financeiro → Lançamentos.\n2. Clique em Nova Receita.\n3. Informe valor, plano de contas, centro de custo, forma de pagamento e vencimento.\n4. Salve.",
  },
  {
    id: "financeiro-despesa",
    title: "Como lançar despesa",
    intents: ["lancar despesa", "nova despesa"],
    keywords: ["despesa", "lancar", "saida", "financeiro", "pagamento"],
    answer:
      "Para lançar uma despesa:\n\n1. Acesse Financeiro → Lançamentos.\n2. Clique em Nova Despesa.\n3. Preencha valor, fornecedor, plano de contas e vencimento.\n4. Salve.",
  },
  {
    id: "financeiro-fluxo",
    title: "Como ver o fluxo de caixa",
    intents: ["ver fluxo de caixa", "consultar financeiro"],
    keywords: ["fluxo", "caixa", "financeiro", "ver", "consultar", "relatorio"],
    answer:
      "Para consultar o fluxo de caixa:\n\n1. Acesse Financeiro → Fluxo de Caixa.\n2. Filtre por período.\n3. Veja entradas e saídas, saldo e projeções.",
  },
  {
    id: "financeiro-parcelas",
    title: "Visualizar parcelas",
    intents: ["ver parcelas", "parcelas orcamento"],
    keywords: ["parcela", "parcelas", "aprovado", "orcamento", "vencimento"],
    answer:
      "Quando um orçamento é aprovado, as parcelas são geradas automaticamente:\n\n1. Acesse Financeiro → Lançamentos.\n2. Filtre pelo cliente do orçamento.\n3. Veja as parcelas com seus vencimentos.",
  },
  {
    id: "financeiro-plano-contas",
    title: "Como usar o plano de contas",
    intents: ["plano de contas", "usar plano contas"],
    keywords: ["plano", "contas", "categoria", "centro", "custo"],
    answer:
      "Use o plano de contas em todos os lançamentos:\n\n1. Sempre vincule o lançamento ao plano de contas correto.\n2. Use centros de custo para separar áreas (Comercial, Produção, Administrativo).\n3. Lançamentos sem classificação distorcem relatórios.",
  },

  // ===== Novos Fluxos e Auditoria =====
  {
    id: "fluxo-operacional",
    title: "Fluxo Operacional Ponta a Ponta",
    intents: ["fluxo operacional", "como funciona o sistema", "passo a passo sistema"],
    keywords: ["fluxo", "ponta", "operacao", "etapas", "processo"],
    answer:
      "O fluxo validado da Barão dos Móveis segue esta ordem:\n\n1. Comercial: Criação do Orçamento.\n2. PDF: Geração do documento para o cliente.\n3. Aprovação: O orçamento vira Pedido/OS e gera o Financeiro.\n4. Produção: Execução dos itens da OS.\n5. Qualidade: Inspeção final das peças.\n6. Logística: Roteirização e carregamento.\n7. Entrega: Finalização do ciclo no cliente.",
  },
  {
    id: "dre-fluxo-caixa",
    title: "DRE e Fluxo de Caixa",
    intents: ["ver dre", "ver fluxo de caixa", "projeção financeira"],
    keywords: ["dre", "caixa", "fluxo", "financeiro", "projeção", "lucro"],
    answer:
      "Acompanhe a saúde financeira em Financeiro:\n\n• Fluxo de Caixa: Entradas e saídas reais e previstas por dia/mês.\n• DRE: Visão de competência (receitas - despesas) para ver o lucro real.\n• Dica: Use o Plano de Contas corretamente para que o DRE reflita a realidade operacional.",
  },
  {
    id: "fila-revisao",
    title: "Fila de Revisão Manual",
    intents: ["revisao manual", "revisar lancamentos", "fila de revisao"],
    keywords: ["revisao", "fila", "manual", "classificacao", "pendente"],
    answer:
      "A Fila de Revisão Manual serve para validar lançamentos importados ou automáticos:\n\n1. Acesse Financeiro → Revisão.\n2. Veja os itens pendentes de classificação.\n3. Aprove ou corrija a categoria de cada item.\n4. Isso garante que seu DRE esteja sempre 100% correto.",
  },
  {
    id: "auditoria-item",
    title: "Histórico e Auditoria por Item",
    intents: ["ver historico item", "auditoria lancamento", "quem alterou"],
    keywords: ["historico", "auditoria", "item", "alteracao", "log"],
    answer:
      "Cada lançamento financeiro possui um histórico rastreável:\n\n1. No Financeiro, clique no ícone de 'Histórico' (relógio) ao lado de um item.\n2. Veja quem criou, quem alterou a categoria e quando.\n3. O sistema registra a categoria antiga (vermelho) e a nova (verde).",
  },
  {
    id: "restricao-dados",
    title: "Isolamento de Dados (Segurança)",
    intents: ["ver dados madeiras", "seguranca dados", "outra empresa"],
    keywords: ["isolamento", "seguranca", "outra", "empresa", "madeiras", "acesso"],
    answer:
      "O sistema garante isolamento total:\n\n• Usuários da Barão dos Móveis NÃO visualizam dados da Barão das Madeiras.\n• Financeiro, Estoque e Produção são 100% separados por empresa.\n• A IA também respeita este isolamento e nunca revelará dados de outra unidade.",
  },
  {
    id: "boas-praticas",
    title: "O que NÃO fazer no sistema",
    intents: ["boas praticas", "pode apagar", "categoria legado"],
    keywords: ["apagar", "excluir", "legado", "proibido", "cuidado"],
    answer:
      "Diretrizes importantes para integridade dos dados:\n\n1. NÃO use categorias marcadas como 'LEGADO'. Elas servem apenas para histórico antigo.\n2. NÃO apague lançamentos para corrigir erros; use o estorno ou a reclassificação.\n3. SEMPRE siga o fluxo comercial para que a OS e o Financeiro nasçam integrados.",
  },

  // ===== Ampliação v3 — Fluxo congelado e cobertura completa de módulos =====
  {
    id: "producao-qualidade",
    title: "Como aprovar a qualidade da OS",
    intents: ["realizar qualidade", "aprovar qualidade", "checklist qualidade"],
    keywords: ["qualidade", "checklist", "aprovar", "finalizar", "realizar", "aguardando"],
    answer:
      "Quando a OS estiver no status Aguardando Qualidade:\n\n1. Acesse Produção e localize a OS.\n2. Clique no botão Realizar Qualidade (ele só aparece neste status).\n3. Preencha todos os itens do checklist de qualidade.\n4. Clique em Aprovar e Finalizar.\n\nA OS é finalizada, o controle de qualidade é registrado e a entrega é criada automaticamente na Logística.",
  },
  {
    id: "producao-entrega-auto",
    title: "A entrega é criada sozinha após aprovar a qualidade",
    intents: ["criar entrega manual", "entrega automatica", "logistica automatica"],
    keywords: ["entrega", "automatica", "manual", "logistica", "criada", "pending"],
    answer:
      "Não crie entrega manualmente no Móveis. Ao clicar em Aprovar e Finalizar dentro do checklist de qualidade:\n\n• A OS muda para finalizado.\n• Os itens passam para concluído.\n• A entrega nasce automaticamente na Logística com status pending.\n• A entrega mantém o vínculo com o pedido comercial.\n• A observação carrega o ID da OS.\n\nSe a entrega já existir para o pedido, o sistema NÃO duplica. Se a OS não tiver pedido comercial vinculado, a liberação é bloqueada.",
  },
  {
    id: "posvenda-acompanhar",
    title: "Como acompanhar o Pós-venda",
    intents: ["pos venda", "acompanhar cliente", "satisfacao"],
    keywords: ["posvenda", "pos-venda", "cliente", "acompanhamento", "satisfacao"],
    answer:
      "No módulo Comercial → Pós-venda você acompanha clientes após a entrega:\n\n1. Filtre por período ou cliente.\n2. Registre contatos, pesquisas de satisfação e ocorrências.\n3. Acione o time responsável para tratativas.\n\nO Pós-venda alimenta indicadores de relacionamento e ajuda na retenção.",
  },
  {
    id: "indicacoes-registrar",
    title: "Como registrar uma indicação",
    intents: ["indicacao cliente", "registrar indicacao", "indicar"],
    keywords: ["indicacao", "indicar", "parceiro", "recomendacao"],
    answer:
      "No módulo Comercial → Indicações:\n\n1. Clique em Nova Indicação.\n2. Informe quem indicou e o cliente indicado.\n3. Vincule (se houver) ao orçamento ou pedido gerado.\n4. Acompanhe a conversão.\n\nAs indicações alimentam relatórios de origem de vendas.",
  },
  {
    id: "gestao-indicadores",
    title: "Onde vejo os indicadores da operação",
    intents: ["indicadores", "kpi", "metas", "gestao"],
    keywords: ["indicadores", "kpi", "metas", "graficos", "dashboard"],
    answer:
      "Em Gestão → Indicadores você acompanha KPIs gerais (vendas, produção, financeiro, logística). Use os filtros de período e responsável. Os dados respeitam o isolamento por empresa (somente Barão dos Móveis).",
  },
  {
    id: "gestao-direcionamento",
    title: "Como usar o Direcionamento estratégico",
    intents: ["direcionamento", "planejamento", "estrategia"],
    keywords: ["direcionamento", "estrategia", "planejamento", "objetivo"],
    answer:
      "Em Gestão → Direcionamento, registre objetivos estratégicos, metas e direcionadores. Vincule planos de ação (5W2H) e acompanhe a execução pelos indicadores.",
  },
  {
    id: "gestao-parceiros",
    title: "Como cadastrar e consultar parceiros",
    intents: ["parceiros", "cadastrar parceiro", "consultar parceiro"],
    keywords: ["parceiro", "cadastro", "rede", "fornecedor parceiro"],
    answer:
      "Em Gestão → Parceiros, cadastre parceiros estratégicos (não confundir com Fornecedores). Informe contato, segmento e observações. Útil para indicações, convênios e ações conjuntas.",
  },
  {
    id: "plataforma-integracoes",
    title: "Como configurar Integrações (WhatsApp, n8n, Evo)",
    intents: ["integracoes", "whatsapp", "n8n", "evolution"],
    keywords: ["integracao", "whatsapp", "n8n", "evo", "webhook", "api"],
    answer:
      "Em Plataforma → Integrações:\n\n1. Escolha a integração (WhatsApp/Evo, n8n, etc.).\n2. Informe URL, token e parâmetros solicitados.\n3. Salve e teste a conexão.\n\nAs credenciais ficam armazenadas com segurança. Em caso de falha, verifique o token e a URL do provedor.",
  },
  {
    id: "plataforma-configuracoes",
    title: "Configurações de empresa, usuários e papéis",
    intents: ["configuracoes", "usuarios", "papeis", "permissoes"],
    keywords: ["configuracoes", "usuarios", "papel", "permissao", "empresa", "perfil"],
    answer:
      "Em Plataforma → Configurações você ajusta dados da empresa, gerencia usuários e atribui papéis (superadmin, admin, manager, user). Cada papel define o nível de acesso aos módulos. Alterações de papel só por admin/superadmin.",
  },
  {
    id: "catalogo-consultar",
    title: "Como consultar o Catálogo",
    intents: ["catalogo", "consultar produtos", "vitrine"],
    keywords: ["catalogo", "vitrine", "produto", "consulta"],
    answer:
      "Em Operacional → Catálogo você consulta produtos disponíveis para venda no Barão dos Móveis. Use a busca por nome, SKU ou categoria. O Catálogo reflete o cadastro de Produtos/Estoque.",
  },
  {
    id: "modulos-ocultos-moveis",
    title: "Por que não vejo CRM, Precificação Móveis, DOF ou Atendimento?",
    intents: ["crm sumiu", "precificacao moveis", "dof", "atendimento", "modulo nao aparece"],
    keywords: ["crm", "precificacao", "dof", "atendimento", "oculto", "nao aparece"],
    answer:
      "No Barão dos Móveis, alguns módulos foram intencionalmente ocultados ou congelados:\n\n• CRM interno: oculto — usamos CRM externo.\n• Precificação Móveis: oculto no go-live.\n• DOF (Documento de Origem Florestal): não se aplica ao Móveis.\n• Atendimento: módulo CONGELADO; nenhuma alteração é permitida nele.\n\nSe precisar de qualquer um desses recursos, fale com a administração.",
  },
  {
    id: "freeze-status",
    title: "O sistema do Móveis está congelado?",
    intents: ["congelado", "freeze", "alteracao moveis"],
    keywords: ["congelado", "freeze", "bloqueado", "alteracao"],
    answer:
      "Sim. O Barão dos Móveis foi congelado em 26/04/2026 após a validação assistida em produção. O sistema está liberado para uso operacional, mas nenhuma alteração de código, banco ou fluxo é feita sem avaliação técnica prévia. Bugs ou pedidos de melhoria devem ser registrados pelo canal oficial.",
  },
];

export interface FindResult {
  entry: KnowledgeEntry;
  score: number;
}

function scoreEntry(q: string, tokens: string[], entry: KnowledgeEntry): number {
  let score = 0;
  for (const intent of entry.intents) {
    const ni = normalize(intent);
    if (q.includes(ni)) score += 6;
    else {
      const itoks = ni.split(" ");
      const hits = itoks.filter((t) => tokens.includes(t)).length;
      if (hits >= 2) score += 3;
    }
  }
  for (const kw of entry.keywords) {
    const nk = normalize(kw);
    if (tokens.includes(nk)) score += 2;
    else if (q.includes(nk)) score += 1;
  }
  const nt = normalize(entry.title);
  for (const t of tokens) if (nt.includes(t)) score += 0.5;
  return score;
}

export function findAnswer(query: string): FindResult | null {
  const q = normalize(query);
  if (!q) return null;
  const tokens = q.split(" ").filter(Boolean);

  let best: FindResult | null = null;
  for (const entry of knowledge) {
    const score = scoreEntry(q, tokens, entry);
    if (!best || score > best.score) best = { entry, score };
  }
  if (!best || best.score < 2) return null;
  return best;
}

export function searchKnowledge(query: string, limit = 3): KnowledgeEntry[] {
  const q = normalize(query);
  if (!q) return [];
  const tokens = q.split(" ").filter(Boolean);

  const scored: { entry: KnowledgeEntry; score: number }[] = [];
  for (const entry of knowledge) {
    const score = scoreEntry(q, tokens, entry);
    if (score >= 1) scored.push({ entry, score });
  }
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map((s) => s.entry);
}

export const QUICK_SUGGESTIONS = [
  "Como criar orçamento?",
  "Como gerar PDF?",
  "Como aprovar orçamento?",
  "Como converter em pedido?",
  "Como acompanhar produção?",
  "Como usar logística?",
  "Como cadastrar colaborador?",
  "Como lançar estoque?",
  "Como ver financeiro?",
  "O que é Fila de Revisão?",
  "Como ver a auditoria de um item?",
  "Qual o fluxo do sistema?",
  "Posso usar categoria LEGADO?",
];

export const FALLBACK_ANSWER =
  "Ainda não encontrei essa função no manual. Verifique com o administrador do sistema ou consulte o Manual de Instruções PDF.";

export const OFF_TOPIC_ANSWER =
  "Sou o assistente do Barão dos Móveis e respondo apenas sobre funções do sistema (orçamentos, produção, logística, estoque, financeiro, RH, marketing, gestão interna). Reformule sua pergunta nesse contexto.";

export const TOO_SHORT_ANSWER =
  "Não entendi. Descreva em uma frase o que você quer fazer no sistema, ex: 'como aprovar um orçamento'.";

export const OFF_TOPIC_TERMS: string[] = [
  "clima", "tempo hoje", "previsao", "futebol", "jogo", "time", "campeonato",
  "politica", "eleicao", "presidente", "governo",
  "piada", "anedota", "namoro", "namorada", "namorado", "amor",
  "bitcoin", "cripto", "acao bolsa", "bolsa de valores", "investimento pessoal",
  "chatgpt", "openai", "gemini", "claude",
  "codigo", "programacao", "javascript", "python", "react",
  "traduz", "traducao", "ingles", "espanhol",
  "musica", "cantor", "filme", "serie", "novela",
  "noticia", "horoscopo", "signo", "religiao", "biblia",
  "receita de", "comida", "cozinhar", "bolo", "churrasco",
  "viagem", "hotel", "passagem",
];

const EXTRA_IN_SCOPE = [
  "barao", "moveis", "sistema", "modulo", "modulos", "hub", "tela",
  "botao", "cadastro", "relatorio", "usuario", "permissao", "menu",
  "comercial", "produtos", "produto", "estoque", "financeiro",
  "producao", "logistica", "rh", "marketing", "fornecedor", "cliente",
  "orcamento", "pedido", "os", "pdf", "manual", "campanha", "reuniao",
  "plano", "tarefa", "colaborador", "funcionario", "entrega",
];

export const IN_SCOPE_VOCABULARY: Set<string> = (() => {
  const set = new Set<string>();
  for (const e of knowledge) {
    for (const k of e.keywords) set.add(normalize(k));
    for (const i of e.intents) {
      for (const t of normalize(i).split(" ")) {
        if (t.length >= 3) set.add(t);
      }
    }
  }
  for (const t of EXTRA_IN_SCOPE) set.add(normalize(t));
  return set;
})();

export type QueryKind = "empty" | "off_topic" | "in_scope";

export function classifyQuery(query: string): { kind: QueryKind } {
  const q = normalize(query);
  const letters = q.replace(/[^a-z]/g, "");
  if (!q || letters.length < 2) return { kind: "empty" };

  const tokens = q.split(" ").filter(Boolean);
  const hasInScope = tokens.some((t) => IN_SCOPE_VOCABULARY.has(t));

  const hasOffTopic = OFF_TOPIC_TERMS.some((term) => {
    const nt = normalize(term);
    return nt.includes(" ") ? q.includes(nt) : tokens.includes(nt);
  });

  if (hasOffTopic && !hasInScope) return { kind: "off_topic" };
  if (!hasInScope) return { kind: "off_topic" };
  return { kind: "in_scope" };
}
