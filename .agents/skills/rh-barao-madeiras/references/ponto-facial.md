# Ponto com reconhecimento facial

Conteúdo: 1. Decisões do dono · 2. Regras · 3. Motor de rosto no navegador · 4. Componente da câmera · 5. Cadastro do rosto · 6. Tablet fixo · 7. Meu Ponto (celular) · 8. Controle de Ponto do gestor · 9. Funções do servidor · 10. Banco · 11. Limites e pendências

## 1. Decisões do dono do sistema (não mudar sem ele pedir)
- Vale só para o Barão das Madeiras. Empresa cujo código contém "MOV" é recusada na tela e no servidor.
- Batida em tablet fixo (aberto por gestor, sai com a senha do gestor) e no celular de cada funcionário.
- Cada batida guarda foto e localização. No celular a localização é obrigatória; no tablet grava quando houver.
- Sequência fixa do dia: Entrada, Início do intervalo, Fim do intervalo, Saída. A 5ª batida é recusada.
- Repetição em menos de 60 segundos é recusada.
- Horário sempre do servidor, convertido para America/Sao_Paulo (nunca o relógio do aparelho, nunca `toISOString()` para achar "hoje").
- Rosto não reconhecido: até 3 tentativas, depois orientar a procurar o gestor.
- Cadastro do rosto exige termo de consentimento (LGPD) aceito; o funcionário pode pedir exclusão.
- Jornada padrão 8 horas por dia e 10 minutos de tolerância de atraso, ajustável por funcionário.
- Correção e exclusão pelo gestor exigem motivo.
- É controle gerencial; não é relógio homologado pela Portaria 671. Folha de pagamento está fora.

## 2. Regras (arquivo único `supabase/functions/_shared/punchRules.ts`, reexportado no app)
| Constante | Valor | Uso |
| --- | --- | --- |
| `PUNCH_SEQUENCE` | in, break_start, break_end, out | ordem obrigatória |
| `MAX_PUNCHES_PER_DAY` | 4 | |
| `MIN_SECONDS_BETWEEN_PUNCHES` | 60 | `isTooSoon` |
| `MATCH_THRESHOLD` | 0,5 | distância euclidiana máxima para aceitar |
| `MATCH_MARGIN` | 0,05 | folga mínima para o 2º mais parecido (só no tablet) |
| `DESCRIPTOR_SIZE` | 128 | tamanho do vetor do rosto |
| `DEFAULT_DAILY_HOURS` | 8 | |
| `DEFAULT_LATE_TOLERANCE_MIN` | 10 | |
| `BRAZIL_TZ` | America/Sao_Paulo | |

Rótulos: in = "Entrada", break_start = "Início do intervalo", break_end = "Fim do intervalo", out = "Saída".

Funções: `nextPunchType(feitas)` devolve a primeira da sequência ainda não feita ou null; `findBestMatch(vetor, candidatos)` calcula, por funcionário, a menor distância entre o vetor lido e cada vetor cadastrado e devolve o melhor e a distância do segundo; `isAcceptedMatch(match, exigirFolga)` aceita se distância < 0,5 e, com folga, se (segundo − melhor) ≥ 0,05; `computeDayHours(horários, jornada)` = (saída − entrada − intervalo) em horas com 2 casas, extra = max(0, total − jornada), e 0 se faltar entrada ou saída; `isLate(entrada, horárioPrevisto, tolerância)` é verdadeiro só quando há horário previsto e entrada > previsto + tolerância; `brazilDateTime(agora)` devolve data `YYYY-MM-DD` e hora `HH:MM:SS` de Brasília.

Testes em `utils/punchRules.test.ts` cobrem sequência, 5ª recusada, 60 s, limiar, folga do tablet, melhor candidato, virada do dia Brasília × UTC, horas/extra e atraso. Leve os testes junto.

