# RH — Funcionários, Credenciais e Página Principal

> Conteúdo: 1. Escopo e conclusões principais · 2. Arquivos, rotas e implementação efetivamente usada · 3. Empresa ativa e código da empresa · 4. Página principal — `pages/RH.tsx` · 5. Cadastro e edição — `components/EmployeeForm.tsx` · 6. Detalhes — `components/EmployeeDetails.tsx` · 8. Credenciais — `components/CredentialsMonitorPanel.tsx` · 9. Edge Functions · 10. Primeiro acesso e fluxo ponta a ponta real · 11. Defeitos, código morto e inconsistências
> Os caminhos citam o código em `assets/source/`. Defeitos e código morto estão marcados para não serem copiados.


## 1. Escopo e conclusões principais

Documentação baseada em leitura estática do código e das migrações citadas. Nenhum arquivo foi alterado; não foram executadas operações no banco nem envios de e-mail.

**Conclusão central:** o fluxo solicitado — cadastrar com acesso → receber credenciais por e-mail → trocar senha → reenviar — **não está integrado dessa maneira na implementação atual**:
- O cadastro ativo chama `user-management/create_user`, **não** `create-employee-user`.
- Essa ação cria acesso local, **não envia e-mail** e grava o perfil como `pending`, apesar de o formulário pedir `approved`.
- O reenvio envia **link de recuperação**, não a senha temporária original.
- O monitor consulta uma tabela que essas funções não alimentam.
- A troca obrigatória existe, mas há inconsistências entre flag do perfil, metadados do Auth e resolução da empresa.

### Convenções de referência

Caminho-base **RH**: `src/modules/gestao/rh/nicho/madereira/`. Assim, `components/EmployeeForm.tsx:150` refere-se ao arquivo dentro desse diretório.

Caminho-base **EF**: `supabase/functions/`.

## 2. Arquivos, rotas e implementação efetivamente usada

| Arquivo | Situação observada |
|---|---|
| `pages/RH.tsx` | Página ativa de `/rh`, importada em `src/app/routes.ts:44` e montada em `AppShell.tsx:204–210`. |
| `pages/RHAlt.tsx` | Alternativa sem referência de importação/rota encontrada em `src`. Não é a página ativa. |
| `pages/RHPage.tsx` | Placeholder, **referenciado por uma configuração de rota**: `config/module.config.ts:10,24–30`. Não é correto classificá-lo simplesmente como “sem rota”. |
| `RHModule.tsx:3–9` | Placeholder: “RH” / “Módulo RH em desenvolvimento”. Sem montagem de rota encontrada; somente reexportado por `index.ts:5`. |
| `config/index.ts`, `types/index.ts` | Arquivos vazios. |
| `config/settings.config.tsx:8` | Configurações do módulo: lista vazia. |

### Configuração modular e duplicidade de `/rh`

- `config/module.config.ts:12–36`: módulo `rh`, nome “Recursos Humanos”, versão `1.0.0`, sistema `hr`, área `rh`, ordem `7`, habilitado.
- Declara `/rh` apontando para `RHPage`, com autenticação e layout.
- O bootstrap descobre recursivamente esses arquivos: `src/core/systems/bootstrap/registerModules.ts:36–41,68–86`.
- As rotas dinâmicas são geradas sem deduplicação: `src/core/systems/routing/DynamicRoutes.tsx:32–41`.
- A rota estática de `/rh` vem antes das dinâmicas no `AppShell` e aponta para `RH.tsx`; existe, portanto, **declaração duplicada**, não duas páginas RH equivalentes.
- A rota dinâmica usa apenas `ProtectedRoute`, sem `allowedRoles` (`DynamicRoutes.tsx:88–100`), diferentemente da estática.
- Menu: “RH”, descrição “Recursos Humanos”, `/rh`, ordem `7`; visibilidade por `ModuleAccessService.canAccessSync('rh', permissions)` (`config/menu.config.ts:9–20`). Visibilidade do menu não equivale à autorização da rota.

### Rotas solicitadas

| Rota | Página | Proteção no `AppShell` |
|---|---|---|
| `/rh` | `RH.tsx` | `ProtectedRoute allowedRoles={MANAGEMENT_ROLES}` + `ModularLayout`. |
| `/rh/ponto-quiosque` | `PontoQuiosque.tsx` | Mesma lista gerencial; sem `ModularLayout`. |
| `/meu-ponto` | `MeuPonto.tsx` | `ProtectedRoute`, sem lista de perfis + layout. |
| `/meus-holerites` | `MeusHolerites.tsx` | `ProtectedRoute`, sem lista de perfis + layout. |

Referências: `routes.ts:16–19,44–47`; `AppShell.tsx:184–210`.

**MANAGEMENT_ROLES**, em `AppShell.tsx:63–77`:
`superadmin`, `admin`, `admin_grupo`, `manager`, `gerente`, `gerente_geral`, `gerente_comercial`, `gerente_financeiro`, `gerente_rh`, `gerente_operacoes`, `gerente_logistica`, `gerente_producao`, `gerente_marketing`.

As páginas de quiosque, ponto próprio e holerites verificam `isMoveisCompany(companyCode)`. Exibem, respectivamente:
- “Ponto facial disponível apenas para o Barão das Madeiras.” (`PontoQuiosque.tsx:88`);
- “O ponto facial está disponível apenas para o Barão das Madeiras.” (`MeuPonto.tsx:124`);
- “Os holerites estão disponíveis apenas para o Barão das Madeiras.” (`MeusHolerites.tsx:119`).

