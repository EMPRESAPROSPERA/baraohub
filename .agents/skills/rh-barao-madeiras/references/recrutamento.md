# Recrutamento — RH do Barão das Madeiras

> Conteúdo: 1. Escopo, navegação e contratos · 2. `TalentPool.tsx` — Banco de Talentos · 3. `CandidateForm.tsx` — cadastro de candidato · 4. `CandidateDetails.tsx` — detalhes e primeira impressão · 5. `ResumeUpload.tsx` — currículo · 6. `InterviewManager.tsx` — Gestão de Entrevistas · 7. `InterviewForm.tsx` — agendamento pela agenda · 8. `InterviewPipeline.tsx` — pipeline de quatro etapas · 9. `InterviewEvaluation.tsx` — questionário, decisão e próxima etapa · 10. `PipelineStats.tsx` — indicadores do pipeline · 11. `SelectionProcess.tsx` — Processo Seletivo · 12. `HRReports.tsx` — Relatórios de RH · 13. Módulo alternativo `interviews/` · 14. Fluxo ponta a ponta · 15. Lista consolidada de enumerações
> Os caminhos citam o código em `assets/source/`. Defeitos e código morto estão marcados para não serem copiados.


## 1. Escopo, navegação e contratos

Leitura integral dos arquivos solicitados, sem alterações no projeto. Para confirmar integração e divergências, também foram consultados a página `RH.tsx`, migrações e os endpoints de agendamento do backend.

**Convenções de referência:**
- `C/` = `src/modules/gestao/rh/nicho/madereira/components/`.
- `I/` = `src/modules/gestao/rh/nicho/interviews/`.
- “Sem filtro de empresa” significa ausência de filtro explícito naquela operação; não comprova ausência de proteção no banco.
- Restrições de migrações descrevem o código versionado, não uma inspeção do banco em produção.

### Abas efetivamente conectadas

Em `src/modules/gestao/rh/nicho/madereira/pages/RH.tsx:450–466,865–879`:

| Aba / valor interno | Componente |
|---|---|
| Pipeline / `pipeline` — aba inicial | `InterviewPipeline`, contendo `PipelineStats` |
| Banco de Talentos / `talent-pool` | `TalentPool`, com `CandidateForm`, `CandidateDetails` e `ResumeUpload` |
| Entrevistas / `interviews` | `InterviewManager`, com `InterviewForm` e `InterviewEvaluation` |
| Processo Seletivo / `selection-process` | `SelectionProcess` |
| Relatórios / `reports` | `HRReports` |

`InterviewEvaluation` também é aberto pelo Pipeline.

**Existe uma segunda implementação independente:** `RHInterviewsModule → InterviewList → InterviewScheduleForm`, consumindo `/rh/interview-schedules`. Não é o componente montado na aba Entrevistas acima. Não foi encontrada referência externa a esse módulo na busca em `src`; portanto, sua exposição por navegação não ficou demonstrada.

### Views e constantes

`madereira/utils/rhDataContract.ts:1–5` define:
- `candidatesView = vw_mod_rh_candidatos`.
- `interviewsView = vw_mod_rh_entrevistas`.
- `tenantColumn = hub_company_id`.

Todas as constantes `RH_*` de `src/core/utils/supabase-tables.ts:103–113`:

| Constante | View |
|---|---|
| `RH_EMPLOYEES` | `vw_mod_rh_funcionarios` |
| `RH_TIME_TRACKING` | `vw_mod_rh_controle_ponto` |
| `RH_CANDIDATES` | `vw_mod_rh_candidatos` |
| `RH_INTERVIEWS` | `vw_mod_rh_entrevistas` |
| `RH_FACES` | `vw_mod_rh_rostos` |
| `RH_PUNCHES` | `vw_mod_rh_batidas_ponto` |
| `RH_DAILY_TIME` | `vw_mod_rh_ponto_diario` |
| `RH_WORK_SCHEDULES` | `vw_mod_rh_jornadas` |
| `RH_PAYSLIPS` | `vw_mod_rh_holerites` |
| `RH_PAYSLIP_EVENTS` | `vw_mod_rh_holerite_eventos` |

A migração `20260330214611_a33188b5-5def-4e8b-b787-ce596fe7b5b1.sql` define as views de candidatos/entrevistas como `SELECT * FROM mod_rh.candidates/interviews`, com `security_invoker = on`, e regras de escrita para as tabelas-base.

**Tipos compartilhados ausentes:** `madereira/types/index.ts` está vazio; os componentes declaram tipos locais, frequentemente com `unknown` ou `any`.

### Permissões gerais

Nos componentes solicitados não há bloqueio de ações por perfil, nem uso de `isAdmin` para autorizar cadastro, avaliação ou upload. `useCompanyScope` fornece a empresa; isso não é, por si só, uma autorização.

As listas de entrevistadores filtram perfis de maneiras diferentes, detalhadas abaixo. Esses filtros selecionam destinatários da entrevista; **não restringem quem pode operar a tela**. A proteção efetiva das views depende do banco/RLS. O backend alternativo exige JWT no controller (`backend/src/rh/rh.controller.ts:57–60`).

---

## 2. `TalentPool.tsx` — Banco de Talentos

**Objetivo:** listar candidatos, pesquisar, filtrar e abrir cadastro/detalhes/avaliação.

