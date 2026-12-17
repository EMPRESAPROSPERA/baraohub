---
name: rh-barao-madeiras
description: 'Especificação completa do módulo de Recursos Humanos do Barão das Madeiras (funcionários e acessos, recrutamento, ponto com reconhecimento facial, holerites com assinatura eletrônica), com regras, telas, banco e código-fonte. Use ao recriar, portar, copiar ou alterar esse RH em outro sistema. Gatilhos: "RH", "recursos humanos", "funcionários", "ponto facial", "controle de ponto", "holerite", "banco de talentos", "entrevistas", "processo seletivo", "reenviar credenciais".'
---

# RH do Barão das Madeiras

Retrato do RH em 17/12/2026, feito a partir do código e do banco reais, para reconstruir a mesma funcionalidade em outro sistema. Tudo aqui é o que existe; defeitos conhecidos estão marcados para não serem copiados sem querer.

## Quando usar
- Recriar ou portar o RH, inteiro ou uma parte, para outro sistema ou outra pilha.
- Alterar uma parte do RH e precisar das regras e decisões já tomadas.

## O que o RH tem
| Parte | Onde aparece | Estado |
| --- | --- | --- |
| Funcionários e acesso ao sistema | aba Funcionários, aba Credenciais | em uso |
| Recrutamento (banco de talentos, entrevistas em 4 etapas, pipeline, relatórios) | abas Pipeline, Banco de Talentos, Entrevistas, Processo Seletivo, Relatórios | em uso, com defeitos listados |
| Ponto com reconhecimento facial | aba Controle de Ponto, tela do tablet, tela "Meu Ponto" | pronto, sem teste real com câmera |
| Holerites com assinatura pela senha | aba Holerites, tela "Meus Holerites" | pronto, sem teste real com contas |

Fora desta skill, a pedido do dono: **histórico de funcionários** (advertências, premiações, anexos). O único ponto em que o resto encosta nele está anotado em `references/ponto-facial.md` (exclusão de ponto) e na tela de detalhes do funcionário.

## Leia conforme a tarefa
| Tarefa | Arquivo |
| --- | --- |
| Entender a pilha, o mapa de arquivos, rotas, perfis e a ordem para portar | `references/arquitetura-e-ordem.md` |
| Cadastro de funcionário, arquivar, criar login, e-mail de credenciais, senha provisória, reenviar | `references/funcionarios-e-acessos.md` |
| Candidatos, currículo, entrevistas, questionário, pipeline, estatísticas, relatórios | `references/recrutamento.md` |
| Ponto facial: regras, câmera, tablet, celular, tela do gestor, funções do servidor | `references/ponto-facial.md` |
| Holerites: situações, assinatura, contestação, telas, função do servidor | `references/holerites.md` |
| Tabelas, permissões, views, arquivos, dependências, como recriar o banco | `references/banco-de-dados.md` |
| DDL exato do banco | `assets/sql/schema.sql` |
| Perguntas padrão das entrevistas | `assets/sql/seed-interview-questions.sql` |
| Código-fonte original (React + funções do servidor) | `assets/source/` (mesmos caminhos do projeto original) |

Ao portar uma parte, leia o arquivo de referência dela e depois o código em `assets/source/` dos arquivos que ele cita: a referência explica o porquê, o código é a verdade do detalhe.

## Regras que não podem se perder
- **Empresa em tudo.** Toda leitura e escrita filtra por `hub_company_id`. A empresa ativa vem do vínculo usuário × empresa, nunca do perfil.
- **Só Barão das Madeiras** para ponto facial e holerites; o servidor também recusa a outra empresa (código contendo "MOV").
- **Cores:** tudo do Barão das Madeiras é verde. Use os tokens de cor do tema, não cores fixas.
- **Regras em arquivo único.** `punchRules.ts` e `payslipRules.ts` vivem em `supabase/functions/_shared/` e o app os reexporta, para servidor e tela aplicarem exatamente a mesma conta. Mantenha um só lugar e leve os testes.
- **Dado sensível só pelo servidor.** Vetores de rosto, batidas e assinatura de holerite nunca são lidos nem gravados direto pelo navegador; passam por funções do servidor que validam o usuário e usam funções do banco restritas à chave de serviço.
- **Horário do servidor em Brasília** para ponto e assinatura. O relógio do aparelho não vale.
- **Imutável depois de assinado.** Holerite assinado e histórico de holerite não mudam, nem pelo gestor.
- **Senha provisória fixa `12345678`** com troca obrigatória no primeiro acesso: decisão do dono. É fraca; ao portar, confirme com ele se mantém.
- **Não recrie a política "liberado para qualquer usuário logado"** das tabelas antigas (ver `references/banco-de-dados.md`).
- Não é relógio de ponto homologado (Portaria 671) nem assinatura com certificado ICP-Brasil; folha de pagamento não existe.

## O que não copiar
- `pages/RHAlt.tsx`, `pages/RHPage.tsx` e `nicho/interviews/` (segunda implementação de agendamento com entrevistadores fictícios): código sem uso.
- A aba "Novo Registro" e a view `vw_mod_rh_controle_ponto`: ponto antigo, só da outra empresa.
- Os defeitos listados no fim de cada referência (por exemplo nota de entrevista 1 a 10 na tela contra 1 a 5 no banco, respostas que só gravam em "Finalizar sem Decisão", link de currículo que não abre).