### `ProtectedRoute`

Em `src/core/systems/routing/components/ProtectedRoute.tsx:23–73`:
1. Aguarda autenticação e, para usuário autorizado, empresa resolvida (`companyReady || currentCompany`).
2. Exibe “Verificando autenticação...”.
3. Sem usuário/autorização: redireciona a `/auth`; caminhos contendo `moveis` ou `madeiras` vão ao login correspondente, preservando `from`.
4. Com `mustChangePassword`: redireciona a `/reset-password`, exceto nessa própria rota.
5. Se houver `allowedRoles`, compara com `profile.role`, em minúsculas.
6. Perfil não permitido: “Acesso negado” / “Seu usuário não possui permissão para acessar esta área.”.

## 3. Empresa ativa e código da empresa

### Fontes e precedência

`src/core/hooks/useCompanyScope.ts:47–165`:
- Inicializa override com `localStorage.currentCompanyId`.
- Com sessão, chama `ensureCompanySync()`, salvo se houver simulação de usuário/cargo.
- Enquanto o contexto carrega, pode devolver o ID do armazenamento.
- Depois, prioriza override presente na lista de empresas.
- Em simulação, override inválido cai na primeira empresa disponível.
- Fora dessa condição, o retorno final ainda pode preservar override inválido: `overrideCompanyId || defaultCompanyId || primeiraEmpresa || null`.
- Código efetivo: código da empresa encontrada pelo ID; senão, código da empresa padrão. **Não usa diretamente `overrideCompanyCode` no retorno público**.

`useCompanyScopeCache.ts:75–89,106–205`:
- Usuário real vem do `AuthContext`; chave `['real-user-profile', user?.id]`, validade de cinco minutos.
- Contexto: `['context-profile', impersonatedUserId, realUserId]`, validade de dois minutos.
- Lê `vw_core_profiles`: `user_id, role, status`, por `user_id`.
- Empresas via RPC `get_user_accessible_companies`.
- Padrão: registro `is_default`; na ausência, primeiro resultado.
- Opções: `id`, nome derivado de `trade_name` ou “Sem nome”, `code`.
- O hook possui ramo de simulação por usuário, mas o compositor lhe passa sempre `impersonatedUserId: undefined` (`useCompanyScope.ts:55–57`).

### Sincronização

`src/core/utils/companySync.ts:54–179`:
- Valida usuário e empresas acessíveis.
- Prioriza código explícito de `selected_company` se corresponder a outra empresa permitida; depois ID armazenado válido; depois padrão/primeira.
- Falha de autenticação/RPC ou nenhuma empresa: limpa armazenamento de empresa.
- Ressincronização condicionada a cinco minutos.
- `setCompanyId()` atualiza estado, armazenamento, atributo DOM `data-company` e evento `companyChanged`, quando encontra código.
- `useCompanyScopeSync.ts:48–87` escuta esse evento e sincroniza armazenamento/tema.

**Permissão do seletor:** `isAdmin` significa nível efetivo `<= LEVEL_1`, não a lista `MANAGEMENT_ROLES`. Inclui os mapeamentos `master`, `superadmin`, `admin`, `admin_grupo`, `diretoria_loja`, `diretoria_madereira`, `gerente_geral` (`accessLevels.ts:31–58`).

## 4. Página principal — `pages/RH.tsx`

### Objetivo, navegação e diferenças por empresa

Referências: `RH.tsx:63–87,406–477,691–891`.

- Título “Recursos Humanos”; “Voltar” navega a `/home`.
- `isMoveis`: código em maiúsculas contém `MOV`; tema azul e badge “Móveis”.
- `isMadeiras`: código contém `MAD`; habilita recursos novos.
- Caso não seja Móveis, tema verde e badge “Madeireira”, **mesmo se o código não identificar Madeiras**.
- Descrição Madeiras: “Gerencie funcionários, controle de ponto, holerites e processos seletivos”.
- Demais: “Gerencie funcionários, controle de ponto e folha de pagamento”.
- Seletor de empresa sem rótulo textual próprio: placeholder “Selecione a empresa”; valor = ID; rótulo = nome e código entre parênteses.
- Aba inicial: `pipeline`, não Funcionários.

| Valor da aba | Rótulo exato | Conteúdo |
|---|---|---|
| `pipeline` | Pipeline | `InterviewPipeline`, sem props de empresa. |
| `time-tracking` | Controle de Ponto | Madeiras com empresa: `TimeTrackingManager`; demais: ponto legado. |
| `payslips` | Holerites | Só Madeiras; `PayslipManager(companyId, employees)`. |
| `new-record` | Novo Registro | Gatilho só não-Madeiras; formulário legado permanece declarado. |
| `employees` | Funcionários | Lista, cadastro/edição ou detalhes. |
| `talent-pool` | Banco de Talentos | `TalentPool`. |
| `interviews` | Entrevistas | `InterviewManager`. |
| `selection-process` | Processo Seletivo | `SelectionProcess`. |
| `reports` | Relatórios | `HRReports`. |
| `credentials` | Credenciais | `CredentialsMonitorPanel(companyId)`. |

Cadastro facial aparece apenas em Madeiras, para funcionário não arquivado e com empresa ativa (`RH.tsx:766–771`). Os componentes delegados de recrutamento/ponto/holerite não têm seus formulários definidos em `RH.tsx`.