## 3. Motor de rosto no navegador (`components/ponto/faceEngine.ts`)
- Biblioteca `@vladmandic/face-api` ^1.7.15, carregada com `import()` dinâmico só quando a câmera abre.
- Modelos servidos pelo próprio site em `/models/face` (pasta `public/models/face`, 6,8 MB): `tiny_face_detector_model`, `face_landmark_68_model`, `face_recognition_model`, cada um com `.bin` e `-weights_manifest.json`. Copie da pasta `model/` do pacote npm. Os modelos NÃO estão nesta skill.
- Excluir `**/models/face/**` do precache do PWA (`globIgnores` no vite-plugin-pwa).
- `readFace(video)`: `detectSingleFace` com TinyFaceDetector (`inputSize` 320, `scoreThreshold` 0,5) + landmarks + descriptor. Devolve o vetor de 128 números, a abertura média dos olhos (razão altura/largura dos 6 pontos de cada olho) e a razão largura do rosto / largura do vídeo.
- `snapshotJpeg(video, 480)`: quadro atual em JPEG qualidade 0,7, base64 sem prefixo.
- `getLocation(8000 ms)`: `enableHighAccuracy`, `maximumAge` 60 s; devolve null se negado ou indisponível.
- Câmera e localização só funcionam em https (ou localhost).

## 4. Componente da câmera (`components/ponto/FaceCamera.tsx`)
Props: `onCapture({descriptor, photoBase64})`, `requireBlink` (padrão true), `resetSignal` (mudar o número rearma), `paused`.
- Abre `getUserMedia` com câmera frontal 640×480, sem áudio; vídeo espelhado.
- Laço a cada 120 ms. Fases e mensagens: "Preparando a câmera...", "Posicione o rosto dentro da moldura", "Aproxime um pouco o rosto" (rosto < 18% da largura), "Agora pisque os olhos", "Rosto capturado", "Não foi possível abrir a câmera. Libere a permissão da câmera no navegador."
- Prova de presença por piscada, adaptativa: guarda a maior abertura vista; marca "fechou" quando a abertura cai abaixo de 72% dela e "piscou" quando volta acima de 88%. Só então captura. Se o rosto some, zera.
- Captura uma vez e desarma; ao desmontar, para a câmera.

## 5. Cadastro do rosto (aba Funcionários → botão "Cadastrar rosto" / "Refazer rosto")
- `EmployeeFaceButton` mostra o botão e o selo "Rosto cadastrado" ou "Sem rosto" (lê `vw_mod_rh_rostos` da empresa; cache `["rh-rostos", empresa]`). Só aparece em Madeiras e para funcionário não arquivado.
- `FaceEnrollDialog`: primeiro o termo, com o texto exato: "Autorizo o Barão das Madeiras a coletar e guardar a imagem e as características do meu rosto exclusivamente para registrar e conferir o meu ponto. Em cada batida ficam guardados a foto, o horário e a localização. Posso pedir a exclusão do meu cadastro de rosto ao RH a qualquer momento." e a caixa "O funcionário leu e aceitou o termo na minha presença." Sem marcar, "Abrir câmera" fica desabilitado.
- 3 capturas sem piscada, com 1,5 s entre elas e as dicas: "Olhe de frente para a câmera", "Vire o rosto levemente para um lado", "Vire o rosto levemente para o outro lado".
- Envia para a função `rh-face-enroll` `{action:"enroll", companyId, employeeId, consentAccepted:true, descriptors:[3 vetores], photoBase64 da 1ª}`. Sucesso: "Rosto cadastrado" / "{nome} já pode bater ponto pelo rosto."
- Com cadastro existente aparece "Remover cadastro" (`action:"remove"`), que apaga os vetores e a foto de referência.

