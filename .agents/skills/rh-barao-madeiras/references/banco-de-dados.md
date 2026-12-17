# Banco de dados do RH

O DDL completo, extraído do banco real, está em `assets/sql/schema.sql` (tabelas, restrições, índices, funções, gatilhos, políticas, views, regras e arquivos). Este arquivo explica o que cada peça é e o que cuidar ao recriar. As 24 perguntas padrão de entrevista estão em `assets/sql/seed-interview-questions.sql`.

## Desenho geral
- Tabelas no schema `mod_rh`, que não é exposto na API. O aplicativo só usa views do schema `public` com prefixo `vw_mod_rh_`, todas com `security_invoker = on`, de modo que as políticas das tabelas valem para quem consulta.
- Toda linha tem `hub_company_id` (empresa). Toda consulta do app filtra por ele.
- Gravação pelas views: as antigas (`candidatos`, `entrevistas`, `funcionarios`, `controle_ponto`) têm regras `INSTEAD OF` com `RETURNING`; as novas (`ponto_diario`, `jornadas`) são views simples de uma tabela e por isso aceitam escrita direta; as de rosto, batidas e holerites são só leitura.
- Dados sensíveis (vetores de rosto, batidas, assinatura de holerite) só são gravados por funções `public.rh_*` com `SECURITY DEFINER`, executáveis apenas pela chave de serviço, chamadas pelas funções do servidor.

## Tabelas
| Tabela (`mod_rh.`) | View do app | Para quê | Linhas em 17/12/2026 |
| --- | --- | --- | --- |
| `employees` | `vw_mod_rh_funcionarios` | cadastro do funcionário; `user_id` liga ao login (opcional) | 15 |
| `candidates` | `vw_mod_rh_candidatos` | banco de talentos | 8 |
| `interviews` | `vw_mod_rh_entrevistas` | entrevistas por etapa | 20 |
| `interview_questions` | (tabela lida direto) | perguntas por tipo de entrevista, com peso | 24 |
| `interview_answers` | (tabela lida direto) | respostas e notas | 0 |
| `credential_emails` | — | registro de envios de credenciais | 0 |
| `grades` | — | cargos/níveis; sem tela | 0 |
| `time_tracking` | `vw_mod_rh_ponto_diario` (nova) e `vw_mod_rh_controle_ponto` (antiga, Móveis) | resumo do ponto por dia | 0 |
| `time_punches` | `vw_mod_rh_batidas_ponto` | cada batida facial | 0 |
| `face_enrollments` | `vw_mod_rh_rostos` (sem os vetores) | cadastro do rosto | 0 |
| `work_schedules` | `vw_mod_rh_jornadas` | jornada por funcionário | 1 |
| `payslips` | `vw_mod_rh_holerites` | holerites | 0 |
| `payslip_events` | `vw_mod_rh_holerite_eventos` | histórico dos holerites | 0 |

Fora desta skill a pedido do dono: `employee_history` (histórico de funcionários), sua view e o bucket `hr-employee-documents`.

## Valores permitidos (validações do banco)
- `candidates.status`: novo, em_processo, contratado, rejeitado (padrão novo). `classification`: A, B, C, D (padrão C). `classification_score`: 0 a 100.
- `interviews.interview_type` e `interview_questions.interview_type`: triagem, tecnica, comportamental, final. `interviews.score`: 0 a 10. `interviews.status` usado pelo app: agendada, realizada, cancelada (padrão agendada). `location` padrão online.
- `interview_questions.weight`: 1 a 5. `interview_answers.score`: **1 a 5 no banco**, mas a tela oferece 1 a 10 (defeito conhecido; ver recrutamento).
- `time_punches.punch_type`: in, break_start, break_end, out. `device`: kiosk, mobile. Único por funcionário + dia + tipo.
- `time_tracking.status` usado pelo app: present, absent, late, vacation, sick. `source`: manual, face. Único por funcionário + dia.
- `payslips.kind`: mensal, adiantamento, decimo_terceiro, ferias, rescisao. `status`: pending, viewed, contested, signed, replaced, cancelled. Um ativo por funcionário + mês + tipo.
- `payslip_events.event_type`: uploaded, viewed, contested, answered, signed, replaced, cancelled. `actor_role`: gestor, funcionario.
- `employees.role` (texto livre, padrão colaborador); valores em uso: admin_grupo, colaborador, gerente_comercial, gerente_financeiro, superadmin, vendedor. `department` é texto livre e hoje tem grafias duplicadas ("Comercial", "COMERCIAL", "Comercial "); no sistema novo use lista fechada.