### Leituras e cache da lista

`RH.tsx:95–157`:
- View `vw_mod_rh_funcionarios`, `select('*')`, filtro `hub_company_id = empresa`, ordem `name` ascendente.
- Chave `['mod_rh_funcionarios', companyId]`; habilitada somente com empresa.
- Complementa com `vw_core_profiles`, colunas `user_id,status,is_active,role`, filtro `user_id IN (...)`, sem filtro adicional de empresa.
- Acrescenta ao objeto: `profile_status`, `profile_is_active`, `profile_role`.
- Realtime: canal `mod_rh_funcionarios-changes`, schema `public`, nome da view como tabela, evento `*`, filtro de empresa; invalida a mesma chave e remove canal ao desmontar.

### Cartões e ações

- Mostram nome; e-mail ou “Sem e-mail”; `role` bruto; cargo e departamento ou “Sem departamento”.
- Com `user_id`: “Acesso ao Sistema” apenas se `profile_status === 'approved'`; senão “Acesso Bloqueado”.
- Situação separada: “Ativo” / “Arquivado”.
- Botões: “Novo Funcionário”, “Visualizar Completo”, “Editar”, “Arquivar”/“Desarquivar”, “Excluir”.
- Não há busca, paginação nem filtro de arquivados.
- Rodapé com acesso: “Acesso: a aprovação, empresa, perfil e senha provisória são definidos em Configurações > Usuários.”
- Sem acesso: “Sem acesso ao sistema: cadastre o e-mail no RH e conclua a liberação em Configurações > Usuários.”

### Arquivamento e exclusão

`RH.tsx:159–242`:
- Arquivar/desarquivar: atualiza somente `is_archived`, filtro **apenas `id`**; não altera Auth, aprovação ou atividade do perfil; sem confirmação.
- Sucesso: “Funcionário arquivado”/“Funcionário desarquivado” + “A operação foi realizada com sucesso.”.
- Erro: “Erro ao arquivar funcionário” + mensagem técnica.
- Excluir: confirmação nativa “Tem certeza que deseja excluir este funcionário? Esta ação não pode ser desfeita.”.
- Busca `user_id` por `id`; o erro dessa busca não é tratado.
- Com vínculo: chama `user-management`, `{action:'delete_user', userId}`; exige sucesso.
- Depois executa `delete` na view por `id`, mesmo após a limpeza pela função.
- Sucesso: “Funcionário excluído” / “O funcionário foi removido do sistema.”; retorna à lista.
- Erro: “Erro ao excluir funcionário” + mensagem; erro de resposta sem sucesso: “Falha ao excluir usuário do sistema”.
- Ambas invalidam `['mod_rh_funcionarios', companyId]`.

### Estados e permissões

- Lista vazia: “Nenhum funcionário encontrado”.
- Cadastro aguardando escopo: “Carregando dados da empresa...”.
- Sem empresa: “Empresa não identificada”; “Não foi possível identificar a empresa atual. Por favor, recarregue a página.”; botão “Recarregar Página”.
- Credenciais sem empresa: “Selecione uma empresa para visualizar as credenciais.”.
- Não há autorização específica por botão dentro da página: qualquer perfil admitido na rota vê essas ações; operações diretas dependem também das políticas do banco, e ações de usuário exigem administrador na EF.

### Ponto legado presente na página

`RH.tsx:244–403,479–689`:
- Filtro “Data:”, `date`, padrão hoje calculado em UTC.
- Consulta `vw_mod_rh_controle_ponto`, `*`, empresa + `date`, ordem `check_in_time`.
- Chave `['time-tracking', selectedDate, companyId]`; complementa perfis com `user_id,name,email`.
- Formulário “Novo Registro de Ponto”, descrição “Registre ou corrija o ponto de um funcionário”:

| Rótulo | Tipo / regra |
|---|---|
| Funcionário * | Select obrigatório; valor `employee.user_id`, rótulo `nome - email`; inclui toda a lista, inclusive sem acesso/arquivados. |
| Data * | `date`, obrigatório, sem padrão definido. |
| Status * | Select obrigatório: `present`→Presente; `absent`→Ausente; `late`→Atrasado; `vacation`→Férias; `sick`→Atestado Médico. |
| Horário de Entrada / Horário de Saída | `time`, opcionais. |
| Início da Pausa / Fim da Pausa | `time`, opcionais. |
| Horas Calculadas | Somente exibição, uma casa decimal, extras acima de oito horas. |
| Observações | Textarea opcional, três linhas. |

- Sem máscaras ou validação de sequência dos horários.
- Total = saída − entrada − pausa, limitado ao mínimo zero; extras = máximo entre zero e total − 8. Não trata virada de dia.
- Insere dados do formulário + `hub_company_id,total_hours,overtime_hours`; não atualiza registro existente.
- Invalida prefixo `['time-tracking']`, limpa formulário.
- Mensagens: “Registro de ponto criado” / “O registro foi adicionado com sucesso.”; “Erro ao criar registro” + erro; “Company ID não encontrado”.
- Lista: “Carregando registros...”, “Nenhum registro encontrado para esta data”; campos “Total de Horas”, “Entrada”, “Saída”, “Início Pausa”, “Fim Pausa”, “Observações”.
- Badge `sick` aparece como “Atestado”; status desconhecido usa “Presente”.