## 6. Tablet fixo (`pages/PontoQuiosque.tsx`, rota `/rh/ponto-quiosque`, só perfis de gestão, sem menu lateral)
- Cabeçalho na cor da empresa com "Barão das Madeiras", "Ponto", relógio de Brasília atualizado a cada segundo e botão "Sair".
- Câmera sempre ligada com piscada. Captura → `rh-face-punch` modo `kiosk` com a localização lida ao abrir a tela (pode ser nula).
- Sucesso: cartão com nome do funcionário e "{batida} registrada às HH:MM"; rearma em 4 s.
- Não reconhecido: "Rosto não reconhecido. Tentativa N de 3." (rearma em 2,5 s); na 3ª: "Rosto não reconhecido após 3 tentativas. Procure o gestor." (rearma em 6 s e zera a contagem). Outros erros: mostra a mensagem do servidor e rearma em 4,5 s.
- "Sair" pede a senha do gestor logado e confere com `signInWithPassword` no mesmo e-mail; errada: "Senha incorreta."; certa: volta para `/rh`.

## 7. Meu Ponto (`pages/MeuPonto.tsx`, rota `/meu-ponto`, qualquer usuário logado, cartão "Meu Ponto" na tela inicial)
- Acha o funcionário pelo `user_id` do usuário logado dentro da empresa ativa. Sem vínculo: "Seu usuário ainda não está ligado a um cadastro de funcionário. Procure o RH." Sem rosto: "Seu rosto ainda não foi cadastrado. Procure o RH para fazer o cadastro e liberar o ponto."
- Cartão "Hoje" com as 4 batidas e seus horários e o texto "Próxima batida: X" ou "As 4 batidas de hoje já foram registradas."
- Botão "Bater ponto": primeiro pede a localização; sem ela: "Localização necessária" / "Ative a localização do celular e permita o acesso para bater o ponto." e não abre a câmera. Com ela, abre a câmera com piscada e envia modo `mobile`.
- 3 tentativas como no tablet. Sucesso: "{batida} registrada" / "Ponto batido às HH:MM."
- Tabela "Este mês" com data, entrada, intervalo, saída e horas (lê `vw_mod_rh_ponto_diario` do próprio funcionário a partir do dia 1).

## 8. Controle de Ponto do gestor (`components/ponto/TimeTrackingManager.tsx`, aba "Controle de Ponto")
- Filtros: De, Até (padrão hoje), Funcionário (Todos). Lê `vw_mod_rh_ponto_diario` da empresa no período, ordenado por data decrescente e entrada.
- Colunas: Funcionário, Data, Entrada, Intervalo, Saída, Horas (com "+X h extra"), Situação, Ações. Selos: situação (Presente, Ausente, Atrasado, Férias, Atestado; valores `present`, `absent`, `late`, `vacation`, `sick`), origem ("Facial" quando `source = face`, senão "Manual") e "Corrigido" quando há `edit_reason`. Rodapé: quantidade, total de horas e de extra.
- "Fotos e local" (só linhas faciais): lê `vw_mod_rh_batidas_ponto` do funcionário no dia e gera links temporários de 10 min para as fotos; mostra batida, hora, "Tablet" ou "Celular", "semelhança N%" = (1 − distância) × 100, e link "Ver no mapa" (`https://www.google.com/maps?q=lat,lng`) ou "Sem localização".
- "Lançamento manual": funcionário ativo, data, situação, os 4 horários e observações; grava `source = manual` com horas e extra calculadas pela jornada do funcionário e vira "Atrasado" se passar da tolerância. Duplicado no dia: "Este funcionário já tem registro neste dia. Edite o registro existente."
- "Corrigir": mesmos campos com funcionário e data travados e "Motivo da correção *" obrigatório; grava `edited_by`, `edited_at`, `edit_reason`.
- "Excluir": "Motivo da exclusão *" obrigatório. No sistema original a exclusão também grava uma anotação no histórico do funcionário (parte que ficou fora desta skill); no sistema novo, grave o motivo em um registro de auditoria próprio.
- "Jornada": por funcionário, Horas por dia (1 a 24, passo 0,5), Tolerância de atraso (min) e Horário de entrada (opcional). Sem horário de entrada nunca há atraso.
- "Exportar": planilha `ponto-{de}-a-{até}.xlsx`, aba "Ponto", colunas Funcionário, Data, Entrada, Início intervalo, Fim intervalo, Saída, Horas, Hora extra, Status, Origem, Observações, Motivo da correção.
- "Abrir ponto no tablet": vai para `/rh/ponto-quiosque`.