### Entradas e comportamento
| Campo visível | Tipo / padrão | Opções e efeito |
|---|---|---|
| Sem rótulo; placeholder “Buscar candidatos...” | Texto, `""`, opcional | Busca nome, email ou vaga |
| Sem rótulo; seletor de classe | Select, `all` | `all` → Todas as Classes; A/B/C/D → Classe A/B/C/D |
| Sem rótulo; seletor de status | Select, `all` | `all` → Todos os Status; demais conforme enum de candidato |

Não há validações, paginação nem debounce da pesquisa. Cada alteração participa da chave de consulta.

### Banco e cache — linhas 39–68
- Query: `['candidates', companyId, searchTerm, filterClass, filterStatus]`.
- View: `vw_mod_rh_candidatos`, `select('*')`.
- Filtro obrigatório na execução: `hub_company_id = companyId`; sem empresa retorna `[]`.
- Ordenação: `classification_score DESC`.
- Pesquisa: OR de `name.ilike.%termo%`, `email.ilike.%termo%`, `position_applied.ilike.%termo%`.
- Classe/status: igualdade quando diferentes de `all`.
- Após cadastrar: fecha formulário e executa `refetch()` da consulta atual, não invalidação global.

### Exibição e mensagens
Tabela: Nome, Vaga, Experiência, Classificação, Status, Contato, Data, Ações. Mostra até duas habilidades e contador das restantes; classificação no formato `A (80)`.
- Vazio: “Nenhum candidato encontrado”.
- “Cadastrar Candidato” abre o formulário.
- “Ver Detalhes” e “Avaliar” executam exatamente a mesma abertura de detalhes; “Avaliar” não abre diretamente o formulário de avaliação (`:240–261`).
- Erros da consulta são lançados, mas não há apresentação específica de erro/carregamento.
- Não faz upload nem escrita diretamente; sem restrição local por perfil.

---

## 3. `CandidateForm.tsx` — cadastro de candidato

**Onde:** substitui a listagem do Banco de Talentos enquanto aberto. Título “Cadastrar Novo Candidato”.

### Campos — linhas 24–34,87–195
Todos começam em `""`, exceto experiência, que começa em `0`.

| Rótulo exato | Coluna / tipo | Obrigatório / validação |
|---|---|---|
| Nome Completo | `name`, texto | Sim, `required` HTML |
| Email | `email`, email | Sim, `required` e formato HTML de email |
| Telefone | `phone`, texto | Não; sem máscara |
| Vaga Pretendida | `position_applied`, texto | Sim, `required` |
| Anos de Experiência | `experience_years`, número | Não; `min=0`; conversão `parseInt(valor) || 0` |
| Nível de Escolaridade | `education_level`, select | Não |
| Habilidades (separadas por vírgula) | `skills`, textarea | Não |
| Perfil LinkedIn | `linkedin_profile`, texto | Não; não valida URL |
| Como chegou até nós | `source`, select | Não |

Escolaridade: `ensino_fundamental` → Ensino Fundamental; `ensino_medio` → Ensino Médio; `tecnologo` → Tecnólogo; `graduacao` → Graduação; `pos_graduacao` → Pós-graduação; `mestrado` → Mestrado; `doutorado` → Doutorado.

Origem: `site` → Site da empresa; `linkedin` → LinkedIn; `indicacao` → Indicação; `recrutador` → Recrutador; `evento` → Evento; `outros` → Outros.

### Banco, cache e regras — linhas 36–78
- Query `['current-user']`: `supabase.auth.getUser()`.
- Exige usuário e empresa; erros: “Usuário não autenticado” / “Empresa não selecionada”.
- Habilidades: divide por vírgula, aplica `trim`, remove entradas vazias; grava array.
- INSERT em `vw_mod_rh_candidatos`: todos os campos do estado, sobrescrevendo `skills`, acrescentando `hub_company_id` e `created_by = user.id`.
- Não envia `status`, `classification` nem `classification_score`; não calcula classificação.
- Sucesso chama callback do pai; não há invalidação própria.
- Não contém upload nem verificação de duplicidade de email.

### Mensagens
- “Candidato cadastrado” / “Candidato foi adicionado ao banco de talentos com sucesso.”
- “Erro ao cadastrar candidato” / `error.message`, destrutiva.
- Botão: “Cadastrar Candidato” → “Cadastrando...”; “Cancelar”.

**Classificação:** não existe fórmula automática A/B/C por experiência/escolaridade nesses arquivos. A migração inicial `20250915131828_198ae84a-5edf-4179-bde3-34a5ff7aba2d.sql:14–16` declara classe padrão C, pontuação 0 e status `novo`; não se deve confundir esses defaults históricos com cálculo.

---

## 4. `CandidateDetails.tsx` — detalhes e primeira impressão

**Onde:** modal do Banco de Talentos. Recebe o candidato por props; não busca registro atualizado diretamente.

Exibe nome, vaga, experiência, escolaridade bruta, email, telefone, data de cadastro, origem bruta, status, classificação, habilidades e links. LinkedIn abre `linkedin_profile`; o botão antigo de currículo usa **`resume_url`**, enquanto `ResumeUpload` usa **`resume_file_url`** (`:210–234`).

### Formulário de avaliação — linhas 43–48,245–309
Os rótulos abaixo indicam a corrupção de caracteres presente no arquivo.

| Rótulo exato | Tipo / padrão | Opções / validação |
|---|---|---|
| Status * | Select, `""` | `em_processo` → Em Processo; `contratado` → Contratado; `rejeitado` → Rejeitado |
| Classificação * (no código o acento aparece corrompido) | Select, `""` | A/B/C/D → Classe A/B/C/D |
| Pontuação (0-100) * (no código o acento aparece corrompido) | Select, `""` | Strings `"0","10",…,"100"`; rótulos numéricos |
| Observações (no código o acento aparece corrompido) | Textarea, `""` | Opcional; **não persistida** |