## 5. Cadastro e edição — `components/EmployeeForm.tsx`

### Objetivo e campos

Referências: linhas `13–87,226–399`. Títulos “Cadastrar Novo Funcionário” / “Editar Funcionário”; descrições “Preencha os dados do novo funcionário” / “Atualize as informações do funcionário”.

Todos os textos começam vazios; salário começa `undefined`; função começa `colaborador`. Na edição, carrega valores existentes, datas cortadas em dez caracteres e senha sempre vazia.

| Rótulo exato | Campo / tipo | Obrigatoriedade, máscara e validação |
|---|---|---|
| Nome Completo * | `name`, texto | Obrigatório no React Hook Form; sem trim, tamanho mínimo ou mensagem inline. |
| E-mail | `email`, `email` | Opcional; validação nativa do tipo; desabilitado na edição. |
| Senha temporária de acesso | `access_password`, senha | Só criação; mínimo oito caracteres verificado na mutação, apenas quando há e-mail. |
| CPF | `cpf`, texto | Opcional; placeholder `000.000.000-00`, **sem máscara nem validação de CPF**. |
| Telefone | `phone`, texto | Opcional; placeholder `(00) 00000-0000`, **sem máscara**. |
| Data de Nascimento | `birth_date`, `date` | Opcional; sem limites de data/idade. |
| Data de Admissão | `hire_date`, `date` | Opcional; sem limites ou comparação com nascimento. |
| Cargo | `position`, texto | Opcional; texto livre. |
| Departamento | `department`, texto | Opcional; texto livre. |
| Salário | `salary`, `number`, passo `0.01` | Opcional; sem mínimo, máscara monetária ou `valueAsNumber`. |
| Função no Sistema * | `role`, Select + input oculto | Obrigatório; padrão `colaborador`. |
| Endereço Completo | `address`, textarea | Opcional; três linhas, sem estrutura/validação de CEP. |

**Opções de função, valor → rótulo:**  
`colaborador`→Colaborador; `vendedor`→Vendedor; `gerente_logistica`→Gerente de Logística; `gerente_producao`→Gerente de Produção; `gerente_marketing`→Gerente de Marketing; `gerente_financeiro`→Gerente Financeiro; `gerente_comercial`→Gerente Comercial; `gerente_rh`→Gerente de RH; `gerente_geral`→Gerente Geral.

### Persistência e acesso ao sistema

`EmployeeForm.tsx:89–219`:
1. Exige `currentCompanyId` não vazio, inclusive na edição.
2. **Edição:** exige ID; atualiza `name,cpf,phone,birth_date,address,position,department,salary,hire_date,role`; inclui `email` somente se recebido com valor; filtro apenas `id`.
3. **Criação:** prepara `name,hub_company_id,role`; adiciona opcionais somente quando truthy.
4. Com e-mail, exige senha de oito caracteres e chama `user-management`:
   - `action: create_user`;
   - `userData: email,password,name,company_id,role,status:'approved'`.
5. Aceita ID como `user_id` ou `userId`; exige `success`; associa `employeeData.user_id`.
6. Sem e-mail, não cria usuário Auth.
7. Insere em `vw_mod_rh_funcionarios`, acrescentando `is_archived:false`.
8. Invalida `['mod_rh_funcionarios', currentCompanyId]`; chama callback de sucesso.

**Não há transação/rollback entre Auth, perfil, vínculo empresarial e funcionário.** A edição da função do funcionário não atualiza perfil de acesso.

### Textos e mensagens

- E-mail novo: “Opcional. Forneça apenas se o funcionário precisar de acesso ao sistema.”
- Edição: “E-mail não pode ser alterado”.
- Senha: “Obrigatória somente quando houver e-mail e acesso ao sistema.”
- Botões: “Cadastrar”/“Atualizar”, “Salvando...”, “Cancelar”.
- Sucesso: “Funcionário cadastrado”/“Funcionário atualizado” + “As informações foram salvas com sucesso.”.
- Erro: “Erro ao salvar funcionário” + mensagem.
- Validações técnicas: “Empresa não identificada. Por favor, recarregue a página e tente novamente.”; “Funcionário inválido para atualização.”; “Informe uma senha temporária com pelo menos 8 caracteres para liberar acesso ao sistema.”; “Erro ao criar usuário: …”; “Falha ao criar usuário”.
- Sem verificação própria de perfil/permissão no componente.

## 6. Detalhes — `components/EmployeeDetails.tsx`

Objetivo: apresentar o objeto selecionado; **não relê o funcionário no banco**.

- Ações: “Voltar”, “Editar”, “Arquivar”/“Desarquivar”, “Excluir”; delegadas ao pai, sem controles próprios de permissão.
- Cabeçalho: nome, cargo ou “Cargo não definido”; situação “Ativo”/“Arquivado”.
- Aba `dados`→“Dados do Funcionário” — padrão.
- **Informações de Contato:** “E-mail”, “Telefone”.
- **Informações Pessoais:** “CPF”, “Data de Nascimento”, “Endereço” — endereço só aparece se preenchido.
- **Informações Profissionais:** “Cargo”, “Departamento”, “Data de Admissão”, “Salário”.
- Campos somente leitura, sem obrigatoriedade ou edição.
- Datas: `dd de MMMM de yyyy`, pt-BR; data sem hora é interpretada localmente; ausente/inválida vira `-`.
- Salário: BRL/pt-BR; valor zero também aparece como `-`.
- Referências: `EmployeeDetails.tsx:40–63,65–207`.