## 9. Funções do servidor
Ambas exigem usuário logado (JWT), validam empresa e papel em `_shared/rhFaceAuth.ts` (`resolveRhContext` chama a RPC `rh_face_context`, que devolve o código da empresa, se o usuário é gestor e o funcionário ligado a ele) e usam a chave de serviço só no servidor.

`rh-face-enroll` (só gestor): `enroll` exige consentimento, 3 a 5 vetores válidos de 128 números; guarda a foto em `hr-time-photos/{empresa}/{funcionário}/cadastro/rosto-{ms}.jpg` e chama `rh_face_upsert`. `remove` chama `rh_face_delete` e apaga a foto.

`rh-face-punch`, na ordem:
1. Valida modo (`kiosk` ou `mobile`), vetor e foto JPEG (até ~2 MB, confere os bytes iniciais).
2. `kiosk` exige gestor. `mobile` exige funcionário ligado ao usuário e latitude/longitude.
3. Lista os rostos da empresa (`rh_face_list`); no celular filtra só o do próprio funcionário.
4. Acha o melhor candidato; no tablet exige a folga de 0,05. Reprovado → `reason: "no_match"`.
5. Pega data e hora de Brasília do servidor e as batidas do dia (`rh_punch_day`, que também traz nome e jornada).
6. Recusa se a última batida tem menos de 60 s (`too_soon`) ou se o dia está completo (`day_complete`).
7. Guarda a foto em `hr-time-photos/{empresa}/{funcionário}/{data}/{tipo}-{ms}.jpg`.
8. Recalcula os 4 horários do dia, horas, extra e situação (`late` ou `present`).
9. `rh_punch_register` grava a batida (tabela imutável `time_punches`) e cria ou atualiza a linha do dia em `time_tracking` com `source = face`. Se a batida já existe (violação de único), apaga a foto e devolve `duplicate`.
Respostas de negócio vêm com HTTP 200 e `{success:false, reason, error}`; `reason` ∈ no_employee, no_location, not_enrolled, no_match, too_soon, day_complete, duplicate.

## 10. Banco (detalhe em `assets/sql/schema.sql`)
- `mod_rh.face_enrollments`: um por funcionário; `descriptors` (lista de vetores), foto de referência, data do consentimento e quem registrou. O cliente nunca lê os vetores: a view `vw_mod_rh_rostos` só expõe funcionário, empresa e datas.
- `mod_rh.time_punches`: uma linha por batida; único por funcionário + dia + tipo; guarda aparelho, distância do rosto, caminho da foto e GPS. Sem política de escrita para o cliente.
- `mod_rh.work_schedules`: jornada por funcionário (chave = funcionário).
- `mod_rh.time_tracking`: resumo do dia. Colunas acrescentadas: `employee_id`, `source` (`manual` ou `face`), `edited_by`, `edited_at`, `edit_reason`; `user_id` passou a ser opcional; índice único (funcionário, data).
- Bucket privado `hr-time-photos` (2 MB, só JPEG); só gestores da empresa leem.

## 11. Limites e pendências
- Não foi testado com câmera real e login em produção; só o motor com fotos de exemplo e simulação no banco.
- A piscada pode precisar de ajuste dos limites 72% / 88% em câmeras ruins.
- A tela antiga de ponto (formulário "Novo Registro" e a view `vw_mod_rh_controle_ponto`) continua existindo só para Móveis: é amarrada ao login em vez do funcionário, usa data UTC e hora extra fixa em 8 h. Não copie essa parte.