Validação por presença de status, classificação e score. `"0"` é string não vazia e é aceito.
Não há correlação entre classe e pontuação: é possível selecionar A e 0.

### Escrita/cache — linhas 53–92
UPDATE `vw_mod_rh_candidatos`:
- `status`, `classification`, `classification_score = parseInt(score)`.
- Filtro apenas `id = candidate.id`; **sem `hub_company_id`**.
- Invalida prefixo `['candidates']`, fecha avaliação e modal.
- Upload também invalida apenas `['candidates']`.

### Mensagens e defeitos
- “Avaliação salva” / “A avaliação do candidato foi atualizada com sucesso.” (no código o acento aparece corrompido)
- “Erro ao salvar avaliação” / `error.message`. (no código o acento aparece corrompido)
- “Campos obrigatórios” / “Por favor, preencha todos os campos da avaliação.” (no código o acento aparece corrompido)
- Título do bloco: “Avaliar Candidato primeira impressao”.
- Observações são descartadas pela mutation (`:57–61`).
- Estado da avaliação não é inicializado com os dados do candidato nem reiniciado ao trocar candidato.
- O objeto selecionado continua sendo um snapshot; invalidar a lista não atualiza automaticamente a prop do modal.
- Sem autorização por perfil; permite marcar diretamente como contratado, sem depender de entrevistas.

---

## 5. `ResumeUpload.tsx` — currículo

**Onde:** dentro de `CandidateDetails`; rótulo “Currículo”. Não existe em `CandidateForm`.

### Arquivo, armazenamento e banco — linhas 19–153
- Input de arquivo único, opcional, `accept=".pdf,.doc,.docx"`.
- Extensões aceitas, convertidas para minúsculas: `pdf`, `doc`, `docx`.
- Máximo: `10 * 1024 * 1024` bytes; exatamente esse limite é aceito.
- Lista MIME declarada: PDF, MS Word, DOCX e variantes `application/x-pdf`, `application/acrobat`, `applications/vnd.pdf`, `text/pdf`, `text/x-pdf`.
- **Defeito:** a segunda validação MIME é inócua: extensões inválidas já retornaram; extensão permitida faz a condição MIME ser falsa (`:25–60`).
- Bucket: `resumes`.
- Caminho: `resumes/${candidateId}_${Date.now()}.${ext}` — sem empresa no caminho.
- Upload por `.upload(filePath, file)`; URL por `.getPublicUrl(filePath)`, não URL assinada.
- UPDATE `vw_mod_rh_candidatos`, `resume_file_url = publicUrl`, filtro apenas `id`.
- Remover: UPDATE da mesma coluna para `null`, filtro apenas `id`; **não exclui o objeto do Storage**.
- Callback devolve URL ou `''`; o pai invalida `['candidates']`.
- Sem controle local de perfil/autenticação; sem rollback do arquivo caso a atualização do candidato falhe.

### Mensagens
- “Tipo de arquivo inválido” / “Por favor, envie apenas arquivos PDF ou Word (.doc, .docx).”
- Há variante com prefixo `Tipo de arquivo: ${file.type}.`, no ramo MIME inalcançável pelas condições atuais.
- “Arquivo muito grande” / “O arquivo deve ter no máximo 10MB.”
- “Currículo enviado” / “O currículo foi enviado com sucesso.”
- “Erro ao enviar currículo” / `error.message` ou “Erro desconhecido ao fazer upload”.
- “Currículo removido” / “O currículo foi removido com sucesso.”
- “Erro ao remover currículo” / `error.message`.
- Estados: “Currículo anexado”, “Visualizar”, “Enviar Currículo” / “Enviando...”.
- A rotina usa URL pública, mas não comprova que o bucket esteja configurado como público no ambiente.

---

## 6. `InterviewManager.tsx` — Gestão de Entrevistas

**Onde:** aba Entrevistas. Lista agenda e abre cadastro/avaliação.

### Leituras/cache — linhas 42–85
Query `['interviews', companyId]`, habilitada com empresa:
1. `vw_mod_rh_entrevistas`, `*`, `hub_company_id = companyId`, `scheduled_date ASC`.
2. Candidatos por IDs distintos: `vw_mod_rh_candidatos`, `id,name,position_applied,classification,resume_file_url`, filtro `id IN (...)`, sem filtro adicional de empresa.
3. Entrevistadores: `vw_core_profiles`, `id,name`, filtro `id IN (...)`, sem empresa.
4. Faz junção em memória; candidato/entrevistador ausentes viram `null`.

Erros das consultas auxiliares não são checados (`:60–76`). A consulta de perfis usa `name`, diferentemente dos outros formulários, que usam `first_name/last_name`; a existência efetiva dessa coluna não é comprovada pelo componente.

### Indicadores e ações
- Agendadas = quantidade com `status === 'agendada'`.
- Realizadas = quantidade com `status === 'realizada'`.
- Aprovados = quantidade com `approved` verdadeiro, independentemente do status.
- Canceladas = quantidade com `status === 'cancelada'`.
- Tabela: Candidato, Tipo, Data/Hora, Entrevistador, Status, Nota, Ações.
- “Avaliar” está disponível para **todos** os status, inclusive realizadas/canceladas.
- Depois de agendar: fecha formulário e `refetch()` da agenda.
- Nota só aparece se truthy; **nota 0 aparece como “-”** (`:282–293`).
- Fallbacks: “Nenhuma entrevista agendada”, “Candidato não encontrado”, “Não definido”.
- Sem filtros editáveis, upload próprio, escrita direta ou autorização por perfil.