O histórico de funcionários existe no sistema original, mas ficou fora deste documento a pedido do dono; a tela de detalhes do funcionário o exibe na aba “Histórico” (`components/EmployeeDetails.tsx:104–107,202–207`).

## 8. Credenciais — `components/CredentialsMonitorPanel.tsx`

### Objetivo, dados e estatísticas

Referências: linhas `27–145,147–267`.

- Lê `employee_credential_emails`, `*`, filtro `hub_company_id`, ordem `sent_at DESC`.
- Chave `['credential-emails', companyId]`; consulta habilitada com empresa.
- Campos usados: `id,employee_id,employee_email,employee_name,sent_at,status,resend_count,error_message`; `last_resent_at` é tipado, mas não exibido.
- Agrupa por funcionário e mantém somente envio mais recente.
- Cards “Total de Envios”, “Enviados”, “Entregues”, “Falharam”.
- **Total de Envios conta funcionários agrupados, não envios**; falhas somam `bounced` e `failed`.
- Status: `sent`→Enviado; `delivered`→Entregue; `bounced`→Devolvido; `failed`→Falhou; desconhecido→Enviado.
- Lista “Histórico de Envios de Credenciais”; descrição “Acompanhe o status dos emails enviados aos funcionários”.
- Mostra nome/e-mail, tempo relativo pt-BR, “Reenviado Nx” e “Erro: …”.
- Estados: “Carregando histórico...” / “Nenhum email de credenciais foi enviado ainda”.
- Não há formulário editável, filtro de status, polling ou assinatura realtime.

### Reenvio e teste

- “Reenviar”: chama `resend-employee-credentials` com `employeeId,email,companyId`.
- Sucesso: “Credenciais reenviadas” / “Um novo email com as credenciais foi enviado ao funcionário.”; invalida a chave do monitor.
- Erro: “Erro ao reenviar credenciais” + erro; fallback “Falha ao reenviar credenciais”.
- “Testar envio p/ mim” / “Enviando...”: obtém e-mail do usuário autenticado e chama a **mesma função de recuperação**, apenas com `{email}`.
- Não é envio de template neutro de teste; é pedido real de recuperação.
- Sucesso: “E-mail de teste enviado”; descrição inclui destino, ação, duração e orientação para verificar entrada/spam.
- Erros: “Não foi possível obter o e-mail do usuário logado.”, “Falha no envio de teste”, toast “Falha no teste de envio”.
- Nenhuma autorização administrativa própria; botões acessíveis aos perfis admitidos na página.

## 9. Edge Functions

### 9.1 Segurança e variáveis de ambiente

| Função | Validação de quem chama | Variáveis usadas |
|---|---|---|
| `create-employee-user` | `verify_jwt=true`; **handler não verifica usuário, perfil, aprovação ou empresa do chamador**. | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SITE_URL`. |
| `resend-employee-credentials` | `verify_jwt=true`; **sem autorização adicional no handler**. | Mesmas três. |
| `reset-password-temp` | Pública, `verify_jwt=false`; sem validação do chamador. | Mesmas três + `RESEND_API_KEY`, via helper. |
| `user-management` | Bearer validado com `auth.getUser(token)`, perfil e vínculos empresariais. | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`. |

Configuração JWT: `supabase/config.toml:58–68`. As funções usam cliente service role, portanto o filtro fornecido no corpo não substitui autorização do chamador.

### 9.2 `create-employee-user/index.ts` — convite, não senha provisória

**Não é chamada pelo cadastro ativo do RH.** Corpo `{email,name,companyId,role?}` (`:75–94`):
1. OPTIONS responde CORS; aceita somente POST, senão 405 “Method not allowed”.
2. JSON inválido: 400 “Body JSON inválido”.
3. Normaliza e-mail para minúsculas e trim; nome/empresa com trim; exige três campos.
4. Mapeia role: superadmin/aliases→`superadmin`; administradores/diretorias→`admin`; gerentes/supervisor/coordenador/líder→`manager`; demais→`user`.
5. Chama `auth.admin.inviteUserByEmail`, metadado `name`; destino `${SITE_URL ou domínio padrão}/reset-password`.
6. Se já existente — inclusive erro 422 — busca `vw_core_profiles(user_id,hub_company_id)` por e-mail.
7. Perfil ausente: 409 “E-mail já registrado em auth, mas sem perfil em core.profiles. Contate o suporte.”.
8. Existente: envia `resetPasswordForEmail`; **falha desse envio é apenas logada**; continua como `recovered`.
9. Atualiza perfil por `user_id`: `first_name,last_name,email,hub_company_id,role,status:'approved',is_active:true`.
10. Upsert `vw_core_user_companies`: `user_id,company_id,is_default:true`, conflito `user_id,company_id`.
11. Responde 200 `{success:true,user_id,action:'invited'|'recovered'}`.

Erros: campos obrigatórios 400; convite não classificado como existente 400; lookup/perfil/vínculo/ID ausente/exceção 500, com mensagens explicativas (`:89–94,123–163,191–241,255–263`).

**E-mail:** Auth do Supabase, template de convite ou recuperação. Assunto, HTML e remetente **não são definidos nesse arquivo**. Não gera senha, não grava `must_change_password`, não insere funcionário nem log no monitor; não usa RPC.