## Quem acessa o quê
Três funções auxiliares em `mod_rh` (definer, leem `core.profiles` e `core.core_user_companies`):
- `rh_can_manage(empresa)`: papel `superadmin` ou `admin`, ou `manager` vinculado à empresa.
- `rh_is_company_member(empresa)`: vinculado à empresa, ou `superadmin`/`admin`.
- `rh_my_employee_ids()`: funcionários cujo `user_id` é o usuário logado.

| Dado | Leitura | Escrita pelo cliente |
| --- | --- | --- |
| rostos, batidas | gestor da empresa, ou o próprio funcionário | nenhuma (só servidor) |
| jornadas | membro da empresa | gestor da empresa |
| holerites e eventos | gestor da empresa, ou o próprio funcionário (sem os cancelados) | nenhuma (só servidor) |
| funcionários | vinculados à empresa, ou superadmin/admin | idem |
| candidatos, entrevistas, perguntas, respostas, ponto diário, credenciais, cargos | ver alerta abaixo | ver alerta abaixo |

**Alerta de segurança herdado:** as tabelas antigas (candidatos, entrevistas, perguntas, respostas, `time_tracking`, `credential_emails`, `grades`) têm, além da regra por empresa, uma política "Enable access to authenticated users" com `USING (true)`, que libera tudo para qualquer usuário logado e anula o isolamento por empresa. O dono decidiu não removê-la no sistema original porque é compartilhada com outra empresa congelada. **No sistema novo não recrie essa política**: mantenha só a regra por empresa (ou `rh_can_manage` para escrita).

## Dependências fora do RH (precisam existir ou ser adaptadas)
- `auth.users` e `auth.uid()` (login).
- `core.profiles`: `user_id`, `email`, `first_name`, `last_name`, `role` (enum `core_user_role`: superadmin, admin, manager, user), `profile_type` (perfil de negócio, por exemplo vendedor), `status`, `must_change_password`, `hub_company_id` (frequentemente nulo; não usar para descobrir a empresa).
- `core.core_user_companies`: `user_id`, `company_id`, `is_default`. É a fonte de verdade do vínculo usuário × empresa.
- `core.core_companies`: `id`, `code` (MADEIRAS, MOVEIS), nomes. O código decide se o RH novo está liberado.
- Chaves estrangeiras antigas apontam para `core.profiles_legacy_archive` (`candidates.created_by`, `interviews.interviewer_id`) e as políticas dos buckets de currículo também. É legado: no sistema novo aponte para a tabela de perfis atual.
- `public.update_updated_at_column()` (gatilho genérico de `updated_at`) e `public.log_candidate_access()` (auditoria de candidatos) estão no `schema.sql`.

## Arquivos (buckets)
| Bucket | Privado | Limite | Tipos | Caminho | Uso |
| --- | --- | --- | --- | --- | --- |
| `hr-time-photos` | sim | 2 MB | JPEG | `{empresa}/{funcionário}/{data}/{tipo}-{ms}.jpg` e `.../cadastro/rosto-{ms}.jpg` | fotos das batidas e do cadastro |
| `hr-payslips` | sim | 5 MB | PDF | `{empresa}/{funcionário}/{uuid}.pdf` | holerites |
| `resumes` | sim | padrão | qualquer | `resumes/{candidato}_{ms}.{ext}` | currículos (a tela usa `getPublicUrl` em bucket privado: o link não abre; use link assinado no sistema novo) |
| `candidate-resumes` | sim | padrão | qualquer | — | sem uso encontrado no app |

## Ao recriar em outro banco
1. Crie primeiro perfis, vínculo usuário × empresa e empresas (ou adapte as três funções auxiliares ao modelo de permissões do sistema novo).
2. Rode as seções do `schema.sql` na ordem indicada no topo do arquivo, trocando as referências a `core.profiles_legacy_archive` e deixando de fora a política aberta.
3. Dê `GRANT SELECT` nas tabelas novas a `authenticated` e `ALL` a `service_role`; nas views, `SELECT` (e escrita onde a tela grava) a `authenticated`. Tire `EXECUTE` das funções `rh_*` de `PUBLIC`, `anon` e `authenticated`.
4. Crie os buckets com os limites da tabela e as políticas da seção 10 do `schema.sql`.
5. Carregue `seed-interview-questions.sql`.