---

## 7. `InterviewForm.tsx` — agendamento pela agenda

**Onde:** aberto por “Agendar Entrevista”, na aba Entrevistas.

### Campos — linhas 24–33,134–248
| Rótulo | Tipo / padrão | Obrigatoriedade / opções |
|---|---|---|
| Candidato | Select, vazio | Obrigatório; valor `id`; rótulo `nome - vaga (Classe X)` |
| Entrevistador | Select, vazio | Obrigatório; valor perfil `id`; rótulo `nome (role)` |
| Tipo de Entrevista | Select, vazio | Obrigatório; quatro etapas, conforme lista final |
| Modalidade | Select, `online` | `online` → Online; `presencial` → Presencial; `hibrido` → Híbrido |
| Data | Date, vazio | `required` |
| Horário | Time, vazio | `required` |
| Duração (min) | Select, 60 | 30 → 30 minutos; 45 → 45 minutos; 60 → 1 hora; 90 → 1h 30min; 120 → 2 horas |
| Link da Reunião | Texto, vazio | Opcional; só visível em `online`; sem validação de URL |

Tipos: `triagem` → Triagem Inicial; `tecnica` → Entrevista Técnica; `comportamental` → Entrevista Comportamental; `final` → Entrevista Final.

### Leituras/cache — linhas 35–73
- `['candidates-for-interview', companyId]`: candidatos, colunas `id,name,position_applied,classification`; empresa; status IN `novo,em_processo`; `classification_score DESC`.
- `['interviewers-form', companyId]`: `vw_core_profiles`, `id,first_name,last_name,role,email`; role IN `admin,manager,superadmin`; **global, sem empresa**.
- Nome do entrevistador: primeiro/último nome, com strings vazias para nulos; fallback email.
- Ambas habilitadas com empresa.

### Escrita e mensagens — linhas 75–125
- Exige empresa: “Company ID não encontrado”.
- Valida presença de candidato, entrevistador, tipo, data e hora.
- Data/hora local → `new Date(data + 'T' + hora).toISOString()`.
- INSERT entrevistas: `candidate_id,interviewer_id,hub_company_id,interview_type,scheduled_date,duration_minutes,location,meeting_link`.
- Link vazio vira `null`; status não é enviado.
- Sem atualização do status do candidato, verificação de conflito, datas passadas ou duplicidade.
- Sucesso: “Entrevista agendada” / “A entrevista foi agendada com sucesso.”
- Validação: “Campos obrigatórios” / “Selecione candidato, entrevistador, tipo, data e hora.”
- Erro: “Erro ao agendar entrevista” / `error.message`.
- Não invalida caches; callback provoca `refetch` da agenda. Sem upload/permissão local.

---

## 8. `InterviewPipeline.tsx` — pipeline de quatro etapas

**Onde:** aba inicial Pipeline; incorpora `PipelineStats`.

### Leituras/cache — linhas 81–144
- `['candidates-pipeline', companyId]`: candidatos `*`, empresa, `created_at DESC`.
- Depois entrevistas: `id,candidate_id,interview_type,status,score,approved,scheduled_date`; empresa e `candidate_id IN (...)`; sem ordenação.
- Agrupa entrevistas por candidato em memória; atribui `interviewer: {name: ''}` fictício, não carregado.
- `['interviewers', companyId]`: perfis `user_id,first_name,last_name,email`; `role != colaborador`; sem empresa.
- Nome por interpolação direta; nulos podem resultar em texto como “null null”, impedindo fallback de email.
- Não exclui candidatos contratados/rejeitados.

### Regras exatas — linhas 198–233
- Ordem: Triagem → Técnica → Comportamental → Final.
- Etapa concluída: existe entrevista daquele tipo com `status='realizada'` e `approved` verdadeiro.
- Progresso = `quantidade de tipos concluídos / 4 * 100`.
- Próxima etapa = etapa cuja ordem é `quantidade de tipos concluídos + 1`; **não busca o primeiro tipo faltante**.
- Status de célula usa a **primeira** entrevista encontrada daquele tipo:
  - nenhuma → `not_scheduled`; agendada → `scheduled`;
  - realizada/aprovada → `approved`; realizada/não aprovada → `rejected`;
  - cancelada → `cancelled`; outro → `unknown`.
- Sem ordenação e com entrevistas repetidas, célula e progresso podem divergir.
- Cartões de etapa contam candidatos cuja célula resulta em `approved`.
- “Avaliar” só aparece para a entrevista encontrada com status `agendada`.

### Formulário “Agendar Entrevista” — linhas 67–74,425–535
| Rótulo exato | Tipo / padrão | Opções / validação |
|---|---|---|
| Tipo de Entrevista | Select, vazio ou próxima etapa | Quatro tipos; rótulo `etapa - descrição` |
| Data | Calendário, hoje | Seleção única; sem restrição de passado |
| Horário | Time, vazio | Necessário para habilitar botão |
| Entrevistador | Select, vazio | `user_id` → nome; necessário |
| Local | Select, `online` | `online` → Online; `presencial` → Presencial |
| Duração (min) (no código o acento aparece corrompido) | Número, 60 | `parseInt`; sem mínimo/máximo/obrigatoriedade |