### 9.3 `resend-employee-credentials/index.ts`

Corpo `{userId?,email?,employeeId?,companyId?}`:
1. OPTIONS/CORS; não-POST→405 “Método não permitido”.
2. JSON inválido vira objeto vazio; trim dos valores.
3. Sem e-mail e com usuário: consulta `vw_core_profiles(email)` por `user_id`.
4. Se faltar e-mail ou usuário e houver funcionário: consulta `vw_mod_rh_funcionarios(email,user_id)` por ID; acrescenta empresa **somente se informada**.
5. Valores fornecidos prevalecem sobre os encontrados; não compara e-mail informado com cadastro.
6. Sem e-mail resolvido→400 “Não foi possível identificar um e-mail válido para este funcionário”.
7. `auth.resetPasswordForEmail(targetEmail)`, destino base sem barra final + `/reset-password`.
8. 200 `{success:true,email,user_id,action:'recovered'}`.

Erros: lookup funcionário→500 “Falha ao localizar o cadastro do funcionário para reenviar credenciais”; envio→500 com mensagem e `details.status/code`; exceção→500 (`:62–151`).

**Não gera/reenvia senha**, não altera flag, não valida aprovação nem vínculo do chamador, não escreve logs/contador do monitor e não usa RPC. Assunto/conteúdo/remetente são delegados ao Auth, não especificados aqui.

### 9.4 `reset-password-temp/index.ts`

Corpo `{email}`; sem restrição explícita de método além de tratar OPTIONS:
1. Normaliza e valida e-mail por regex; inválido→400 “Email inválido”.
2. Procura Auth por `admin.listUsers`, até dez páginas de 200 usuários.
3. Não encontrado→200 `{success:true}`.
4. Consulta `vw_core_profiles(status,first_name,last_name)` por usuário.
5. Se houver status não aprovado→200 genérico; **perfil ausente/status nulo não impede continuação**.
6. Usa senha provisória **fixa embutida no código**, não aleatória; valor omitido por segurança.
7. Atualiza senha por `auth.admin.updateUserById`.
8. Tenta `core.profiles.must_change_password=true`; falha apenas registrada, sem abortar.
9. Renderiza `renderPasswordTemp`, envia via `sendEmail`, template `password-temp`, metadado `user_id`.
10. Sucesso→200 `{success:true}`.

Erros: senha→500 “Falha ao gerar senha temporária”; envio→500 “Falha ao enviar email”; exceção→500 “Erro interno”.

Referências: `:23–25,44–105,107–128`. Não chama RPC. Comentário inicial promete aleatoriedade e resposta sempre 200, **divergindo da implementação**.

### 9.5 `_shared/emailSender.ts`

Helper, não endpoint:
- Remetente padrão **Grupo Barão <rh@grupoobarao.com.br>**, substituível por `input.from`.
- Antes do envio insere `email_send_log`: `recipient_email,template_name,subject,status:'pending',provider:'resend',metadata`; captura `id`.
- POST à API Resend com `from,to:[destinatario],subject,html`.
- Sucesso: log `status:'sent',provider_message_id`; retorno `{success:true,messageId}`.
- Chave ausente, HTTP não OK ou exceção: tenta logar `status:'failed',error_message`; retorna `{success:false,error}`.
- Erros das escritas de log não são conferidos (`:32–109`).

Templates (`:158–222`):
| Template | Assunto | Conteúdo e destino |
|---|---|---|
| Senha temporária | “Sua nova senha temporária — Grupo Barão” | Saudação, senha em texto no HTML, obrigação de trocar no primeiro login; `${APP_URL}/auth`. |
| Solicitação ao administrador | “Novo pedido de acesso — {email}” | Nome/e-mail/empresa; `${APP_URL}/gestao/usuarios`. |
| Acesso aprovado | “Seu acesso ao Grupo Barão foi aprovado” | Saudação, perfil atribuído; `${APP_URL}/auth`. |

`APP_URL` usa `SITE_URL` ou `https://app.grupoobarao.com.br`. Os dois últimos templates não são chamados pelo cadastro ativo documentado.

### 9.6 `user-management/index.ts` — ações usadas pelo RH

**Autorização comum** (`:147–257`):
- Token ausente/inválido→401 “Unauthorized”.
- Carrega `vw_core_profiles(user_id,role,status,hub_company_id)`.
- Somente `superadmin`, `admin`, `admin_grupo`; exige `approved`, exceto superadmin.
- Demais→403 “Forbidden”.
- Escopo vem de `vw_core_user_companies(company_id)`, por usuário; não usa `hub_company_id` do perfil como substituto.
- Superadmin passa qualquer empresa; demais precisam ter **todos** os vínculos empresariais do alvo quando essa verificação é aplicada.

**`create` / `create_user`** (`:445–595`):
1. Corpo `{action,userData? ou profileData?}`; payload `email,password,name,company_id,role,allow_existing?`.
2. Exige e-mail/empresa; senha string com pelo menos oito caracteres; empresa acessível.
3. Normaliza e-mail; mapeia cargo para core role; separa nome.
4. `auth.admin.createUser`, e-mail confirmado; metadados `name,requested_role,must_change_password:true`.
5. Se já existe: sem `allow_existing:true`→409 “Este identificador já está em uso. Abra o usuário existente para redefinir a senha.”.
6. Com autorização de reaproveitamento: localiza perfil, confere hierarquia e todas as empresas; redefine senha/metadados.
7. Atualiza `vw_core_profiles`: nomes,e-mail,empresa,core role,`profile_type`, **`status:'pending'`**, `is_active:true,must_change_password:true`.
8. Upsert vínculo empresarial padrão; 200 `{success:true,userId}`.
9. Não envia e-mail, não chama RPC, não grava funcionário; **ignora `status:'approved'` enviado pelo RH**.

