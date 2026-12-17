# Arquitetura, mapa de arquivos e ordem para portar

## Pilha do sistema original
- Tela: React 19 + Vite + TypeScript + Tailwind + componentes shadcn/ui (importados de `@/core/ui/library/*`), `react-router-dom` 6, `@tanstack/react-query` 5 para toda leitura e escrita, `react-hook-form` em formulários antigos, `lucide-react` para ícones, `xlsx` 0.20.3 para exportar planilha, `@vladmandic/face-api` ^1.7.15 para o rosto.
- Servidor: Supabase (Postgres com segurança por linha, Auth por e-mail e senha, Storage, Edge Functions em Deno). Envio de e-mail pelo Resend, encapsulado em `_shared/emailSender.ts`.
- Em outra pilha, o equivalente é: banco relacional com filtro por empresa, autenticação por e-mail e senha, armazenamento privado de arquivos com links temporários, e um servidor para as operações sensíveis.

## Rotas
| Rota | Tela | Quem entra | Moldura |
| --- | --- | --- | --- |
| `/rh` | `pages/RH.tsx` (abas) | perfis de gestão | com menu lateral |
| `/rh/ponto-quiosque` | `pages/PontoQuiosque.tsx` | perfis de gestão | tela cheia, sem menu |
| `/meu-ponto` | `pages/MeuPonto.tsx` | qualquer usuário logado | com menu lateral |
| `/meus-holerites` | `pages/MeusHolerites.tsx` | qualquer usuário logado | com menu lateral |

Perfis de gestão aceitos na rota (lista `MANAGEMENT_ROLES` em `src/app/AppShell.tsx`): superadmin, admin, admin_grupo, manager, gerente, gerente_geral, gerente_comercial, gerente_financeiro, gerente_rh, gerente_operacoes, gerente_logistica, gerente_producao, gerente_marketing (confira a lista completa no arquivo). A rota só esconde a tela; quem realmente protege os dados são as regras do banco e as funções do servidor, que usam os papéis do banco (superadmin, admin, manager, user).

Na tela inicial do Barão das Madeiras há três cartões: "Recursos Humanos" (→ `/rh`), "Meu Ponto" (→ `/meu-ponto`) e "Meus Holerites" (→ `/meus-holerites`).

## Abas de `/rh` no Barão das Madeiras (nesta ordem)
Pipeline (inicial) · Controle de Ponto · Holerites · Funcionários · Banco de Talentos · Entrevistas · Processo Seletivo · Relatórios · Credenciais.
Subtítulo: "Gerencie funcionários, controle de ponto, holerites e processos seletivos". No topo há o selo da empresa ("Madeireira", em verde).
Na outra empresa a página troca Holerites por "Novo Registro" e usa o ponto antigo; isso não faz parte do que se copia.

## Empresa ativa
`useCompanyScope()` (em `src/core/hooks/`) devolve `data.companyId` e `data.companyCode`. A empresa vem do vínculo usuário × empresa e pode ser trocada por quem tem mais de uma (guardada em `localStorage.currentCompanyId`). O RH considera "Madeiras" quando o código contém "MAD" e bloqueia ponto facial e holerites quando contém "MOV". Em um sistema de uma empresa só, substitua por uma constante, mas mantenha a coluna de empresa nas tabelas.

## Nomes das views usados pela tela (`src/core/utils/supabase-tables.ts`)
`RH_EMPLOYEES` = vw_mod_rh_funcionarios · `RH_CANDIDATES` = vw_mod_rh_candidatos · `RH_INTERVIEWS` = vw_mod_rh_entrevistas · `RH_FACES` = vw_mod_rh_rostos · `RH_PUNCHES` = vw_mod_rh_batidas_ponto · `RH_DAILY_TIME` = vw_mod_rh_ponto_diario · `RH_WORK_SCHEDULES` = vw_mod_rh_jornadas · `RH_PAYSLIPS` = vw_mod_rh_holerites · `RH_PAYSLIP_EVENTS` = vw_mod_rh_holerite_eventos · `RH_TIME_TRACKING` = vw_mod_rh_controle_ponto (ponto antigo).

## Mapa de `assets/source/`
```text
src/modules/gestao/rh/nicho/madereira/
  pages/RH.tsx                 página com as abas (em uso)
  pages/PontoQuiosque.tsx      tablet de ponto
  pages/MeuPonto.tsx           ponto do funcionário
  pages/MeusHolerites.tsx      holerites do funcionário
  pages/RHAlt.tsx, RHPage.tsx  sem uso; não copiar
  components/EmployeeForm.tsx, EmployeeDetails.tsx, CredentialsMonitorPanel.tsx    funcionários e acessos
  components/TalentPool.tsx, CandidateForm.tsx, CandidateDetails.tsx, ResumeUpload.tsx    candidatos
  components/InterviewManager.tsx, InterviewForm.tsx, InterviewEvaluation.tsx    entrevistas
  components/InterviewPipeline.tsx, PipelineStats.tsx, SelectionProcess.tsx, HRReports.tsx    acompanhamento
  components/ponto/            faceEngine, FaceCamera, FaceEnrollDialog, EmployeeFaceButton, TimeTrackingManager, usePunch
  components/holerite/         payslipApi, PayslipDetails, PayslipManager
  utils/punchRules.ts, payslipRules.ts (+ testes)    reexportam as regras do servidor
  utils/rhDataContract.ts      nomes das views de candidatos e entrevistas
  config/                      registro do módulo no menu (não é o que define a rota)
src/modules/gestao/rh/nicho/interviews/    segunda implementação sem uso; não copiar
supabase/functions/
  _shared/punchRules.ts, payslipRules.ts   regras (fonte única)
  _shared/rhFaceAuth.ts                    valida usuário, empresa e papel
  _shared/emailSender.ts, cors.ts          envio de e-mail e cabeçalhos
  rh-face-enroll, rh-face-punch, rh-payslip
  create-employee-user, resend-employee-credentials, reset-password-temp
  user-management                          gestão geral de usuários; o cadastro de funcionário com acesso passa por ela
```
`EmployeeDetails.tsx` importa a lista de histórico do funcionário, que não está na skill: remova essa seção ao portar. Não estão na skill: os modelos de rosto (`public/models/face`, ver ponto facial), os componentes de interface genéricos, `useCompanyScope`, o cliente do Supabase.

## Segredos de ambiente das funções do servidor (só os nomes)
`SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (padrão da plataforma), `RESEND_API_KEY` (e-mail) e `SITE_URL` (endereço do app usado nos links dos e-mails). Confira em `assets/source/supabase/functions/` antes de configurar.

## Ordem sugerida para portar
1. Base: empresas, perfis com papel, vínculo usuário × empresa, login.
2. Banco do RH (`references/banco-de-dados.md`).
3. Funcionários e acessos, porque ponto e holerite dependem do funcionário ligado a um login.
4. Ponto facial: regras + testes → funções do servidor → cadastro do rosto → tablet e celular → tela do gestor.
5. Holerites: regras + testes → função do servidor → tela do gestor → tela do funcionário.
6. Recrutamento, corrigindo os defeitos listados.
7. Testes de aceitação: os de regras passam; cadastrar rosto e bater as 4 batidas no tablet e no celular; 5ª batida recusada; enviar, abrir, contestar, responder, assinar holerite; tentar alterar holerite assinado e falhar; usuário de outra empresa não vê nada.
