# Holerites com assinatura eletrônica

## Decisões do dono do sistema
- O gestor envia o holerite; o funcionário confere, contesta ou assina.
- Só Barão das Madeiras.
- Um PDF por funcionário (não um arquivo único da folha).
- O funcionário assina digitando a senha de acesso; ficam gravados data, hora, aparelho e endereço de internet. Sem conferência de rosto.
- É assinatura eletrônica com trilha de evidências, não certificado ICP-Brasil. A aceitação jurídica deve ser confirmada pela empresa com contador ou jurídico.

## Situações e transições
| Situação (valor) | Rótulo | Como chega |
| --- | --- | --- |
| `pending` | Aguardando funcionário ("Novo" para o funcionário) | gestor enviou |
| `viewed` | Visualizado | funcionário abriu pela 1ª vez, ou gestor respondeu uma contestação |
| `contested` | Contestado | funcionário contestou |
| `signed` | Assinado | funcionário assinou (final, imutável) |
| `replaced` | Substituído | gestor enviou nova versão (final) |
| `cancelled` | Cancelado | gestor cancelou com motivo (final, some para o funcionário) |

Regras (arquivo único `supabase/functions/_shared/payslipRules.ts`, reexportado no app, testes em `utils/payslipRules.test.ts`):
- `canSign`: só em `viewed`. Ou seja, precisa abrir antes e não pode haver contestação em aberto.
- `canContest`: só em `viewed`.
- `canAnswer` (gestor): só em `contested`. Responder devolve para `viewed`.
- `canReplaceOrCancel` (gestor): `pending`, `viewed` ou `contested`. Assinado nunca.
- `canOpen` (funcionário): tudo menos `cancelled`.
- Contestação, resposta e motivo de cancelamento: texto de 10 a 2000 caracteres.
- Mês de referência aceito como `AAAA-MM` ou `AAAA-MM-DD`, gravado como dia 1.
- Arquivo: PDF de até 5 MB, caminho `{empresa}/{funcionário}/{uuid}.pdf`.
- Um só holerite ativo por funcionário + mês + tipo (índice único que ignora substituídos e cancelados).
- Tipos: `mensal` "Mensal", `adiantamento` "Adiantamento", `decimo_terceiro` "13º salário", `ferias` "Férias", `rescisao` "Rescisão".
- Código da assinatura: `HOL-XXXX-XXXX-XXXX-XXXX`, os 16 primeiros caracteres (maiúsculos) do SHA-256 de `idDoHolerite|idDoUsuário|dataHoraISO|sha256DoArquivo`.

## Tela do gestor (`components/holerite/PayslipManager.tsx`, aba "Holerites" do RH)
- Filtros: Mês (padrão o mês atual de Brasília), Funcionário, Situação ("Em andamento e assinados" esconde substituídos e cancelados; "Todas"; cada situação).
- Quatro contadores do mês: Assinados; Aguardando assinatura (`pending` + `viewed`); Contestados; Funcionários sem holerite (ativos sem holerite ativo no mês).
- Tabela: Funcionário, Tipo, Situação, Enviado em, Assinado em, Ações ("Responder" quando contestado; "Detalhes").
- "Enviar holerite": Funcionário (ativos; avisa "(sem acesso ao sistema)" e "Este funcionário ainda não tem acesso ao sistema e não conseguirá abrir nem assinar."), Mês de referência, Tipo, Arquivo (PDF, até 5 MB), Observação opcional. O navegador sobe o PDF direto para o bucket e depois chama a função com `publish`. Sucesso: "Holerite enviado" / "O funcionário já pode abrir, conferir e assinar."
- "Detalhes": "Abrir PDF" (link temporário de 5 min em nova aba), "Enviar nova versão" (mesmo formulário com funcionário, mês e tipo travados; a anterior vira Substituído), "Cancelar holerite" (motivo), comprovante de assinatura e histórico com IP.
- "Responder contestação": mostra o histórico e pede a resposta. Texto de ajuda: "A resposta fica no histórico e o holerite volta para o funcionário assinar ou contestar de novo. Se o valor estiver errado, use "Enviar nova versão" nos detalhes."
- Leitura: `vw_mod_rh_holerites` por empresa e mês; cache `["rh-holerites", empresa, mês]`.

