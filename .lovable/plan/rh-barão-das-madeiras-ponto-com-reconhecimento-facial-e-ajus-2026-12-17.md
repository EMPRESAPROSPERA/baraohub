# RH Barão das Madeiras: ponto com reconhecimento facial e ajustes para entrar em operação

Escopo: somente o RH do Barão das Madeiras. Barão dos Móveis permanece congelado; a tela de RH é a mesma para as duas empresas, então tudo que for novo aparece apenas quando a empresa ativa for Madeiras (padrão verde).

## 1. Análise do RH hoje (verificado no código e no banco)

Situação dos dados em Madeiras: 10 funcionários (2 arquivados), 3 sem login no sistema, 5 sem CPF, 8 candidatos, 20 entrevistas, 10 registros de histórico e **nenhum registro de ponto**. O controle de ponto nunca foi usado em produção.

Impedem o ponto de operar:

| # | Problema encontrado | Efeito |
|---|---|---|
| 1 | O ponto é amarrado ao login do usuário, não ao funcionário | Os 3 funcionários sem login não conseguem ter ponto |
| 2 | Não há trava de um registro por funcionário por dia | Pode duplicar o mesmo dia |
| 3 | Não existe editar nem excluir registro de ponto na tela (a edição está escrita no código, mas sem botão; exclusão não existe no banco) | Erro de lançamento não pode ser corrigido |
| 4 | A data "hoje" usa horário de Londres | Depois das 21h a tela abre no dia seguinte |
| 5 | Hora extra é sempre "acima de 8h", sem jornada por funcionário, sábado ou tolerância de atraso | Horas extras erradas |
| 6 | A tela de RH só abre para gestores | Funcionário não tem onde bater nem consultar o próprio ponto |
| 7 | O ponto é uma linha por dia digitada à mão, sem prova (foto, horário do servidor, local) | Sem valor de conferência |
| 8 | Os campos "Funcionário" e "Status" do formulário manual estão ligados de um jeito que pode não gravar a escolha | A confirmar no primeiro passo da execução; se confirmado, corrigir |

Segurança (importante antes de guardar rosto e localização):

| # | Problema encontrado | Efeito |
|---|---|---|
| 9 | Ponto, candidatos, entrevistas, histórico e respostas de entrevista têm uma regra extra "qualquer usuário logado acessa tudo", que anula a separação por empresa | Usuário de uma empresa consegue ler dados de RH da outra |

Outros pontos, menores:

- O subtítulo da tela promete "folha de pagamento", que não existe no sistema.
- Relatórios de RH carregam todo o ponto sem filtro de período.
- Existem duas telas antigas sem uso (`RHAlt`, `RHPage`). Não serão apagadas nem alteradas.

Funcionando e sem alteração prevista: cadastro de funcionários, histórico do funcionário, banco de talentos, entrevistas, processo seletivo, pipeline, credenciais.

## 2. O que será entregue

### 2.1 Cadastro do rosto (aba Funcionários, só Madeiras)
- Botão "Cadastrar rosto" em cada funcionário: abre a câmera, captura 3 fotos e guarda a "assinatura" do rosto.
- Termo de consentimento (LGPD) aceito pelo funcionário antes da captura, com data e quem registrou. Sem aceite não há cadastro.
- Selo "Rosto cadastrado" / "Sem rosto" na lista; opção de refazer ou remover o cadastro.

### 2.2 Bater ponto no tablet fixo
- Tela cheia "Ponto" aberta por um gestor no tablet da empresa. Para sair da tela, pede a senha do gestor.
- O funcionário olha para a câmera, o sistema identifica quem é entre os funcionários ativos de Madeiras, mostra nome e o tipo da batida, e registra.
- Funciona para funcionários sem login (resolve o item 1).

### 2.3 Bater ponto no celular
- Nova tela "Meu Ponto" para qualquer funcionário de Madeiras com login: botão "Bater ponto", confere o rosto com o cadastro dele próprio e mostra as batidas do dia e do mês.

### 2.4 Regras de cada batida (tablet e celular)
- Sequência automática do dia: Entrada, Início do intervalo, Fim do intervalo, Saída. A quinta tentativa no dia é recusada.
- Horário sempre do servidor, em horário de Brasília, nunca do aparelho.
- Guarda a foto do momento, o grau de semelhança, a localização (latitude, longitude, precisão) e o aparelho (tablet ou celular).
- Localização obrigatória no celular; se o funcionário negar a permissão, a batida não é feita. No tablet a localização é gravada quando disponível.
- Rosto não reconhecido: até 3 tentativas, depois orienta procurar o gestor. Nada é gravado.
- Prova de presença simples: pedir uma piscada antes de capturar, para dificultar o uso de foto impressa.
- Bloqueio de batidas repetidas em menos de 1 minuto.

### 2.5 Controle de Ponto para o gestor (aba existente, só Madeiras)
- Lista do dia com as quatro batidas, foto de cada uma, link do local no mapa e selo "Facial" ou "Manual".
- Editar e excluir registro, com motivo obrigatório e registro de quem alterou (resolve o item 3).
- Lançamento manual continua existindo, marcado como "Manual", agora escolhendo o funcionário (com ou sem login).
- Filtro por período e por funcionário, total de horas e exportação em planilha.
- Correções dos itens 2, 4 e 8.

### 2.6 Jornada
- Campos novos no funcionário: horas por dia (padrão 8) e tolerância de atraso em minutos (padrão 10). Hora extra passa a ser calculada pela jornada do funcionário (resolve o item 5).