Descrições: “Avaliação inicial do candidato”; “Avaliação de conhecimentos técnicos”; “Avaliação de soft skills”; “Entrevista final com decisão”.

### Escrita, mensagens e defeitos
- INSERT entrevistas: candidato, empresa, tipo, entrevistador, data ISO após `setHours`, local, duração, `status='agendada'`.
- Valida candidato selecionado, entrevistador e empresa; erros: “No candidate selected”, “Entrevistador é obrigatório”, “Company ID não encontrado”.
- Sucesso/erro de agendamento iguais aos da agenda; sucesso reseta formulário e invalida **somente `['candidates-pipeline']`**.
- Fechar avaliação também invalida esse prefixo.
- Não invalida `pipeline-stats` ou `interviews`; indicadores podem ficar desatualizados.
- Não oferece link de reunião; permite reagendar repetidamente uma etapa já agendada.
- Vários `Dialog` compartilham um único estado; há triggers por linha e conteúdo central (`:376–419`).
- Mensagem de carregamento: “Carregando pipeline...”; sem mensagem específica de erro/vazio.
- Sem upload e sem autorização por perfil.

---

## 9. `InterviewEvaluation.tsx` — questionário, decisão e próxima etapa

**Onde:** modal aberto pela agenda ou pelo pipeline.

### Leituras/cache — linhas 125–142,245–293
| Chave | Origem / colunas / filtros / ordem |
|---|---|
| `['interview-questions', interview_type]` | `interview_questions`, `*`; tipo atual, `is_active=true`; `weight DESC`; sem empresa |
| `['interview-answers', interview.id]` | `interview_answers`, `*`; `interview_id`; sem empresa/ordem |
| `['interviewers-eval']` | `vw_core_profiles`, `user_id,first_name,last_name,email,role`; roles `gerente_rh,gerente_geral,admin_grupo,superadmin`; sem empresa |

Perguntas/respostas são habilitadas somente com entrevista e modal aberto. **A lista `interviewers-eval` é carregada, mas não utilizada em nenhum controle.**

### Campos do questionário — linhas 495–563,721–764
- “Resposta do Candidato”: textarea, vazio, opcional.
- “Pontuação (1-10)”: radio de 1 a 10, convertido por `parseInt`; sem seleção inicial.
- Opção adicional “Não avaliada”, valor `""`; conversão gera **`NaN`**, não `undefined`.
- “Observações do Entrevistador”: textarea, vazio, opcional.
- No resumo, rótulos têm dois-pontos: “Resposta do Candidato:”, “Pontuação (1-10):”, “Observações do Entrevistador:”.
- Edição no resumo não oferece opção “Não avaliada”.
- Não exige resposta nem nota para avançar/finalizar.
- Progresso = `(índice atual + 1) / quantidade de perguntas * 100`.
- Respostas existentes são carregadas no estado; se alguma tiver `score !== null`, abre resumo.
- Exemplos de perguntas são textos fixos de auxílio por etapa, não respostas ou resultados mockados.

### Pontuação e decisões — linhas 145–243,410–414
Defina `S = Σ(answer.score ?? 0)` e `M = Σ(question.weight * 10)`:
- Nota exibida = `M > 0 ? round(S / M * 10) : 0`.
- Aprovação grava `M > 0 ? max(round(S / M * 10), 7) : 7`.
- **O numerador não multiplica a nota pelo peso**, apesar do denominador ponderado.
- Badge considera nota exibida ≥ 7; texto informa “Nota mínima para aprovação: 7 pontos”.
- **Botões Aprovar não exigem nota ≥ 7**: forçam mínimo 7 no banco.

### Escritas
1. **Reprovar:** UPDATE entrevistas por `id`: `status='realizada',score=0,approved=false`.
2. **Aprovar:** UPDATE por `id`: `status='realizada',score=nota mínima 7,approved=true`.
3. **Aprovar e Agendar:** mesmo UPDATE; insere próxima entrevista se houver próxima etapa, data e hora.
4. **Finalizar sem Decisão:** DELETE respostas por `interview_id`; INSERT de todas as respostas do estado (`interview_id,question_id,answer,score,interviewer_notes`); UPDATE entrevista para `realizada`, sem alterar nota/aprovação.

Todas essas operações estão **sem filtro explícito de empresa**; apenas o INSERT da próxima entrevista inclui `hub_company_id`.

**Aprovar/reprovar não salvam as respostas.** Apenas “Finalizar sem Decisão” faz isso. Nenhuma decisão altera `status` do candidato ou cria funcionário.

### Próxima etapa — linhas 56–62,161–183,580–635
- Ordem fixa dos quatro tipos; após Final não existe próxima.
- Campos: “Data” date vazia; “Horário” time vazio; ambos necessários para habilitar “Aprovar e Agendar”.
- “Duração (minutos)” number, padrão `"60"`, `min=30`, `step=15`.
- “Local” select: `online` → Online, padrão; `presencial` → Presencial.
- “Link da Reunião” URL, vazio/opcional, visível apenas online.
- São controles fora de `<form>`; atributos HTML não constituem validação de submissão completa.
- Próximo entrevistador é **o usuário autenticado**, não escolhido na lista.
- INSERT inclui candidato, usuário, próximo tipo, data ISO, duração, local, link ou null, `agendada`, empresa.