## Tela do funcionário (`pages/MeusHolerites.tsx`, rota `/meus-holerites`, cartão "Meus Holerites" na tela inicial)
- Acha o funcionário pelo usuário logado na empresa ativa; sem vínculo mostra o aviso para procurar o RH.
- Lista os holerites dele (menos substituídos), do mês mais novo para o mais antigo, com situação e botão "Abrir e conferir" ("Ver" se assinado). Cabeçalho mostra quantos aguardam assinatura.
- Ao abrir: chama `open`, que na 1ª vez marca como visualizado, e mostra o PDF embutido (`iframe`) com o botão "Abrir o PDF em tela cheia".
- "Assinar": caixa "Declaro que li e conferi este holerite e concordo com os valores apresentados." + campo "Digite a sua senha de acesso para assinar" + aviso do que fica gravado. Senha errada: "Senha incorreta". Sucesso: "Holerite assinado" / "Código de conferência: HOL-...".
- "Contestar": campo "O que está errado?" (mínimo 10 caracteres). Depois aparece "Sua contestação foi enviada. Aguarde a resposta do gestor para assinar."
- Abaixo, sempre: comprovante (se assinado) e histórico (sem IP para o funcionário).

## Comprovante e histórico (`components/holerite/PayslipDetails.tsx`)
Comprovante: Assinado por, CPF (ou "Não informado no cadastro"), Data e hora (Brasília), Código de conferência, Confirmação "Senha de acesso pessoal", Endereço de internet (IP), Identificação do arquivo assinado (SHA-256), Declaração.
Histórico em ordem: "Holerite enviado", "Holerite aberto", "Contestação", "Resposta do gestor", "Assinatura", "Substituído por nova versão", "Cancelado", cada um com data/hora, nome, "(gestor)" ou "(funcionário)" e a mensagem.

## Função do servidor `rh-payslip` (única porta de escrita)
Exige usuário logado; valida empresa e papel como no ponto (`resolveRhContext`). Grava IP (`x-forwarded-for`) e aparelho (`user-agent`) em todo evento. Corpo: `{action, companyId, ...}`.
| Ação | Quem | Entrada | O que faz |
| --- | --- | --- | --- |
| `publish` | gestor | employeeId, referenceMonth, kind, filePath, fileName, notes?, replacesId? | Baixa o arquivo do bucket, confere que é PDF (`%PDF`) e ≤ 5 MB, calcula o SHA-256 **no servidor**, chama `rh_payslip_publish`. Com `replacesId`, marca o anterior como substituído. Em erro apaga o arquivo. Duplicado → 409. |
| `open` | gestor ou o próprio funcionário | payslipId | Funcionário em `pending` → marca `viewed` + evento. Devolve link assinado de 300 s. |
| `contest` | próprio funcionário | payslipId, message | `viewed` → `contested` + evento com a mensagem. |
| `answer` | gestor | payslipId, message | `contested` → `viewed` + evento. |
| `cancel` | gestor | payslipId, message | → `cancelled`, guarda o motivo + evento. |
| `sign` | próprio funcionário | payslipId, password, accepted:true | Confere a senha com `signInWithPassword` (cliente com a chave pública, sem persistir sessão) e que o usuário é o mesmo; grava `signed_at`, o objeto `signature` (método, código, nome, CPF, e-mail, id do usuário, SHA-256 do arquivo, IP, aparelho, declaração) e o evento. |
Toda mudança envia `expected_status`; se a situação mudou no meio, a RPC falha com `STATUS_CHANGED` e a tela mostra "A situação do holerite mudou. Atualize a tela e tente de novo."

## Banco (detalhe em `assets/sql/schema.sql`)
- `mod_rh.payslips` e `mod_rh.payslip_events` (histórico). O cliente só lê: gestor vê tudo da empresa; funcionário vê os seus, menos cancelados.
- Gatilho `payslips_guard`: bloqueia alterar ou apagar holerite assinado e bloqueia trocar arquivo, hash, funcionário ou empresa de qualquer holerite. Gatilho `payslip_events_guard`: bloqueia alterar ou apagar histórico.
- RPCs só para a chave de serviço: `rh_payslip_get`, `rh_payslip_publish`, `rh_payslip_apply`.
- Views de leitura: `vw_mod_rh_holerites` (com o nome do funcionário) e `vw_mod_rh_holerite_eventos`.
- Bucket privado `hr-payslips` (5 MB, só PDF). Só gestor da empresa envia, em nome próprio; funcionário lê só a própria pasta.

## Limites e pendências
- Não foi testado com contas reais (envio, abertura, contestação e assinatura de ponta a ponta).
- Funcionário sem login não consegue abrir nem assinar.
- Não há e-mail avisando o funcionário de holerite novo, nem PDF de comprovante para download.
- Alguns celulares não mostram PDF embutido; por isso existe o botão de abrir em tela cheia.