### 2.7 Segurança
- Remover a regra "qualquer usuário logado acessa tudo" das tabelas de RH, mantendo a regra de separação por empresa que já existe (item 9).
- Assinaturas de rosto e fotos ficam em área privada: só gestores de Madeiras veem as fotos; o funcionário vê apenas as próprias batidas.

Atenção: essas tabelas de RH são compartilhadas com Móveis. A remoção da regra aberta não muda telas nem fluxos de Móveis, mas passa a valer também para os dados dele. **Só será feita se você aprovar este item; se preferir, fica fora e a proteção se aplica apenas às tabelas novas de rosto e batidas.**

## 3. Limites que precisam ficar claros
- Este ponto é um controle gerencial. Não é um relógio de ponto homologado pela Portaria 671 do Ministério do Trabalho; para uso como prova legal da jornada, a contabilidade/jurídico precisa validar.
- Rosto é dado sensível pela LGPD: o termo de consentimento é obrigatório e o funcionário pode pedir a exclusão.
- A prova de presença por piscada dificulta fraude com foto, mas não é infalível; por isso a foto de cada batida fica guardada para conferência.
- Folha de pagamento não faz parte deste plano. O subtítulo da tela será ajustado para não prometer o que não existe (só em Madeiras).
- A câmera e a localização só funcionam no endereço publicado (https), com permissão concedida no aparelho.

## 4. Ordem de execução
1. Banco: tabelas novas, área privada de fotos, ajustes no ponto, regras de acesso.
2. Serviço de batida (identifica o rosto, valida, grava).
3. Cadastro do rosto com consentimento.
4. Tela do tablet e tela "Meu Ponto".
5. Aba Controle de Ponto do gestor (lista, edição, exclusão, filtros, exportação) e jornada.
6. Testes das regras e teste real com câmera na tela publicada.

## 5. Detalhes técnicos

Banco (schema `mod_rh`, acesso por views públicas com `security_invoker` e regras `INSTEAD OF ... RETURNING *`, conforme o padrão do projeto):
- `mod_rh.face_enrollments`: `employee_id`, `descriptors jsonb` (3 vetores de 128 posições), `reference_photo_path`, `consent_accepted_at`, `consent_registered_by`, `hub_company_id`. Sem view de leitura para o cliente comum; lida apenas pela edge function com service role. View pública só com `employee_id` + "tem cadastro".
- `mod_rh.time_punches` (log imutável): `employee_id`, `punch_type` (`in`, `break_start`, `break_end`, `out`), `punched_at timestamptz`, `source` (`face`/`manual`), `device` (`kiosk`/`mobile`), `match_distance`, `photo_path`, `latitude`, `longitude`, `accuracy_m`, `created_by`, `hub_company_id`. View `vw_mod_rh_batidas_ponto`.
- `mod_rh.time_tracking`: adicionar `employee_id` (FK `mod_rh.employees`), tornar `user_id` opcional, índice único `(employee_id, date)`, colunas `source`, `edited_by`, `edit_reason`. Recriar `vw_mod_rh_controle_ponto` com as colunas novas e adicionar regra de DELETE.
- `mod_rh.employees`: `daily_hours numeric default 8`, `late_tolerance_min int default 10`; atualizar `vw_mod_rh_funcionarios`.
- Bucket privado `hr-time-photos` com políticas por empresa (gestores) em `storage.objects`.
- RLS: políticas por `hub_company_id` via `core.core_user_companies`; funcionário lê as próprias batidas por `employees.user_id = auth.uid()`. GRANTs explícitos em todas as tabelas novas. Remoção das políticas `Enable access to authenticated users` seguindo o protocolo de segurança de RLS do projeto (item 2.7, condicionado à aprovação).

Edge function `rh-face-punch` (JWT obrigatório):
- Entrada: vetor do rosto calculado no navegador, foto JPEG, coordenadas, modo (`kiosk` ou `mobile`), `companyId`.
- `kiosk`: exige papel de gestão; compara com todos os cadastros ativos da empresa (1:N), exige distância abaixo de 0,5 e margem mínima para o segundo colocado.
- `mobile`: compara apenas com o cadastro do funcionário ligado a `auth.uid()` (1:1).
- Define o próximo tipo de batida, grava em `time_punches`, sobe a foto, atualiza a linha do dia em `time_tracking` (horas e hora extra pela jornada), tudo em `America/Sao_Paulo`.
- Edge function `rh-face-enroll` para gravar/remover cadastro com consentimento (papel de gestão).

Frontend (tudo em `src/modules/gestao/rh/nicho/madereira/`, exibido apenas quando a empresa ativa não é Móveis):
- Biblioteca `@vladmandic/face-api` com modelos servidos de `public/models/face` e excluídos do pré-cache do PWA.
- `components/ponto/`: `FaceCamera`, `FaceEnrollDialog`, `PunchKiosk`, `MyPunchPage`, `TimeTrackingManager` (substitui o conteúdo das abas "Controle de Ponto" e "Novo Registro" só para Madeiras; Móveis continua com o conteúdo atual).
- Rotas novas em `src/app/routes.ts` e `AppShell.tsx`: `/rh/ponto-quiosque` (papéis de gestão) e `/meu-ponto` (qualquer usuário autenticado de Madeiras). Item "Meu Ponto" no menu apenas para Madeiras.
- Regras puras em `utils/punchRules.ts` (sequência de batidas, limite de 4 por dia, cálculo de horas/extra pela jornada, limiar de semelhança 0,5, data em horário de Brasília) com testes ao lado de `rhDataContract.test.ts`.

Arquivos compartilhados tocados: `src/app/routes.ts`, `src/app/AppShell.tsx`, `src/core/utils/supabase-tables.ts`, `vite.config.ts` (apenas adições; nenhuma rota ou tela de Móveis é alterada).