Mapeamento: colaborador/vendedor→`user`; gerentes→`manager`; administradores→`admin`; aliases superadmin→`superadmin`. `profile_type` preserva o perfil de negócio mapeado.

**`delete_user`** (`:714–764`):
1. Corpo `{action:'delete_user',userId}`; ID ausente→400.
2. Impede autoexclusão: “Não é possível deletar seu próprio usuário”.
3. Verifica todas as empresas do alvo.
4. RPC `delete_user_full({p_user_id})`; erro→500; retorno `success:false`→400.
5. Depois `auth.admin.deleteUser`; falha→500 “Falha ao remover usuário do auth: …”.
6. Sucesso→200 `{success:true}`; sem e-mail.

RPC versionada em `20260502172602_02c1feec-f582-4b85-87d5-c7592b24abab.sql:2–49`: limpa `approved_by`, `core.core_user_companies`, roles legadas se existirem, **todos os `mod_rh.employees` desse usuário** e `core.profiles`; protege superadmin identificado por e-mail fixo; execução reservada a service role.

Ações auxiliares de liberação existentes:
- `approve_user`: emite senha provisória padrão, aprova/ativa perfil, marca troca, grava `core.audit_logs`, retorna senha ao chamador; não envia e-mail (`:281–318`).
- `release_access`: define perfil/empresas/permissões, senha e flag, substitui vínculos e audita; não é chamada pelo formulário RH (`:345–443`).
- `set_temporary_password`: valida oito caracteres, escopo/hierarquia; marca flag **nos metadados Auth**, aprova/ativa perfil, mas não marca a coluna correspondente no update (`:598–658`).

## 10. Primeiro acesso e fluxo ponta a ponta real

### Troca obrigatória

`src/core/systems/auth/context/AuthContext.tsx:88–163`:
1. RPC `get_my_profile_status`; autorização por `superadmin` ou `status:'approved'`.
2. Estado `mustChangePassword` recebe a flag retornada nesse perfil.
3. Usuário não aprovado é barrado **antes** do fluxo de troca.
4. Para aprovado, combina metadado Auth e RPC `get_my_must_change_password`; erro usa fallback de metadados.
5. Se necessário, `window.location.replace('/reset-password?forced=1')`.
6. `ProtectedRoute` também redireciona, após aguardar empresa.

`src/core/pages/ResetPassword.tsx`:
- Acesso por sessão com flag ou tokens no fragmento `access_token,refresh_token,type=recovery`; demais→“Link inválido” e `/auth`.
- Campos “Nova senha” e “Confirmar nova senha”: senha/texto alternável, vazios, obrigatórios, mínimo **seis** caracteres, igualdade; sem exigência de diferença da anterior.
- Mensagens: “Senhas não coincidem” / “As senhas digitadas não são iguais.”; “Senha muito curta” / “A senha deve ter pelo menos 6 caracteres.”.
- Atualiza Auth com senha e metadado `must_change_password:false`.
- Se estado indicar troca obrigatória, chama `complete_my_password_change`; exige retorno `true`.
- RPC limpa flag em `core.profiles` somente para o próprio usuário aprovado e ativo (`20260728183833_centralize_settings_access_and_first_password_v2.sql:56–79`).
- Sucesso: “Senha redefinida com sucesso!” / “Sua senha foi alterada. Faça login com a nova senha.”; encerra sessão e volta ao login.
- Falha: “Erro ao redefinir senha”; botão “Redefinir Senha” / “Redefinindo...”.

### Sequência observável, com interrupções

1. Gestor preenche funcionário, e-mail, senha e perfil.
2. `EmployeeForm` chama `user-management`; somente administrador autorizado consegue concluir essa parte.
3. Usuário Auth é criado, perfil fica **pendente**, flag obrigatória verdadeira; funcionário é inserido vinculado.
4. **Nenhum e-mail de credenciais é enviado nessa sequência.**
5. É necessária liberação administrativa adicional; pendente não chega ao fluxo normal de troca.
6. Após aprovado e de posse da senha, primeiro login tenta obrigar redefinição; após sucesso, exige novo login.
7. No monitor, “Reenviar” só existe para funcionários com registro em `employee_credential_emails`.
8. O reenvio atual manda link de recuperação a `/reset-password`; não recupera a senha anterior nem atualiza o monitor.
9. A função alternativa `create-employee-user` envia convite/recuperação e aprova perfil, mas **não participa do cadastro ativo**.

## 11. Defeitos, código morto e inconsistências

