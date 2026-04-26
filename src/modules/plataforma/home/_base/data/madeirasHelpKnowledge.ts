/**
 * Base de conhecimento local da IA de Funções (Barão das Madeiras).
 * Sem rede, sem dependências externas. Busca por keywords + intents.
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
  {
    id: "login",
    title: "Como fazer login",
    intents: ["fazer login", "entrar no sistema", "acessar"],
    keywords: ["login", "entrar", "acesso", "senha", "esqueci"],
    answer:
      "Para entrar no Barão Hub:\n\n1. Acesse a URL do sistema.\n2. Informe seu e-mail e senha.\n3. Se esquecer a senha, clique em 'Esqueci minha senha' para receber o link de redefinição.\n4. Após o login, selecione a empresa Barão das Madeiras no seletor de empresa.",
  },
  {
    id: "empresa-correta",
    title: "Como saber se estou na empresa certa",
    intents: ["empresa selecionada", "trocar empresa", "barao das madeiras"],
    keywords: ["empresa", "selecionar", "madeiras", "moveis", "trocar", "qual"],
    answer:
      "Sempre confira o nome da empresa exibido no topo do dashboard.\n\n1. Clique no seletor de empresa.\n2. Escolha Barão das Madeiras.\n3. Os dados de estoque, financeiro e produtos passam a refletir esta empresa.",
  },
  {
    id: "dashboard",
    title: "Como navegar no dashboard",
    intents: ["dashboard", "tela inicial", "home"],
    keywords: ["dashboard", "home", "tela", "inicial", "modulos", "menu"],
    answer:
      "No dashboard você encontra:\n\n• Cards superiores: indicadores rápidos (faturamento, metas, alertas).\n• Seção 'Módulos do Sistema': acesso a Comercial, Produção, Estoque, Financeiro, RH e mais.\n• Botões 'Manual de Instruções PDF' e 'IA de Funções' (este aqui!) para apoio operacional.",
  },
  {
    id: "cliente-pf",
    title: "Cadastrar cliente Pessoa Física",
    intents: ["cadastrar cliente pf", "novo cliente fisica"],
    keywords: ["cliente", "pf", "fisica", "cpf", "cadastrar"],
    answer:
      "Para cadastrar um cliente Pessoa Física:\n\n1. Acesse Comercial → Clientes.\n2. Clique em Novo Cliente.\n3. Selecione Pessoa Física.\n4. Preencha nome completo, CPF, telefone (com DDD) e endereço.\n5. Salve.",
  },
  {
    id: "cliente-pj",
    title: "Cadastrar cliente Pessoa Jurídica",
    intents: ["cadastrar cliente pj", "novo cliente juridica"],
    keywords: ["cliente", "pj", "juridica", "cnpj", "empresa", "cadastrar"],
    answer:
      "Para cadastrar um cliente Pessoa Jurídica:\n\n1. Acesse Comercial → Clientes.\n2. Clique em Novo Cliente.\n3. Selecione Pessoa Jurídica.\n4. Preencha razão social, nome fantasia, CNPJ, IE, telefone e endereço.\n5. Salve.",
  },
  {
    id: "criar-orcamento",
    title: "Como criar um orçamento",
    intents: ["criar orcamento", "novo orcamento", "fazer orcamento"],
    keywords: ["orcamento", "criar", "novo", "fazer", "comercial", "proposta"],
    answer:
      "Para criar um orçamento no Barão das Madeiras:\n\n1. Acesse Comercial → Orçamentos.\n2. Clique em Novo Orçamento.\n3. Selecione ou cadastre o cliente.\n4. Adicione os produtos com quantidade, medida e preço.\n5. Defina condições de pagamento e prazo.\n6. Salve.\n7. Gere o PDF para enviar ao cliente.\n8. Quando aprovado, mude o status para Aprovado: o sistema cria a OS e os lançamentos financeiros.",
  },
  {
    id: "gerar-pdf",
    title: "Como gerar PDF de orçamento",
    intents: ["gerar pdf", "pdf orcamento", "imprimir orcamento"],
    keywords: ["pdf", "imprimir", "gerar", "orcamento"],
    answer:
      "Para gerar o PDF do orçamento:\n\n1. Acesse Comercial → Orçamentos.\n2. Abra o orçamento desejado.\n3. Clique em Gerar PDF.\n4. Revise os dados e envie ao cliente.",
  },
  {
    id: "aprovar-orcamento",
    title: "Como aprovar um orçamento",
    intents: ["aprovar orcamento", "converter em pedido", "gerar os"],
    keywords: ["aprovar", "aprovado", "converter", "pedido", "os", "ordem"],
    answer:
      "Para aprovar e converter em Ordem de Serviço:\n\n1. Abra o orçamento.\n2. Mude o status para Aprovado.\n3. O sistema cria automaticamente a OS em Produção.\n4. Os lançamentos financeiros (parcelas) são gerados conforme as condições de pagamento.\n5. Confira o financeiro logo após a aprovação.",
  },
  {
    id: "produto-cadastrar",
    title: "Como cadastrar um produto",
    intents: ["cadastrar produto", "novo produto", "criar produto"],
    keywords: ["produto", "cadastrar", "criar", "catalogo", "novo"],
    answer:
      "Para cadastrar um produto:\n\n1. Acesse Produtos.\n2. Clique em Novo Produto.\n3. Preencha nome, categoria, essência (madeira), bitola e comprimento.\n4. Defina custo, preço de venda e estoque mínimo.\n5. Salve.\n\nDica: use a busca antes de criar para evitar duplicidade.",
  },
  {
    id: "produto-editar",
    title: "Como editar ou buscar produto",
    intents: ["editar produto", "buscar produto"],
    keywords: ["editar", "buscar", "alterar", "produto", "encontrar"],
    answer:
      "Para editar um produto:\n\n1. Acesse Produtos.\n2. Use a busca por nome, categoria ou essência.\n3. Clique sobre o produto na lista.\n4. Altere os campos necessários e salve.",
  },
  {
    id: "estoque-consultar",
    title: "Como consultar o estoque",
    intents: ["consultar estoque", "ver saldo", "estoque atual"],
    keywords: ["estoque", "saldo", "consultar", "ver", "atual"],
    answer:
      "Para consultar o estoque:\n\n1. Acesse Estoque.\n2. O dashboard mostra total de produtos, valor de custo e venda, estoque crítico e movimentações da semana.\n3. Use a lista hierárquica para ver detalhes por bitola e comprimento.",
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
      "Para lançar saída:\n\n1. Acesse Estoque.\n2. Clique em Nova Movimentação → Saída.\n3. Selecione o produto e a quantidade.\n4. Confirme.\n\nObs: para madeira bruta, confira o DOF antes da saída.",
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
    id: "dof-o-que-e",
    title: "O que é DOF",
    intents: ["o que e dof", "para que serve dof"],
    keywords: ["dof", "documento", "origem", "florestal", "o que"],
    answer:
      "O DOF (Documento de Origem Florestal) comprova a origem legal da madeira. Toda saída de madeira bruta deve estar amparada por DOF.",
  },
  {
    id: "dof-cadastrar",
    title: "Como cadastrar lote DOF",
    intents: ["cadastrar dof", "novo lote dof"],
    keywords: ["dof", "cadastrar", "lote", "carga", "novo"],
    answer:
      "Para cadastrar um lote DOF:\n\n1. Acesse Estoque → DOF.\n2. Clique em Cadastrar DOF.\n3. Preencha número do DOF, fornecedor, data e arquivo (se houver).\n4. Adicione as cargas: espécie, volume e medidas.\n5. Salve.",
  },
  {
    id: "dof-fifo",
    title: "Como funciona FIFO no DOF",
    intents: ["fifo dof", "ordem de baixa dof"],
    keywords: ["fifo", "dof", "ordem", "baixa", "antigo"],
    answer:
      "O sistema baixa do DOF mais antigo primeiro (FIFO).\n\n1. Acesse Estoque → DOF.\n2. Clique em Processar Saída DOF.\n3. Informe espécie e volume.\n4. O saldo é atualizado automaticamente, começando pelo lote mais antigo.",
  },
  {
    id: "producao-os",
    title: "Como acompanhar Ordens de Serviço",
    intents: ["acompanhar os", "producao", "ordem de servico"],
    keywords: ["producao", "os", "ordem", "servico", "status", "acompanhar"],
    answer:
      "Para acompanhar a produção:\n\n1. Acesse Produção.\n2. Veja a lista de Ordens de Serviço.\n3. Clique em uma OS para ver produtos vinculados, datas e status.\n4. Atualize o status conforme a etapa: Em produção, Pronto, Entregue.",
  },
  {
    id: "logistica",
    title: "Como acompanhar entregas",
    intents: ["acompanhar entrega", "logistica", "status de entrega"],
    keywords: ["logistica", "entrega", "status", "rota", "acompanhar"],
    answer:
      "Para acompanhar entregas:\n\n1. Acesse Logística.\n2. Veja entregas pendentes e em andamento.\n3. Clique em uma entrega para ver detalhes.\n4. Atualize o status: Em rota, Entregue, Falha.",
  },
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
    title: "Parcelas de orçamento aprovado",
    intents: ["parcelas", "parcelas orcamento aprovado"],
    keywords: ["parcela", "parcelas", "aprovado", "orcamento", "vencimento"],
    answer:
      "Quando um orçamento é aprovado, o sistema gera as parcelas automaticamente conforme a condição de pagamento:\n\n1. Acesse Financeiro → Lançamentos.\n2. Filtre pelo cliente do orçamento.\n3. Veja as parcelas geradas com seus vencimentos.",
  },
  {
    id: "fornecedor",
    title: "Como cadastrar fornecedor",
    intents: ["cadastrar fornecedor", "novo fornecedor"],
    keywords: ["fornecedor", "cadastrar", "novo", "editar", "vincular"],
    answer:
      "Para cadastrar um fornecedor:\n\n1. Acesse Fornecedores.\n2. Clique em Novo Fornecedor.\n3. Preencha razão social, CNPJ, telefone, e-mail e endereço.\n4. Salve.\n\nPara editar, clique sobre o fornecedor na lista. O fornecedor pode ser vinculado em compras, DOF e despesas.",
  },
  {
    id: "rh",
    title: "Recursos Humanos",
    intents: ["recursos humanos", "rh"],
    keywords: ["rh", "funcionario", "candidato", "documento", "humano"],
    answer:
      "No módulo RH você gerencia:\n\n• Funcionários (cadastro, histórico, documentos).\n• Candidatos (processos seletivos).\n• Documentos pessoais e contratuais.\n\nAcesse RH no menu lateral e selecione a área desejada.",
  },
  {
    id: "marketing",
    title: "Marketing",
    intents: ["marketing", "post", "criativo"],
    keywords: ["marketing", "post", "criativo", "copy", "calendario", "planner"],
    answer:
      "No módulo Marketing você encontra:\n\n• Planner de conteúdo.\n• Geração de criativos.\n• Copywriting com IA.\n• Calendário de posts.\n\nAcesse Marketing no menu lateral.",
  },
  {
    id: "gestao-interna",
    title: "Gestão Interna",
    intents: ["gestao interna", "reuniao", "ata"],
    keywords: ["gestao", "interna", "reuniao", "ata", "processo"],
    answer:
      "Em Gestão Interna você gerencia:\n\n• Reuniões e agendas.\n• Atas com decisões e responsáveis.\n• Processos internos da empresa.",
  },
  {
    id: "produto-nao-aparece",
    title: "Produto não aparece",
    intents: ["produto nao aparece", "nao encontro produto"],
    keywords: ["nao", "aparece", "produto", "sumiu", "encontro"],
    answer:
      "Se um produto não aparece:\n\n1. Confira a empresa selecionada no topo.\n2. Limpe filtros de busca.\n3. Verifique se o produto está ativo.\n4. Use a busca por nome, categoria ou essência.",
  },
  {
    id: "financeiro-nao-aparece",
    title: "Financeiro não apareceu após aprovação",
    intents: ["financeiro nao aparece", "parcelas nao geradas"],
    keywords: ["financeiro", "nao", "aparece", "parcela", "aprovado", "gerou"],
    answer:
      "Se o financeiro de um orçamento aprovado não apareceu:\n\n1. Confira se o status está realmente como Aprovado.\n2. Atualize a página.\n3. Verifique a empresa selecionada.\n4. Se persistir, contate o administrador do sistema.",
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
  // Boost leve por match no título
  const nt = normalize(entry.title);
  for (const t of tokens) if (nt.includes(t)) score += 0.5;
  return score;
}

/**
 * Busca permissiva: retorna até `limit` entradas com score >= 1,
 * ordenadas por relevância. Útil para sugerir alternativas quando
 * `findAnswer` não atinge o threshold de match exato.
 */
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