### Cache, mensagens e problemas
Todas as mutations invalidam apenas `['interviews']` e `['candidates-pipeline']`; **não invalidam respostas, perguntas, estatísticas, relatórios ou seleção**.
- Reprovação: “Candidato reprovado” / “O processo seletivo foi encerrado.” — mensagem excede a escrita, que altera só a entrevista.
- Aprovação simples: “Candidato aprovado!” / “Entrevista finalizada com sucesso.”
- Aprovação/agendamento: “Candidato aprovado!” / `Próxima etapa (${tipo}) agendada com sucesso.` ou “Processo seletivo concluído com sucesso!”
- Finalização: “Entrevista finalizada” / “As respostas foram salvas com sucesso.”
- Erros: “Erro ao reprovar candidato”, “Erro ao aprovar candidato”, “Erro ao salvar respostas”, com `error.message`.
- Carregamentos: “Carregando dados da entrevista...”, “Carregando perguntas e respostas...”.
- Sem perguntas: “Nenhuma pergunta encontrada” / `Não há perguntas cadastradas para o tipo de entrevista "${tipo}".`
- UPDATEs de decisão, DELETE das respostas e UPDATE final **não checam `error` do Supabase**, podendo anunciar sucesso indevidamente.
- Delete/insert não são transacionais: falha no INSERT pode deixar respostas apagadas.
- Migração inicial citada, linha 59, restringe resposta a **1–5**, enquanto tela oferece **1–10**; não foi localizada alteração dessa restrição na busca das migrações.
- Sem upload/autorização por perfil; a consulta de entrevistadores é código sem utilização funcional.

---

## 10. `PipelineStats.tsx` — indicadores do pipeline

**Onde:** topo do Pipeline; somente leitura, sem formulário/upload/perfil específico.

Query `['pipeline-stats', companyId]`, habilitada com empresa (`:36–112`):
- Candidatos: `id`; entrevistas: `id,interview_type,status,score,approved,candidate_id`.
- Views do contrato; ambos com `hub_company_id`; sem ordenação.
- Erros são lançados; não há invalidação própria.

**Fórmulas:**
- Candidatos/Entrevistas = tamanho das respectivas listas.
- Concluídas = entrevistas com `status='realizada'`.
- Aprovados = entrevistas com `approved` verdadeiro, sem exigir realizada.
- Rejeitadas = concluídas − aprovadas; calculado, mas não exibido.
- Nota Média = soma das notas **truthy** / quantidade dessas notas; **exclui zero**.
- Taxa Conversão = aprovadas / candidatos × 100; zero se não houver candidatos.
- Por etapa: total de entrevistas, aprovadas e média das notas truthy.
- Taxa por etapa = aprovadas / total da etapa × 100; zero se total vazio.
- Notas e percentuais apresentados com uma casa decimal.

**Inconsistência:** conversão conta entrevistas aprovadas, não candidatos distintos nem contratações; pode ultrapassar 100% (`:73–90`).
Mensagens: “Carregando estatísticas...” e “Não foi possível carregar as estatísticas.”

---

## 11. `SelectionProcess.tsx` — Processo Seletivo

**Objetivo:** tabela resumida de candidatos em processo, com progresso e próxima etapa. Sem formulário, upload, escrita ou controle de perfil.

### Leituras/cache — linhas 26–104
- `['selection-process', companyId]`: candidatos `id,name,position_applied,classification,status`; empresa e `status='em_processo'`; sem ordem.
- `['selection-stats', companyId]`: candidatos `status,classification`; entrevistas `status,approved`; ambos por empresa e sem ordem.
- Queries habilitadas com empresa; erros da segunda não são checados.

### Regras e defeito principal
- O processamento usa `candidate.interviews || []`, **mas a consulta não seleciona entrevistas** (`:33–50`).
- Consequência: com a resposta correspondente ao select, todos ficam com zero entrevistas concluídas, média zero e próxima etapa Triagem Inicial.
- Fórmula pretendida: concluídas = status realizada; média = `Σ(score || 0)/concluídas`; progresso = concluídas/4 × 100.
- Próxima etapa pretendida = primeiro tipo faltante entre triagem, técnica, comportamental, final; aprovação não participa.
- Se todos os tipos concluídos: “Finalizado”.
- Indicadores: total candidatos; em processo; contratados; classe A; entrevistas realizadas.
- Taxa Aprovação = entrevistas com `approved` / **todas** as entrevistas × 100; uma casa decimal.
- Vazio: “Nenhum candidato em processo”.
- Não há invalidações disparadas pelos fluxos de recrutamento para essas duas chaves.

---

## 12. `HRReports.tsx` — Relatórios de RH

**Onde:** aba Relatórios; sem filtros de período, formulário, upload, escrita ou restrição local por perfil.

### Leituras/cache — linhas 17–57
Query `['hr-reports', companyId]`, habilitada com empresa:
- `RH_CANDIDATES`, `RH_INTERVIEWS`, `RH_TIME_TRACKING`: `select('*')`, `hub_company_id = companyId`, sem ordenação.
- Erros não são checados; falhas podem virar arrays vazios.
- Controle de ponto é carregado, mas **não participa de nenhum relatório exibido**.
- Não há invalidação dessa chave nas mutations documentadas.