| Achado | Evidência e impacto |
|---|---|
| Cadastro solicita aprovado, servidor grava pendente | `EmployeeForm.tsx:167` × `EF/user-management/index.ts:571`; funcionário cadastrado não ganha acesso imediato. |
| Cadastro não envia credenciais | `EmployeeForm.tsx:158–200`; `user-management:445–595`; fluxo de e-mail ausente. |
| Monitor desconectado dos envios atuais | `CredentialsMonitorPanel.tsx:35–39`; funções de criação/reenvio não escrevem `employee_credential_emails`; helper escreve `email_send_log`. |
| Reenvio sem autorização empresarial no handler | `resend-employee-credentials:35–110`; aceita e-mail arbitrário e empresa opcional, usando service role. |
| Convite sem autorização administrativa no handler | `create-employee-user:75–231`; pode aprovar perfil, alterar empresa e role sem validar perfil do chamador. |
| Senha provisória fixa em recuperação pública | `reset-password-temp:23–25,87–105`; sem aleatoriedade nem limitação de requisições implementada no handler. |
| Comentários enganosos/assinatura inconsistente | `reset-password-temp:2–5,23,87`: diz aleatória/sempre 200; função sem parâmetros chamada com argumento. |
| Flag pode não ser persistida após redefinição pública | `reset-password-temp:97–105`; falha em `core.profiles` ignorada e metadado Auth não marcado nessa ação. |
| Mudança de empresa não limpa seleção | `RH.tsx:68–70,427–429,828–855`; objeto anterior pode permanecer em detalhes/edição sob novo escopo. |
| DML de funcionário sem filtro explícito de empresa | `RH.tsx:165,192,212`; `EmployeeForm.tsx:127`; dependência das políticas do banco. |
| Arquivar não bloqueia login | `RH.tsx:162–165`; altera somente cadastro RH, não Auth/perfil. |
| “Acesso ao Sistema” não considera `is_active` | `RH.tsx:115,720–723`; coluna é carregada, mas badge usa só aprovação. |
| E-mail não pode ser acrescentado na edição | `EmployeeForm.tsx:253`; contradiz orientação do cartão em `RH.tsx:792`. |
| Edição de função não muda acesso | `EmployeeForm.tsx:105–127`; atualiza empregado, não perfil/Auth. |
| Sem rollback entre etapas | `EmployeeForm.tsx:158–202`; usuário/perfil podem existir sem funcionário após falha do insert. |
| Exclusão de detalhes sai mesmo ao cancelar | `RH.tsx:847–850`; limpa seleção após chamar confirmação, independentemente da resposta. |
| Exclusão pode atingir vínculos de outras empresas | RPC `delete_user_full:25–40`; remove todos os empregados do usuário; Auth é apagado depois, fora dessa transação. |
| Criação não aplica `canAssignCoreRole` | `user-management:473–575`; função importada existe, mas não é usada nesse ramo para restringir role nova. |
| Realtime aponta para view | `RH.tsx:141–145`; não há configuração de transmissão da tabela física nesse trecho; atualização automática não está demonstrada. |
| Selects de ponto mal integrados ao formulário | `RH.tsx:581,606`; espalham `register` no Select sem `Controller`/`onValueChange` conectado; coleta de valor não está corretamente implementada. |
| “Corrigir ponto” não está implementado nessa tela | `RH.tsx:573` promete correção; submit só cria; `_updateTimeTrackingMutation` em `:345–361` nunca é chamada. |
| Consulta legada também roda para Madeiras | `RH.tsx:245–285`; não é desabilitada quando `TimeTrackingManager` substitui a UI. |
| Defaults/formatos inconsistentes | `EmployeeForm.tsx:147,338`; zero omitido no insert e número sem conversão explícita; `EmployeeDetails.tsx:58` mostra zero como `-`. |
| Simulação de usuário incompleta | `useCompanyScope.ts:55–57`; ID simulado não é passado ao hook que carregaria o alvo. |
| Override inválido pode sobreviver | `useCompanyScope.ts:125,164`; ID inválido combinado a código padrão pode produzir escopo/tema divergentes. |
| Estado da flag e decisão local podem divergir | `AuthContext.tsx:118,133–163`; resultado combinado provoca redirect, mas nesse trecho não atualiza `setMustChangePassword`. |
| Proteção pode aguardar empresa antes da troca | `ProtectedRoute.tsx:31,55`; contexto interrompe fluxo de empresas ao exigir senha (`AuthContext.tsx:155–163`); há ordem de verificação inconsistente. |
| Política de senha desigual | Cadastro/EF: oito; `ResetPassword.tsx:63,157,186`: seis; não há proibição de repetir senha provisória. |
| Convite e redefinição não concordam no tipo do link | `create-employee-user:109` envia convite; `ResetPassword.tsx:32` aceita explicitamente `type=recovery`, salvo sessão já marcada. |
| `RHAlt` é código morto e tem imports quebrados | `RHAlt.tsx:18–25` aponta para subdiretório inexistente `madereira/rh/components`; nenhuma rota/importação encontrada. |
| Alternativa tem comportamento antigo diferente | `RHAlt.tsx:668–671,730–776`: badge por simples vínculo e botão direto de reenvio; sem tema/holerites/ponto novo. Não representa a tela ativa. |
| Placeholder ainda configurado para `/rh` | `config/module.config.ts:24–30`; `RHPage.tsx:14–40`; rota duplicada e com proteção diferente. |
| Estrutura incompleta de módulo | `RHModule.tsx:3–9` placeholder; `types/index.ts` e `config/index.ts` vazios; settings vazias. |

**Limite de comprovação:** configurações de templates do Supabase Auth, estado implantado das migrações e políticas efetivas do banco remoto não foram inferidos. Onde o código delega esses comportamentos à infraestrutura, isso foi indicado explicitamente.