export function findAnswer(query: string): FindResult | null {
  const q = normalize(query);
  if (!q) return null;
  const tokens = q.split(" ").filter(Boolean);

  let best: FindResult | null = null;
  for (const entry of knowledge) {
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
    if (!best || score > best.score) best = { entry, score };
  }

  if (!best || best.score < 2) return null;
  return best;
}

export const QUICK_SUGGESTIONS = [
  "Como criar um orçamento?",
  "Como gerar PDF?",
  "Como cadastrar produto?",
  "Como usar DOF?",
  "Como lançar estoque?",
  "Como ver o financeiro?",
  "Como cadastrar fornecedor?",
];

export const FALLBACK_ANSWER =
  "Ainda não encontrei essa função no manual. Verifique com o administrador do sistema ou consulte o Manual de Instruções PDF.";

export const OFF_TOPIC_ANSWER =
  "Sou o assistente do Barão das Madeiras e respondo apenas sobre funções do sistema (orçamentos, produtos, estoque, DOF, financeiro, produção, logística, RH, marketing). Reformule sua pergunta nesse contexto.";

export const TOO_SHORT_ANSWER =
  "Não entendi. Descreva em uma frase o que você quer fazer no sistema, ex: 'como aprovar um orçamento'.";

// Termos que claramente NÃO pertencem ao escopo operacional do sistema.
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

// Vocabulário in-scope construído a partir das entradas + termos institucionais.
const EXTRA_IN_SCOPE = [
  "barao", "madeiras", "sistema", "modulo", "modulos", "hub", "tela",
  "botao", "cadastro", "relatorio", "usuario", "permissao", "menu",
  "comercial", "produtos", "produto", "estoque", "dof", "financeiro",
  "producao", "logistica", "rh", "marketing", "fornecedor", "cliente",
  "orcamento", "pedido", "os", "pdf", "manual",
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
