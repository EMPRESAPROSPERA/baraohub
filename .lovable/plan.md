
# Material Visual: Financeiro e RH — Barão das Madeiras

## Objetivo
Criar **2 mapas mentais visuais em alta resolução** (PNG, ~2400x1600px) que você possa usar para **apresentar e explicar** os módulos Financeiro e RH do Barão das Madeiras. Sem alterações de código.

## Entregáveis
Dois arquivos salvos em `/mnt/documents/`:

1. **`mapa_mental_financeiro_madeiras.png`** — Mapa mental do módulo Financeiro
2. **`mapa_mental_rh_madeiras.png`** — Mapa mental do módulo RH

## Conteúdo do Mapa — FINANCEIRO (centro: "Financeiro Barão das Madeiras")

Ramos principais (baseados no que existe no sistema):

- **Dashboard Gerencial** — visão executiva, KPIs, indicadores
- **Contas a Pagar / Receber** — lançamentos, vencimentos, baixas
- **Fluxo de Caixa** — entradas, saídas, saldo, projeção visual
- **DRE** — Gerencial (realizado) e Projetada
- **Planejamento Financeiro** — metas mensais, orçamento
- **Configurações** — formas de pagamento, condições, matriz, regras de comissão
- **Importadores** — extrato bancário, importação em lote
- **Assistente Financeiro (IA)** — apoio analítico
- **Precificação** — custo, margem, markup, cenários (agressivo/balanceado/premium)

## Conteúdo do Mapa — RH (centro: "RH Barão das Madeiras")

- **Funcionários** — cadastro, edição, histórico, documentos
- **Candidatos** — cadastro, currículo (upload), pool de talentos
- **Processo Seletivo** — pipeline, etapas, estatísticas
- **Entrevistas** — agendamento, formulário, avaliação
- **Credenciais & Acessos** — monitor de credenciais, criação de usuário (edge function)
- **Relatórios de RH** — indicadores de pessoas
- **Papéis (Roles)** — sistema oficial de 10 roles (superadmin, admin, manager, user…)

## Estilo Visual

- Paleta **verde** (padrão Barão das Madeiras conforme regra do projeto)
- Layout radial/mapa mental clássico: nó central + ramos coloridos + sub-tópicos
- Tipografia limpa e hierarquia clara (título grande, ramos médios, folhas pequenas)
- Ícones simples (formas geométricas) para cada ramo
- Fundo claro com nós em tons de verde graduados
- Alta resolução para projeção/impressão

## Como será gerado (técnico)

Script Python usando **matplotlib** (já disponível no sandbox):
- Layout radial calculado por trigonometria
- Curvas Bézier suaves conectando nó central → ramos → folhas
- Caixas arredondadas com sombra sutil
- Salvo em PNG 300 DPI

## QA
Após gerar, vou abrir cada PNG, verificar legibilidade, sobreposições e contraste, e ajustar se necessário antes de entregar.

## Fora do escopo
- Nenhuma alteração de código, banco ou UI do sistema
- Não toca em Móveis (congelado)
