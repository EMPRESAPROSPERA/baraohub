## Objetivo

1. Trocar o comportamento do botão "Manual de Instruções PDF": em vez de baixar/abrir em nova aba, abrir um **popup (Dialog)** com o PDF embutido para consulta. Dentro do popup, manter um botão de **Download**.
2. **Regerar o PDF** cobrindo TODOS os módulos do sistema Barão das Madeiras, com explicações detalhadas de cada submódulo, passo a passo de uso e dicas operacionais.

Mudança 100% isolada no Barão das Madeiras. Nada toca no Móveis, banco, RPCs, RLS, rotas ou outros módulos.

## Módulos confirmados no sistema (auditoria do código)

Estrutura real em `src/modules/`:

- **Gestão Interna** (`gestao`): Reuniões, Atas, Plano de Ação (5W2H), Relatórios IA
- **Marketing** (`marketing`): Planner, Copywriter IA, Criativos, Garimpo, Calendário de Posts
- **Comercial** (`comercial`): Clientes (PF/PJ), Orçamentos, Propostas, Pós-venda, PDF, Aprovação → OS
- **Operacional / Catálogo** (`operacional/catalogo`): Catálogo de produtos, categorias, essências
- **Operacional / Estoque** (`operacional/estoque`): Inventário, Movimentações, Ajustes, **DOF** (cadastro, FIFO, lotes), alertas de estoque
- **Operacional / Fornecedores** (`operacional/fornecedores`): Cadastro, Cotações, Pedidos, Avaliação
- **Operacional / Produção** (`operacional/producao`): Ordens de Serviço, Qualidade, Cronograma, Recursos
- **Operacional / Logística** (`operacional/logistica`): Rotas, Rastreamento, Frota, Custos
- **Financeiro** (`financeiro`): Lançamentos (receita/despesa), Fluxo de Caixa, Contas a Pagar, Contas a Receber, DRE, Configurações Financeiras (plano de contas, centro de custo, formas de pagamento)
- **RH** (`gestao/rh` ou similar): Funcionários, Ponto, Folha, Treinamentos, Documentos, Candidatos
- **Plataforma / Configurações** (`plataforma/configuracoes`): Empresas, Usuários, Permissões, Integrações
- **Plataforma / Integrações** (`plataforma/integracoes`): WhatsApp, e-mail, APIs externas
- **Plataforma / Sistema** (`plataforma/sistema`): Auditoria, logs, manutenção
- **Automações** (`automations`): Workflows e gatilhos automáticos
- **Atendimento** (`plataforma/atendimento`): canais e tickets

## PDF — escopo do conteúdo (regerar do zero)

Capa + sumário + uma seção por módulo. Cada seção contém:

- **Visão geral** do módulo (o que faz, quando usar)
- **Submódulos** listados com finalidade
- **Como acessar** (caminho no menu)
- **Passo a passo** das operações principais (criar, editar, listar, exportar)
- **Regras importantes** (ex.: DOF/FIFO, parcelas automáticas após aprovação, multi-empresa)
- **Dicas e erros comuns**

Estrutura prevista (~30–40 páginas):

```text
1. Apresentação do Barão Hub
2. Login, perfil e troca de empresa
3. Dashboard inicial (KPIs, módulos, IA de Funções)
4. Gestão Interna (Reuniões, Atas, Plano de Ação, Relatórios IA)
5. Marketing (Planner, Copywriter, Criativos, Garimpo, Calendário)
6. Comercial (Clientes, Orçamentos, PDF, Aprovação → OS, Pós-venda)
7. Catálogo de Produtos (cadastro, categorias, essências, bitolas)
8. Estoque (consulta, entradas, saídas, ajustes, alertas)
9. DOF (conceito, cadastro de lote, FIFO, baixa, conformidade)
10. Fornecedores (cadastro, cotações, pedidos, avaliação)
11. Produção (OS, qualidade, cronograma, recursos)
12. Logística (rotas, rastreamento, frota, custos)
13. Financeiro (lançamentos, fluxo, contas a pagar/receber, DRE)
14. Configurações Financeiras (plano de contas, centros, formas de pagamento)
15. RH (funcionários, ponto, folha, documentos, candidatos)
16. Configurações da Plataforma (usuários, permissões, empresas)
17. Integrações (WhatsApp, e-mail, APIs)
18. Atendimento (canais e tickets)
19. Automações (workflows)
20. Boas práticas e suporte
```

Geração via `reportlab` (Platypus) com estilo limpo: capa verde Madeiras, sumário com numeração, headings hierárquicos, listas numeradas e dicas em destaque. QA visual obrigatória (converter para imagem e revisar todas as páginas) antes de entregar.

## Mudança no front — popup do PDF

Refatorar `MadeirasHelpActions.tsx`:

- Adicionar estado `pdfOpen`.
- O botão "Manual de Instruções PDF" passa a abrir um `Dialog` (já em uso no projeto) em vez de navegar.
- Conteúdo do dialog:
  - `DialogHeader` com título "Manual de Instruções — Barão das Madeiras" e botão "Baixar PDF" (`<a href={PDF_HREF} download>`).
  - Corpo com `<iframe src={PDF_HREF} className="w-full h-[80vh]" title="Manual..." />` para visualização inline.
  - `DialogContent` em tamanho grande (`max-w-5xl`) e responsivo.
- Manter os tokens de cor do design system (verde Madeiras / `primary`).
- Manter o segundo botão "IA de Funções" exatamente como está.

## Detalhes técnicos

Arquivos:

- `public/manual-operacional-barao-das-madeiras.pdf` — **regerado** (script Python via reportlab em `/tmp`, com QA por `pdftoppm` antes de copiar para `public/`).
- `src/modules/plataforma/home/_base/components/MadeirasHelpActions.tsx` — refatorado para abrir o popup com iframe.
- (sem novo componente para manter o escopo enxuto; se o JSX crescer, extraio `MadeirasManualModal.tsx`).

Sem alterações em:
- Banco de dados, RPCs, RLS, migrations.
- `Home.tsx`, knowledge base da IA, rotas, módulos, Móveis.

## Verificação manual

1. No dashboard Madeiras, clicar em "Manual de Instruções PDF" → abre popup com PDF visível.
2. Rolar/zoom no iframe.
3. Clicar em "Baixar PDF" no popup → download funciona.
4. Fechar popup → volta ao dashboard sem efeitos colaterais.
5. Abrir IA de Funções → continua funcionando normalmente.
6. Conferir Móveis → nenhuma mudança visível.
7. PDF: abrir e validar que TODOS os módulos listados acima estão presentes, na ordem, com passo a passo claro.