### Relatórios e fórmulas
- Distribuição por Classificação: contagem A/B/C/D.
- Entrevistas por Tipo: contagem dos quatro tipos.
- Status dos Candidatos: contagem novo/em processo/contratado/rejeitado.
- Total de Candidatos = quantidade de candidatos.
- **“Entrevistas Realizadas” = todas as entrevistas**, sem filtrar status (`:96–100,128–129`).
- Contratações = candidatos com `status='contratado'`.
- Taxa de Conversão = contratados/candidatos × 100, ou zero.
- Entrevistas por Candidato = total entrevistas/total candidatos, ou zero.
- Barra dessa média = `min(média * 25, 100)`.
- Candidatos Classe A (%) = classe A/total candidatos × 100.
- Resumo por Vaga: agrupa por `position_applied`; conta candidatos, contratados e entrevistas cujos candidatos pertencem à vaga.
- Taxa Sucesso por vaga = contratados/candidatos × 100; badge destacado se proporção ≥ 0,2.
- Percentuais/média com uma casa decimal.
- Não há exportação implementada nem mensagem própria de sucesso/erro.

**Diferença importante:** conversão aqui mede contratação; em `PipelineStats` mede entrevistas aprovadas. Mesma ideia visual, denominadores/numeradores com semânticas distintas.

---

## 13. Módulo alternativo `interviews/`

### `RHInterviewsModule.tsx` e `index.ts`
O módulo apenas renderiza `InterviewList`. `index.ts:1–2` exporta `./components` e `./hooks`, mas essas pastas não contêm arquivos `index`; são exports sem destino resolvível na estrutura lida. Isso não prova falha da aba principal, que usa a outra implementação.

### `InterviewList.tsx`
**Objetivo:** listagem paginada, criação, reagendamento e exclusão via hook.

Filtros opcionais:
- “Status”: vazio → Todos; enum em maiúsculas conforme lista final.
- “Entrevistador”: texto vazio, placeholder “ID do entrevistador”.
- Alterar filtro volta à página 1.
- Tabela mostra IDs de candidato/entrevistador, data/hora pt-BR, local, tipo e status.
- Reagendar apenas `SCHEDULED`/`IN_PROGRESS`; Cancelar apenas `SCHEDULED`.
- Cancelar chama **DELETE**, não atualização para cancelado.
- Paginação: Primeira, Anterior, Próxima, Última, baseada em `meta`.

Mensagens:
- “Erro ao carregar agendamentos” + mensagem; “Carregando...”; “Nenhum agendamento encontrado”.
- Alerts: “Erro ao criar agendamento: …”, “Erro ao atualizar agendamento: …”, “Erro ao deletar agendamento: …”.
- Confirmação: “Cancelar Agendamento?” / “Tem certeza que deseja cancelar este agendamento? Esta ação não pode ser desfeita.”
- Botões: “Não, Manter” e “Sim, Cancelar”. Sem mensagem de sucesso.

**Defeitos:** novo formulário recebe `candidateId=''`, sem seletor de candidato (`:148–152`); edição guarda `editingData`, mas não passa os valores para preencher o formulário. Handlers capturam erros sem relançar, impedindo o formulário de reconhecer a falha pelo `catch` dele.

### `InterviewScheduleForm.tsx`
| Rótulo exato | Tipo / padrão | Validação / opções |
|---|---|---|
| Entrevistador * | Select, vazio | Obrigatório |
| Data e Hora * | `datetime-local`, vazio | Obrigatório por presença |
| Local * | Texto, vazio | `trim()` não vazio |
| Tipo de Entrevista | Select, `in_person` | `phone` → Telefone; `video` → Vídeo; `in_person` → Presencial |
| Notas (opcional) | Textarea, vazio | Sem validação |

Entrevistadores **mockados** (`:112–115`):
- `interviewer-1` → João Silva (Entrevistador).
- `interviewer-2` → Maria Santos (Entrevistadora).
- `interviewer-3` → Carlos Oliveira (Entrevistador).

Envia `candidate_id` recebido + estado, sem empresa e sem conversão da data para ISO UTC. `scheduledInterviewId` só altera o texto do botão para Atualizar; não carrega dados.
Erros: “Entrevistador é obrigatório”, “Data e hora são obrigatórias”, “Local é obrigatório”; falha de envio usa mensagem ou “Erro ao salvar”.
Sem upload/perfis/consulta direta. IDs mockados não satisfazem o DTO de UUID v4 do backend.

### `useInterviewSchedules.ts`
- Query `['interview-schedules', {page, ...filters}]`.
- GET `/rh/interview-schedules`: `page`, `limit=20`, filtros opcionais `candidate_id,interviewer_id,status`.
- `staleTime=5min`; `gcTime=15min`.
- POST cria; PATCH `/:id` atualiza; DELETE `/:id` exclui.
- Todas as mutations invalidam prefixo `['interview-schedules']`.
- Não envia `companyId` nem inclui empresa na chave; não usa `useCompanyScope`.
- Não compartilha cache ou persistência direta com `vw_mod_rh_entrevistas`.

### Backend desse módulo: comportamento e incompatibilidades comprovadas
Referências: `backend/src/rh/rh.controller.ts:559–635`, `rh.service.ts:216–485`, DTOs e enums da pasta `rh/`.
- Empresa vem de query `companyId` ou `user.user_metadata.company_id`; frontend não envia a empresa selecionada.
- Tabela SQL: **`interview_schedules`**, distinta das views do fluxo principal.
- Criação valida candidato em `prisma.candidates` e entrevistador em `prisma.employees`, ambos por ID/empresa.
- Conflito de criação: mesmo entrevistador, horário dentro de ±15 minutos inclusive, status SQL `SCHEDULED/IN_PROGRESS`; sem filtro de empresa nessa busca.
- INSERT grava somente candidato, entrevistador, data, status `SCHEDULED`, empresa e timestamps; **ignora local, tipo e notas enviados** (`:272–280`).
- Listagem: `*`, empresa, `scheduled_date ASC`, limit/offset; COUNT por empresa.
- Filtros opcionais são montados em `where`, mas **não aplicados nas consultas SQL** (`:304–333`).
- Detalhe filtra ID/empresa; atualização valida existência e novos IDs na empresa.
- Conflito na atualização verifica apenas horário exatamente igual, não ±15 minutos.
- UPDATE usa campos definidos do DTO em fragmento SQL interpolado; valores string não têm escape explícito (`:440–450`).
- UPDATE/DELETE finais filtram só ID, após checagem anterior de empresa.
- **Enums do backend são minúsculos**, mas SQL de criação/filtros e UI usam maiúsculos.
- Exclusão compara status aos enums minúsculos `scheduled/cancelled`; registros criados como `SCHEDULED` podem ser recusados.
- DTOs exigem UUID v4 de candidato/entrevistador, data válida, tipo enumerado e strings para local/notas; atualização também valida status minúsculo.
- Erros incluem “Candidate not found”, “Interviewer not found”, “Interview schedule not found”, conflitos de horário e `Cannot delete interview with status: ...`.
- Não há sincronização com questionários, pipeline, classificação ou contratação do fluxo principal.

---

## 14. Fluxo ponta a ponta

1. **Cadastrar:** Banco de Talentos → Cadastrar Candidato; grava dados, empresa e autor, sem classificação calculada.
2. **Anexar currículo:** Ver Detalhes → Enviar Currículo; upload em `resumes`, URL em `resume_file_url`.
3. **Primeira impressão:** Avaliar Candidato; selecionar manualmente classe A/B/C/D, pontuação 0–100 e status. Observações não são salvas.
4. **Entrar em processo:** marcar `em_processo` manualmente; agendar entrevista não realiza essa transição.
5. **Agendar Triagem:** pelo Pipeline ou Entrevistas; o segundo restringe seleção a candidatos novos/em processo; o primeiro não.
6. **Entrevistar:** abrir avaliação, responder perguntas ativas do tipo, registrar notas e observações opcionais.
7. **Persistir respostas:** somente “Finalizar sem Decisão” grava questionário; Aprovar/Reprovar isoladamente não o fazem.
8. **Decidir:** Aprovar grava entrevista realizada/aprovada e força nota mínima 7; Reprovar grava realizada/não aprovada/0, mas não rejeita o candidato.
9. **Avançar:** Aprovar e Agendar cria Técnica → Comportamental → Final, atribuindo a próxima ao usuário autenticado; agendamentos manuais também são permitidos.
10. **Concluir entrevistas:** aprovação Final não contrata automaticamente nem altera o status do candidato.
11. **Contratar:** nos arquivos lidos, a ação disponível é selecionar `contratado` na avaliação manual do candidato; **não há conversão automática em funcionário, vínculo trabalhista ou credenciais**.
12. **Acompanhar:** consultar Pipeline/Processo Seletivo/Relatórios, considerando os defeitos de cálculo, relacionamento e invalidação descritos.

## 15. Lista consolidada de enumerações

- **Status de candidato:** `novo` → Novo; `em_processo` → Em Processo; `contratado` → Contratado; `rejeitado` → Rejeitado.
- **Classificação:** `A`, `B`, `C`, `D` → Classe A/B/C/D; não há fórmula automática identificada.
- **Tipos/etapas principais:** `triagem` → Triagem/Triagem Inicial; `tecnica` → Técnica/Entrevista Técnica; `comportamental` → Comportamental/Entrevista Comportamental; `final` → Final/Entrevista Final.
- **Status de entrevista principal:** `agendada` → Agendada; `realizada` → Realizada; `cancelada` → Cancelada.
- **Status visual de etapa:** `not_scheduled` → Não Agendada; `scheduled` → Agendada; `approved` → Aprovado; `rejected` → Reprovado; `cancelled` → Cancelada; `unknown` → texto bruto.
- **Modalidade principal:** `online` → Online; `presencial` → Presencial; `hibrido` → Híbrido, apenas no formulário da agenda.
- **Escolaridade:** `ensino_fundamental`, `ensino_medio`, `tecnologo`, `graduacao`, `pos_graduacao`, `mestrado`, `doutorado`, com rótulos listados no cadastro.
- **Origem:** `site`, `linkedin`, `indicacao`, `recrutador`, `evento`, `outros`, com rótulos listados no cadastro.
- **Filtros gerais:** `all` → Todas as Classes/Todos os Status; `""` → Todos no módulo alternativo.
- **Tipo do módulo alternativo:** `phone` → Telefone; `video` → Vídeo; `in_person` → Presencial.
- **Status alternativo na UI/SQL:** `SCHEDULED` → Agendado; `IN_PROGRESS` → Em Andamento; `COMPLETED` → Concluído; `CANCELLED` → Cancelado; `NO_SHOW` → Não Compareceu.
- **Status alternativo no enum backend:** `scheduled`, `in_progress`, `completed`, `cancelled`, `no_show` — incompatíveis em caixa com UI/SQL.
- **Perfis usados em filtros:** `admin`, `manager`, `superadmin`; `gerente_rh`, `gerente_geral`, `admin_grupo`; exclusão de `colaborador` no Pipeline.
- **Categorias de pergunta na migração inicial:** `tecnica`, `comportamental`, `cultural`, `experiencia`, `motivacao`.
