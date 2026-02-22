# ROADMAP DE EPICS DE REMEDIAÇÃO - BARÃO HUB

**Documento**: Épicas de correção e stories para resolver lista de erros identificados
**Data**: 22 Fevereiro 2026
**Status**: PRONTO PARA IMPLEMENTAÇÃO
**Total de Épicas**: 16
**Total de Stories**: 48+

---

## 📋 ÍNDICE DE EPICS

### Fase 1: Bloqueadores Críticos (Semana 1)
1. [SALES-MIGRATION-001](#sales-migration-001) - Migração company_id → hub_company_id
2. [FINANCE-VIEW-FIX-001](#finance-view-fix-001) - Criar view de transações financeiras
3. [MARKETING-EDGE-FUNCTIONS-001](#marketing-edge-functions-001) - Implementar funções Edge
4. [PRODUCT-SCHEMA-FIX-001](#product-schema-fix-001) - Corrigir schema de produto

### Fase 2: Bloqueadores Altos (Semana 2-3)
5. [RH-USER-CREATION-FIX-001](#rh-user-creation-fix-001) - Corrigir criação de usuário
6. [RH-USER-PROFILES-FIX-001](#rh-user-profiles-fix-001) - Implementar perfis de usuário
7. [INTERNAL-MEETINGS-FIX-001](#internal-meetings-fix-001) - Corrigir criação de atas
8. [PRODUCT-DIMENSIONS-FIX-001](#product-dimensions-fix-001) - Corrigir dimensões

### Fase 3: Funcionalidades Secundárias (Semana 3-4)
9. [PRODUCT-LISTING-FIX-001](#product-listing-fix-001) - Produtos em orçamentos
10. [PRODUCT-MATERIALS-FIX-001](#product-materials-fix-001) - Tipos de material
11. [RH-MEETINGS-FIX-001](#rh-meetings-fix-001) - Participantes em reuniões
12. [SALES-DELETE-FIX-001](#sales-delete-fix-001) - Hard delete de orçamentos

### Fase 4: Melhorias e Features (Semana 4+)
13. [PRODUCT-IMAGES-FIX-001](#product-images-fix-001) - Sistema de imagens
14. [PRODUCT-INVENTORY-VIEWS-001](#product-inventory-views-001) - Visões de estoque
15. [PRODUCT-UNITS-CONFIG-001](#product-units-config-001) - Configuração de unidades
16. [SUPPLIERS-INTEGRATION-001](#suppliers-integration-001) - Integração fornecedores

---

# FASE 1: BLOQUEADORES CRÍTICOS

## SALES-MIGRATION-001
**Título**: Migração company_id → hub_company_id no Módulo Comercial
**Prioridade**: 🔴 P0 - CRÍTICA
**Estimativa**: 1-2 dias
**Status**: PRONTO PARA IMPLEMENTAR
**Responsável**: @dev

### Contexto
Stories 7.2-7.4 corrigiram DTOs e schema. Agora precisa validar se o módulo comercial está usando hub_company_id em todas as queries.

### Stories

### SALES-MIGRATION-001.1
**Título**: Verificar e corrigir queries de orçamento usando company_id

```yaml
ID: SALES-MIGRATION-001-1
Épica: SALES-MIGRATION-001
Status: Draft
Responsável: @dev
Estimativa: 4 horas

Descrição: |
  Auditoria de todas as queries que fazem SELECT/UPDATE/DELETE em tabelas de orçamento
  para garantir que estão usando hub_company_id ao invés de company_id.

Acceptance Criteria:
  - [ ] Grep por "company_id" em sales/**/*.ts retorna 0 resultados
  - [ ] Todas as queries usam hub_company_id ao filtrar
  - [ ] Testes passam para GET /api/sales/proposals
  - [ ] Testes passam para POST /api/sales/proposals
  - [ ] Testes passam para PATCH /api/sales/proposals/{id}

Files:
  - backend/src/sales/sales.service.ts (auditoria e fix)
  - backend/src/sales/sales.controller.ts (verificação)
  - backend/src/sales/dto/create-proposal.dto.ts (já corrigido em 7.4)

Dev Notes: |
  1. Procurar por "company_id" em todo arquivo sales.service.ts
  2. Substituir por "user.company_id" → "user.user_metadata.company_id" (do JWT)
  3. Ou usar useCompanyScope() hook se for frontend
  4. Rodar npm run build
  5. Testar POST /api/sales/proposals com dados válidos
```

---

### SALES-MIGRATION-001.2
**Título**: Corrigir views de orçamentos para usar hub_company_id

```yaml
ID: SALES-MIGRATION-001-2
Épica: SALES-MIGRATION-001
Status: Draft
Responsável: @data-engineer
Estimativa: 4 horas

Descrição: |
  Verificar e atualizar views SQL que suportam o módulo de vendas
  para usar hub_company_id ao invés de company_id.

Acceptance Criteria:
  - [ ] View vw_mod_sales_quotes (se existir) usa hub_company_id
  - [ ] Qualquer view de propostas atualizada
  - [ ] Migrations criadas e aplicadas
  - [ ] SELECT * FROM vw_mod_sales_quotes WHERE hub_company_id = ? retorna resultados

Files:
  - supabase/migrations/*.sql (criar nova se necessário)
  - backend/prisma/schema.prisma (referência)
```

---

### SALES-MIGRATION-001.3
**Título**: Testar integração end-to-end de orçamento

```yaml
ID: SALES-MIGRATION-001-3
Épica: SALES-MIGRATION-001
Status: Draft
Responsável: @qa
Estimativa: 4 horas

Descrição: |
  Testar fluxo completo de criação, atualização e exclusão de orçamentos
  para validar que company_id foi completamente migrado.

Acceptance Criteria:
  - [ ] POST /api/sales/proposals com dados válidos → sucesso
  - [ ] GET /api/sales/proposals retorna apenas propostas da empresa do usuário
  - [ ] PATCH /api/sales/proposals/{id} atualiza status → sucesso
  - [ ] DELETE /api/sales/proposals/{id} funciona (se implementado)
  - [ ] Não consegue acessar proposta de outra empresa (RLS test)

Test Cases: |
  1. Criar orçamento com customer válido
  2. Atualizar status de DRAFT para SENT
  3. Adicionar itens ao orçamento
  4. Tentar acessar com usuário de outra empresa (deve falhar)
```

---

## FINANCE-VIEW-FIX-001
**Título**: Criar View de Transações Financeiras no Banco de Dados
**Prioridade**: 🔴 P0 - CRÍTICA
**Estimativa**: 1 dia
**Status**: PRONTO PARA IMPLEMENTAR
**Responsável**: @data-engineer

### Contexto
View `mod_finance.vw_mod_finance_transactions` não existe no banco. Isso bloqueia toda operação financeira.

### Stories

### FINANCE-VIEW-FIX-001.1
**Título**: Criar migration para view de transações financeiras

```yaml
ID: FINANCE-VIEW-FIX-001-1
Épica: FINANCE-VIEW-FIX-001
Status: Draft
Responsável: @data-engineer
Estimativa: 4 horas

Descrição: |
  Criar migration SQL que cria view vw_mod_finance_transactions
  com todas as colunas necessárias para o módulo financeiro.

Acceptance Criteria:
  - [ ] Migration criada: supabase/migrations/20260224_create_finance_transactions_view.sql
  - [ ] View retorna todas as transações com status ≠ deleted
  - [ ] View aplica RLS (filtra por hub_company_id)
  - [ ] SELECT * FROM mod_finance.vw_mod_finance_transactions retorna dados
  - [ ] Prisma schema atualizado com View type

Migration SQL: |
  CREATE VIEW mod_finance.vw_mod_finance_transactions AS
  SELECT
    id,
    hub_company_id,
    type,
    amount,
    description,
    status,
    created_at,
    updated_at
  FROM mod_finance.transactions
  WHERE status != 'deleted'
  WITH (security_invoker);

  ALTER VIEW mod_finance.vw_mod_finance_transactions ENABLE ROW LEVEL SECURITY;
```

---

### FINANCE-VIEW-FIX-001.2
**Título**: Atualizar Prisma schema com view financeira

```yaml
ID: FINANCE-VIEW-FIX-001-2
Épica: FINANCE-VIEW-FIX-001
Status: Draft
Responsável: @dev
Estimativa: 2 horas

Descrição: |
  Atualizar schema.prisma para incluir view vw_mod_finance_transactions
  e regenerar Prisma client.

Acceptance Criteria:
  - [ ] prisma/schema.prisma atualizado com model vw_mod_finance_transactions
  - [ ] npx prisma generate executa sem erros
  - [ ] Types gerados corretamente em node_modules/.prisma/client

Files:
  - backend/prisma/schema.prisma
  - backend/src/finance/finance.service.ts (update queries if needed)
```

---

### FINANCE-VIEW-FIX-001.3
**Título**: Testar operações financeiras (zerar, listar, filtrar)

```yaml
ID: FINANCE-VIEW-FIX-001-3
Épica: FINANCE-VIEW-FIX-001
Status: Draft
Responsável: @qa
Estimativa: 2 horas

Descrição: |
  Validar que operações financeiras agora funcionam corretamente.

Acceptance Criteria:
  - [ ] GET /api/finance/transactions retorna lista de transações
  - [ ] POST /api/finance/transactions/zero executa com sucesso
  - [ ] Filtros por data funcionam
  - [ ] Filtros por tipo funcionam
  - [ ] RLS válida: usuário só vê transações de sua empresa

Test Cases: |
  1. Listar transações
  2. Zerar saldo de transações
  3. Filtrar por período
  4. Tentar acessar transação de outra empresa (deve falhar)
```

---

## MARKETING-EDGE-FUNCTIONS-001
**Título**: Implementar e Corrigir Edge Functions de Marketing
**Prioridade**: 🔴 P0 - CRÍTICA
**Estimativa**: 2-3 dias
**Status**: PRONTO PARA IMPLEMENTAR
**Responsável**: @dev

### Contexto
Edge Function para geração de estratégia de marketing está retornando erro non-2xx. Provavelmente não implementada ou com credenciais faltando.

### Stories

### MARKETING-EDGE-FUNCTIONS-001.1
**Título**: Diagnosticar e debugar Edge Function de estratégia

```yaml
ID: MARKETING-EDGE-FUNCTIONS-001-1
Épica: MARKETING-EDGE-FUNCTIONS-001
Status: Draft
Responsável: @dev
Estimativa: 4 horas

Descrição: |
  Debugar Edge Function em Supabase para entender por que está retornando non-2xx.

Acceptance Criteria:
  - [ ] Verificados logs da função em Supabase Console
  - [ ] Identificada causa raiz do erro
  - [ ] Credenciais (API keys) estão configuradas
  - [ ] Função retorna 200 com resposta válida
  - [ ] Timeout aumentado se necessário

Debug Steps: |
  1. Acessar Supabase Dashboard
  2. Ir em Edge Functions
  3. Procurar função "marketing-strategy"
  4. Verificar Recent Invocations
  5. Checar os logs
  6. Validar credenciais em Environment Variables
  7. Testar com curl manual

Commands: |
  curl -X POST https://{project-id}.supabase.co/functions/v1/marketing-strategy \
    -H "Authorization: Bearer {anon-key}" \
    -H "Content-Type: application/json" \
    -d '{
      "company_id": "...",
      "product_type": "furniture",
      "market_segment": "luxury"
    }'
```

---

### MARKETING-EDGE-FUNCTIONS-001.2
**Título**: Implementar função Edge de geração de estratégia de marketing

```yaml
ID: MARKETING-EDGE-FUNCTIONS-001-2
Épica: MARKETING-EDGE-FUNCTIONS-001
Status: Draft
Responsável: @dev
Estimativa: 8 horas

Descrição: |
  Implementar Edge Function que gera estratégia de marketing usando IA.
  Integração com Claude API ou outro LLM.

Acceptance Criteria:
  - [ ] Função criada em supabase/functions/marketing-strategy/index.ts
  - [ ] Integração com Claude API funciona
  - [ ] API Key configurada em Supabase Secrets
  - [ ] Função retorna 200 com JSON válido
  - [ ] Timeout configurado (60+ segundos)
  - [ ] Error handling implementado

Implementation: |
  // supabase/functions/marketing-strategy/index.ts
  import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
  import { Anthropic } from "https://esm.sh/@anthropic-ai/sdk"

  const client = new Anthropic({
    apiKey: Deno.env.get("ANTHROPIC_API_KEY"),
  })

  serve(async (req) => {
    const { company_id, product_type, market_segment } = await req.json()

    try {
      const message = await client.messages.create({
        model: "claude-3-5-sonnet-20241022",
        max_tokens: 2000,
        messages: [
          {
            role: "user",
            content: `Generate marketing strategy for ${product_type} targeting ${market_segment}`
          }
        ]
      })

      return new Response(JSON.stringify({
        status: "success",
        strategy: message.content[0].text
      }), {
        headers: { "Content-Type": "application/json" },
        status: 200
      })
    } catch (error) {
      return new Response(JSON.stringify({
        status: "error",
        message: error.message
      }), {
        headers: { "Content-Type": "application/json" },
        status: 500
      })
    }
  })
```

---

### MARKETING-EDGE-FUNCTIONS-001.3
**Título**: Criar função Edge para análise de campanha

```yaml
ID: MARKETING-EDGE-FUNCTIONS-001-3
Épica: MARKETING-EDGE-FUNCTIONS-001
Status: Draft
Responsável: @dev
Estimativa: 4 horas

Descrição: |
  Implementar segunda Edge Function para análise de campanhas de marketing existentes.

Acceptance Criteria:
  - [ ] Função criada: supabase/functions/analyze-campaign/index.ts
  - [ ] Retorna análise estruturada com métricas
  - [ ] Integrada com IA para insights
  - [ ] Retorna JSON com: summary, metrics, recommendations

Files:
  - supabase/functions/analyze-campaign/index.ts (novo)
  - backend/.env.example (adicionar ANTHROPIC_API_KEY)
```

---

### MARKETING-EDGE-FUNCTIONS-001.4
**Título**: Testar Edge Functions e integração com backend

```yaml
ID: MARKETING-EDGE-FUNCTIONS-001-4
Épica: MARKETING-EDGE-FUNCTIONS-001
Status: Draft
Responsável: @qa
Estimativa: 4 horas

Descrição: |
  Testar ambas as funções Edge e validar integração com módulo de marketing no backend.

Acceptance Criteria:
  - [ ] POST /api/marketing/generate-strategy retorna estratégia válida
  - [ ] POST /api/marketing/analyze-campaign retorna análise válida
  - [ ] Timeout não excede 30 segundos
  - [ ] Erros retornam mensagens úteis
  - [ ] Funciona para Barão Móveis e Barão Madeiras

Test Cases: |
  1. Gerar estratégia para móveis luxo
  2. Gerar estratégia para madeira industrial
  3. Analisar campanha existente
  4. Testar timeout com request longo
  5. Testar erro com credenciais inválidas
```

---

## PRODUCT-SCHEMA-FIX-001
**Título**: Corrigir Schema Mismatch em Cadastro de Produtos
**Prioridade**: 🔴 P0 - CRÍTICA
**Estimativa**: 1-2 dias
**Status**: PRONTO PARA IMPLEMENTAR
**Responsável**: @dev

### Contexto
Erro ao salvar produto: propriedades como furniture_type, finish, dimensions não devem existir mas aparecem no request. Story 7.3 tentou corrigir, precisa validar.

### Stories

### PRODUCT-SCHEMA-FIX-001.1
**Título**: Auditar CreateCatalogItemDto e corrigir propriedades

```yaml
ID: PRODUCT-SCHEMA-FIX-001-1
Épica: PRODUCT-SCHEMA-FIX-001
Status: Draft
Responsável: @dev
Estimativa: 4 horas

Descrição: |
  Revisar CreateCatalogItemDto (Story 7.3) e validar que:
  1. Nenhuma propriedade inválida é aceita
  2. Propriedades frontend (camelCase) são mapeadas corretamente
  3. Validação rejeita propriedades extras

Acceptance Criteria:
  - [ ] CreateCatalogItemDto não tem: furniture_type, finish, dimensions
  - [ ] CreateCatalogItemDto tem: name, sku, description, price, cost_price
  - [ ] @Type(() => Number) em todos campos numéricos
  - [ ] Validação (@IsString, @IsNumber, etc) presente
  - [ ] npm run build passa sem erros
  - [ ] npx eslint src/stock/dto/create-catalog-item.dto.ts passa

Files:
  - backend/src/stock/dto/create-catalog-item.dto.ts (review Story 7.3)
  - backend/src/stock/stock.service.ts (verificar mapeamento)

Dev Notes: |
  Propriedades que NÃO devem estar no DTO (são criadas no banco):
  - furniture_type (use category_name ao invés)
  - finish (não é armazenado por produto, apenas por variação)
  - dimensions (use product_variations para dimensões)
  - costPrice/cost_price (já existe no DTO)
  - sellPrice/sale_price (usa sale_price)
  - minStock/min_stock (já existe)
  - currentStock (não vem do cliente, é calculado)
```

---

### PRODUCT-SCHEMA-FIX-001.2
**Título**: Adicionar validação de schema antes de salvar

```yaml
ID: PRODUCT-SCHEMA-FIX-001-2
Épica: PRODUCT-SCHEMA-FIX-001
Status: Draft
Responsável: @dev
Estimativa: 4 horas

Descrição: |
  Implementar validação customizada que rejeita propriedades inválidas
  e dá mensagem clara ao usuário.

Acceptance Criteria:
  - [ ] POST /api/catalog/items com propriedade inválida → erro 400
  - [ ] Mensagem de erro clara: "Property X is not allowed"
  - [ ] Propriedades válidas são aceitas
  - [ ] Testes de validação passam

Implementation: |
  No stock.service.ts, adicionar validação:

  private validateProductInput(dto: CreateCatalogItemDto) {
    const allowedFields = ['name', 'sku', 'description', 'sale_price', 'cost_price', ...]
    const invalidFields = Object.keys(dto).filter(key => !allowedFields.includes(key))

    if (invalidFields.length > 0) {
      throw new BadRequestException(
        `Invalid properties: ${invalidFields.join(', ')}`
      )
    }
  }
```

---

### PRODUCT-SCHEMA-FIX-001.3
**Título**: Testar cadastro de produtos end-to-end

```yaml
ID: PRODUCT-SCHEMA-FIX-001-3
Épica: PRODUCT-SCHEMA-FIX-001
Status: Draft
Responsável: @qa
Estimativa: 4 horas

Descrição: |
  Testar fluxo completo de cadastro de produtos.

Acceptance Criteria:
  - [ ] POST /api/catalog/items com dados válidos → sucesso (201)
  - [ ] POST /api/catalog/items com propriedade inválida → erro (400)
  - [ ] Mensagem de erro clara e útil
  - [ ] GET /api/catalog/items retorna produtos criados
  - [ ] PATCH /api/catalog/items/{id} atualiza corretamente
  - [ ] Produto criado tem values corretos no banco

Test Cases: |
  1. Criar produto com todos campos válidos
  2. Criar produto com propriedade furniture_type (deve falhar)
  3. Criar produto com propriedade finish (deve falhar)
  4. Criar produto com propriedade inválida aleatória (deve falhar com mensagem clara)
  5. Atualizar preço de produto existente
  6. Listar todos produtos (com paginação)
```

---

# FASE 2: BLOQUEADORES ALTOS

## RH-USER-CREATION-FIX-001
**Título**: Corrigir Edge Function de Criação de Usuário em RH
**Prioridade**: 🟠 P1 - ALTA
**Estimativa**: 2 dias
**Status**: PRONTO PARA IMPLEMENTAR
**Responsável**: @dev

### Contexto
Edge Function retorna non-2xx ao criar usuários/funcionários. Similar ao erro de Marketing.

### Stories

### RH-USER-CREATION-FIX-001.1
**Título**: Diagnosticar função Edge de criação de usuário

```yaml
ID: RH-USER-CREATION-FIX-001-1
Épica: RH-USER-CREATION-FIX-001
Status: Draft
Responsável: @dev
Estimativa: 4 horas

Descrição: |
  Debugar Edge Function que cria usuários via Supabase Auth.

Acceptance Criteria:
  - [ ] Logs da função analisados
  - [ ] Causa raiz identificada
  - [ ] Supabase Auth está funcionando
  - [ ] Credenciais configuradas
  - [ ] Função retorna 200 com user válido

Debug: |
  1. Verificar função supabase/functions/create-user/index.ts
  2. Validar que está usando Supabase Admin Client
  3. Verificar JWT/API Key em environment
  4. Testar criação de usuário manualmente
```

---

### RH-USER-CREATION-FIX-001.2
**Título**: Implementar função Edge corrigida para criar usuário

```yaml
ID: RH-USER-CREATION-FIX-001-2
Épica: RH-USER-CREATION-FIX-001
Status: Draft
Responsável: @dev
Estimativa: 6 horas

Descrição: |
  Implementar/corrigir Edge Function para criar usuários com:
  - Email e password
  - Metadata (company_id, role)
  - Validação de entrada
  - Error handling

Acceptance Criteria:
  - [ ] Função cria usuário em Supabase Auth
  - [ ] Metadata salva corretamente
  - [ ] Retorna 201 com user_id
  - [ ] Email de confirmação enviado
  - [ ] Validação rejeita email inválido
  - [ ] Validação rejeita password fraca

Implementation: |
  // supabase/functions/create-user/index.ts
  import { createClient } from 'https://esm.sh/@supabase/supabase-js'

  const supabase = createClient(
    Deno.env.get('SUPABASE_URL'),
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  )

  serve(async (req) => {
    const { email, password, company_id, role } = await req.json()

    // Validação
    if (!email || !password || !company_id) {
      return new Response(JSON.stringify({
        error: 'Missing required fields'
      }), { status: 400 })
    }

    try {
      const { data, error } = await supabase.auth.admin.createUser({
        email,
        password,
        user_metadata: { company_id, role },
        email_confirm: true
      })

      if (error) throw error

      return new Response(JSON.stringify({
        success: true,
        user_id: data.user.id
      }), { status: 201 })
    } catch (error) {
      return new Response(JSON.stringify({
        error: error.message
      }), { status: 500 })
    }
  })
```

---

### RH-USER-CREATION-FIX-001.3
**Título**: Integrar função Edge com backend RH

```yaml
ID: RH-USER-CREATION-FIX-001-3
Épica: RH-USER-CREATION-FIX-001
Status: Draft
Responsável: @dev
Estimativa: 4 horas

Descrição: |
  Conectar endpoint POST /api/employees para chamar Edge Function.

Acceptance Criteria:
  - [ ] POST /api/employees chama função Edge
  - [ ] User criado em Supabase Auth
  - [ ] Funcionário criado em banco de dados
  - [ ] Email de confirmação enviado
  - [ ] Transação rollback em caso de erro

Files:
  - backend/src/rh/employees.service.ts
  - backend/src/rh/dto/create-employee.dto.ts
```

---

### RH-USER-CREATION-FIX-001.4
**Título**: Testar criação de funcionários end-to-end

```yaml
ID: RH-USER-CREATION-FIX-001-4
Épica: RH-USER-CREATION-FIX-001
Status: Draft
Responsável: @qa
Estimativa: 4 horas

Descrição: |
  Testar fluxo completo de criação de funcionário.

Acceptance Criteria:
  - [ ] POST /api/employees com dados válidos → sucesso (201)
  - [ ] Usuário criado em Supabase Auth
  - [ ] Funcionário registrado no banco
  - [ ] Email de confirmação enviado
  - [ ] GET /api/employees retorna funcionários criados
  - [ ] Novo funcionário consegue fazer login

Test Cases: |
  1. Criar funcionário com email e password válidos
  2. Verificar que usuário foi criado em Auth
  3. Verificar que funcionário está no banco
  4. Tentar fazer login com nova conta
  5. Testar email inválido (deve falhar)
  6. Testar password fraca (deve falhar)
```

---

## RH-USER-PROFILES-FIX-001
**Título**: Implementar Sistema de Perfis de Usuário em RH
**Prioridade**: 🟠 P1 - ALTA
**Estimativa**: 1 dia
**Status**: PRONTO PARA IMPLEMENTAR
**Responsável**: @data-engineer + @dev

### Contexto
Erro "Perfil de usuário não encontrado" ao cadastrar candidatos. Precisa criar tabela de perfis e seed data.

### Stories

### RH-USER-PROFILES-FIX-001.1
**Título**: Criar tabela de perfis de usuário

```yaml
ID: RH-USER-PROFILES-FIX-001-1
Épica: RH-USER-PROFILES-FIX-001
Status: Draft
Responsável: @data-engineer
Estimativa: 2 horas

Descrição: |
  Criar migration para tabela user_profiles com tipos de perfil.

Acceptance Criteria:
  - [ ] Migration criada: supabase/migrations/20260224_create_user_profiles.sql
  - [ ] Tabela tem colunas: id, name, code, description
  - [ ] Códigos padrão: ADMIN, EMPLOYEE, CANDIDATE, CONTRACTOR, MANAGER
  - [ ] Índices criados
  - [ ] Constraints adicionados

Migration SQL: |
  CREATE TABLE public.user_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
  );

  INSERT INTO public.user_profiles (code, name, description) VALUES
    ('ADMIN', 'Administrador', 'Acesso total ao sistema'),
    ('EMPLOYEE', 'Funcionário', 'Acesso padrão de funcionário'),
    ('CANDIDATE', 'Candidato', 'Acesso de candidato em processo seletivo'),
    ('CONTRACTOR', 'Contratado', 'Acesso de pessoa contratada'),
    ('MANAGER', 'Gerente', 'Acesso de gerenciamento de equipe');

  CREATE INDEX idx_user_profiles_code ON public.user_profiles(code);
```

---

### RH-USER-PROFILES-FIX-001.2
**Título**: Adicionar relação user_profile_id em tabelas de usuário

```yaml
ID: RH-USER-PROFILES-FIX-001-2
Épica: RH-USER-PROFILES-FIX-001
Status: Draft
Responsável: @data-engineer
Estimativa: 2 horas

Descrição: |
  Atualizar schema para adicionar foreign key para user_profiles.

Acceptance Criteria:
  - [ ] Coluna user_profile_id adicionada a mod_rh.employees
  - [ ] Coluna user_profile_id adicionada a mod_rh.candidates (se existe)
  - [ ] Foreign key constraint adicionado
  - [ ] Dados existentes migrados para perfil padrão (EMPLOYEE)
  - [ ] Campo marcado como NOT NULL após migração

Migration: |
  ALTER TABLE mod_rh.employees
  ADD COLUMN user_profile_id UUID REFERENCES public.user_profiles(id);

  UPDATE mod_rh.employees
  SET user_profile_id = (SELECT id FROM public.user_profiles WHERE code = 'EMPLOYEE')
  WHERE user_profile_id IS NULL;

  ALTER TABLE mod_rh.employees
  ALTER COLUMN user_profile_id SET NOT NULL;
```

---

### RH-USER-PROFILES-FIX-001.3
**Título**: Atualizar DTOs e validação de criação de usuário

```yaml
ID: RH-USER-PROFILES-FIX-001-3
Épica: RH-USER-PROFILES-FIX-001
Status: Draft
Responsável: @dev
Estimativa: 2 horas

Descrição: |
  Adicionar validação para garantir que user_profile_id existe antes de criar.

Acceptance Criteria:
  - [ ] CreateEmployeeDto tem campo user_profile_id (obrigatório ou com default)
  - [ ] Validação verifica que perfil existe
  - [ ] Se não especificado, usa EMPLOYEE como default
  - [ ] npm run build passa

Files:
  - backend/src/rh/dto/create-employee.dto.ts
  - backend/src/rh/employees.service.ts (add validation)
```

---

### RH-USER-PROFILES-FIX-001.4
**Título**: Testar criação de usuários com perfis

```yaml
ID: RH-USER-PROFILES-FIX-001-4
Épica: RH-USER-PROFILES-FIX-001
Status: Draft
Responsável: @qa
Estimativa: 2 horas

Descrição: |
  Testar que usuários com diferentes perfis podem ser criados.

Acceptance Criteria:
  - [ ] Criar funcionário com perfil EMPLOYEE → sucesso
  - [ ] Criar candidato com perfil CANDIDATE → sucesso
  - [ ] Tentar criar com perfil inválido → erro
  - [ ] GET /api/employees retorna perfil do usuário
  - [ ] Diferentes perfis veem diferentes dados (RLS)

Test Cases: |
  1. Criar funcionário (default EMPLOYEE)
  2. Criar funcionário com perfil MANAGER
  3. Criar candidato com perfil CANDIDATE
  4. Listar funcionários e verificar perfis
  5. Testar acesso com diferentes perfis
```

---

## INTERNAL-MEETINGS-FIX-001
**Título**: Corrigir Criação de Atas de Reunião (UUID Error)
**Prioridade**: 🟠 P1 - ALTA
**Estimativa**: 1-2 dias
**Status**: PRONTO PARA IMPLEMENTAR
**Responsável**: @dev

### Contexto
Erro "invalid input syntax for type uuid: ''" ao criar atas. Campo UUID vem vazio do frontend.

### Stories

### INTERNAL-MEETINGS-FIX-001.1
**Título**: Adicionar validação @IsUUID em CreateMinutesDto

```yaml
ID: INTERNAL-MEETINGS-FIX-001-1
Épica: INTERNAL-MEETINGS-FIX-001
Status: Draft
Responsável: @dev
Estimativa: 2 horas

Descrição: |
  Criar/atualizar DTO para criação de atas com validação de UUID de reunião.

Acceptance Criteria:
  - [ ] CreateMinutesDto tem @IsUUID('4') em meeting_id
  - [ ] Validação rejeita UUID vazio
  - [ ] Validação rejeita UUID inválido
  - [ ] npm run build passa
  - [ ] npx eslint passa

Files:
  - backend/src/internal-management/dto/create-minutes.dto.ts (criar se não existe)

DTO: |
  import { IsUUID, IsString, IsOptional, IsArray } from 'class-validator'
  import { ApiProperty } from '@nestjs/swagger'

  export class CreateMinutesDto {
    @IsUUID('4')
    @ApiProperty({
      description: 'Meeting ID (UUID)',
      format: 'uuid'
    })
    meeting_id: string

    @IsString()
    @ApiProperty({
      description: 'Minutes content',
      example: 'Discussion about Q1 goals...'
    })
    content: string

    @IsOptional()
    @IsArray()
    @IsUUID('4', { each: true })
    @ApiProperty({
      description: 'Action items IDs',
      required: false
    })
    action_items?: string[]
  }
```

---

### INTERNAL-MEETINGS-FIX-001.2
**Título**: Adicionar validação em endpoint de criação de atas

```yaml
ID: INTERNAL-MEETINGS-FIX-001-2
Épica: INTERNAL-MEETINGS-FIX-001
Status: Draft
Responsável: @dev
Estimativa: 2 horas

Descrição: |
  Adicionar validação adicional no serviço para garantir que reunião existe.

Acceptance Criteria:
  - [ ] POST /api/meetings/{id}/minutes valida que meeting existe
  - [ ] Se meeting não existe → erro 404
  - [ ] Se meeting_id vazio → erro 400 (DTO validation)
  - [ ] Se meeting_id inválido → erro 400 (DTO validation)
  - [ ] Ata é criada corretamente se meeting_id válido

Implementation: |
  No meetings.service.ts:

  async createMinutes(meeting_id: string, dto: CreateMinutesDto) {
    // Validação do DTO já feita por NestJS

    const meeting = await this.prisma.meetings.findUnique({
      where: { id: meeting_id }
    })

    if (!meeting) {
      throw new NotFoundException(`Meeting ${meeting_id} not found`)
    }

    return this.prisma.minutes.create({
      data: {
        meeting_id,
        content: dto.content,
        action_items: dto.action_items
      }
    })
  }
```

---

### INTERNAL-MEETINGS-FIX-001.3
**Título**: Testar criação de atas end-to-end

```yaml
ID: INTERNAL-MEETINGS-FIX-001-3
Épica: INTERNAL-MEETINGS-FIX-001
Status: Draft
Responsável: @qa
Estimativa: 2 horas

Descrição: |
  Testar fluxo completo de criação de reunião e atas.

Acceptance Criteria:
  - [ ] POST /api/meetings cria reunião (201)
  - [ ] POST /api/meetings/{id}/minutes com UUID válido → sucesso (201)
  - [ ] POST /api/meetings/{id}/minutes com UUID inválido → erro (400)
  - [ ] POST /api/meetings/{id}/minutes com UUID vazio → erro (400)
  - [ ] Ata aparece em GET /api/meetings/{id}/minutes
  - [ ] Plano de ação criado com a ata

Test Cases: |
  1. Criar reunião
  2. Criar ata com UUID válido da reunião
  3. Verificar que ata aparece
  4. Tentar criar ata com UUID vazio (deve falhar)
  5. Tentar criar ata com UUID inválido (deve falhar)
  6. Criar plano de ação ligado à ata
```

---

## PRODUCT-DIMENSIONS-FIX-001
**Título**: Corrigir Foreign Key Constraint em Dimensões de Produto
**Prioridade**: 🟠 P1 - ALTA
**Estimativa**: 1 dia
**Status**: PRONTO PARA IMPLEMENTAR
**Responsável**: @data-engineer + @dev

### Contexto
Erro ao deletar unidade de medida (unit): "foreign key constraint violation". Precisa implementar cascade delete ou stored procedure.

### Stories

### PRODUCT-DIMENSIONS-FIX-001.1
**Título**: Adicionar CASCADE DELETE em schema Prisma

```yaml
ID: PRODUCT-DIMENSIONS-FIX-001-1
Épica: PRODUCT-DIMENSIONS-FIX-001
Status: Draft
Responsável: @dev
Estimativa: 2 horas

Descrição: |
  Atualizar schema Prisma para adicionar onDelete: Cascade em relacionamentos de dimensão.

Acceptance Criteria:
  - [ ] catalog_dimension_schema_allowed_units tem onDelete: Cascade
  - [ ] migration gerada
  - [ ] Prisma client regenerado
  - [ ] npm run build passa

Files:
  - backend/prisma/schema.prisma (update relationship)
  - supabase/migrations/20260224_add_cascade_delete_dimensions.sql

Schema Update: |
  model catalog_dimension_schema_allowed_units {
    id String @id
    schema_id String @db.Uuid
    uom_code String

    schema catalog_dimension_schema @relation(
      fields: [schema_id]
      references: [id]
      onDelete: Cascade  // Adicionar isso
    )

    unit units @relation(
      fields: [uom_code]
      references: [code]
      onDelete: Cascade  // Adicionar isso
    )
  }
```

---

### PRODUCT-DIMENSIONS-FIX-001.2
**Título**: Testar deleção de unidades de medida

```yaml
ID: PRODUCT-DIMENSIONS-FIX-001-2
Épica: PRODUCT-DIMENSIONS-FIX-001
Status: Draft
Responsável: @qa
Estimativa: 2 horas

Descrição: |
  Testar que unidades podem ser deletadas sem violação de constraint.

Acceptance Criteria:
  - [ ] DELETE units com código de unidade não usada → sucesso
  - [ ] Schemas relacionados também deletados (cascade)
  - [ ] Mensagem de erro clara se tentar deletar unidade essencial
  - [ ] Dados órfãos não ficam no banco

Test Cases: |
  1. Criar schema de dimensão com unidade
  2. Criar produto com essa dimensão
  3. Tentar deletar unidade → deve falhar (em uso)
  4. Deletar schema
  5. Deletar unidade → deve ter sucesso (cascade delete)
```

---

# FASE 3: FUNCIONALIDADES SECUNDÁRIAS

*(Vou abreviar as próximas para não exceder limite de espaço)*

## PRODUCT-LISTING-FIX-001
**Título**: Produtos não aparecem na geração de orçamento
**Prioridade**: 🟡 P2 - MÉDIA
**Estimativa**: 1 dia

### Stories
1. **PRODUCT-LISTING-FIX-001.1**: Corrigir query de listagem com hub_company_id
2. **PRODUCT-LISTING-FIX-001.2**: Adicionar filtro de status ativo
3. **PRODUCT-LISTING-FIX-001.3**: Testar disponibilidade de produtos em orçamento

---

## PRODUCT-MATERIALS-FIX-001
**Título**: Tipo de Material Base não funciona
**Prioridade**: 🟡 P2 - MÉDIA
**Estimativa**: 1 dia

### Stories
1. **PRODUCT-MATERIALS-FIX-001.1**: Criar seed data de tipos de material
2. **PRODUCT-MATERIALS-FIX-001.2**: Adicionar enum MaterialType ao schema
3. **PRODUCT-MATERIALS-FIX-001.3**: Testar seleção de material base

---

## RH-MEETINGS-FIX-001
**Título**: Não consegue selecionar participantes da reunião
**Prioridade**: 🟡 P2 - MÉDIA
**Estimativa**: 1-2 dias

### Stories
1. **RH-MEETINGS-FIX-001.1**: Criar endpoint GET /api/employees para multi-select
2. **RH-MEETINGS-FIX-001.2**: Implementar POST /api/meetings/{id}/participants
3. **RH-MEETINGS-FIX-001.3**: Testar seleção múltipla de participantes

---

## SALES-DELETE-FIX-001
**Título**: Hard delete não funciona em orçamentos
**Prioridade**: 🟡 P2 - MÉDIA
**Estimativa**: 1 dia

### Stories
1. **SALES-DELETE-FIX-001.1**: Implementar DELETE /api/sales/proposals/{id}
2. **SALES-DELETE-FIX-001.2**: Adicionar confirmação e soft delete
3. **SALES-DELETE-FIX-001.3**: Testar deleção com permissões

---

# FASE 4: MELHORIAS E FEATURES

## PRODUCT-IMAGES-FIX-001
**Título**: Sistema de Imagens de Produtos
**Prioridade**: 🟡 P3 - MÉDIA
**Estimativa**: 3-5 dias

### Stories
1. **PRODUCT-IMAGES-FIX-001.1**: Adicionar column image_url a catalog_items
2. **PRODUCT-IMAGES-FIX-001.2**: Implementar upload para Supabase Storage
3. **PRODUCT-IMAGES-FIX-001.3**: Criar endpoint PUT /api/catalog/items/{id}/image
4. **PRODUCT-IMAGES-FIX-001.4**: Testar upload e display de imagens

---

## PRODUCT-INVENTORY-VIEWS-001
**Título**: Visão Hierárquica de Estoque por Dimensão
**Prioridade**: 🟡 P3 - MÉDIA
**Estimativa**: 3-5 dias

### Stories
1. **PRODUCT-INVENTORY-VIEWS-001.1**: Criar view SQL vw_inventory_by_dimension
2. **PRODUCT-INVENTORY-VIEWS-001.2**: Criar endpoint GET /api/inventory/by-dimension
3. **PRODUCT-INVENTORY-VIEWS-001.3**: Implementar TreeView component
4. **PRODUCT-INVENTORY-VIEWS-001.4**: Testar hierarquia visual

---

## PRODUCT-UNITS-CONFIG-001
**Título**: Configuração de Unidades de Medida Barão
**Prioridade**: 🟡 P3 - MÉDIA
**Estimativa**: 2-3 dias

### Stories
1. **PRODUCT-UNITS-CONFIG-001.1**: Criar seed data com unidades Barão
2. **PRODUCT-UNITS-CONFIG-001.2**: Implementar conversão de unidades
3. **PRODUCT-UNITS-CONFIG-001.3**: Testar unidades por linha de produto

---

## SUPPLIERS-INTEGRATION-001
**Título**: Integração Fornecedores com Estoque
**Prioridade**: 🟡 P3 - MÉDIA
**Estimativa**: 2-3 dias

### Stories
1. **SUPPLIERS-INTEGRATION-001.1**: Adicionar supplier_id a purchase_orders
2. **SUPPLIERS-INTEGRATION-001.2**: Criar view vw_inventory_by_supplier
3. **SUPPLIERS-INTEGRATION-001.3**: Implementar rastreabilidade de origem

---

# 📊 RESUMO DE EXECUÇÃO

## Timeline Recomendado

| Semana | Epics | Status |
|--------|-------|--------|
| Sem 1 | SALES, FINANCE, MARKETING, PRODUCT-SCHEMA | P0 Crítica |
| Sem 2-3 | RH (3), INTERNAL, DIMENSIONS | P1 Alta |
| Sem 3-4 | PRODUCT-LISTING, MATERIALS, RH-MEETINGS, SALES-DELETE | P2 Média |
| Sem 4+ | IMAGES, INVENTORY-VIEWS, UNITS, SUPPLIERS | P3 Média |

## Recursos Necessários

- **@dev**: 80+ horas
- **@data-engineer**: 30+ horas
- **@qa**: 20+ horas
- **@architect**: 10+ horas (planejamento)

## Próximos Passos

1. ✅ Triagem completa (CONCLUÍDO)
2. ⏳ **Próximo**: Criar stories formais em `docs/stories/` para Fase 1
3. ⏳ **Depois**: Executar Fase 1 (bloqueadores críticos)
4. ⏳ **Depois**: Fase 2 (bloqueadores altos)
5. ⏳ **Depois**: Fases 3-4 (melhorias)

---

**Documento preparado por**: @architect (Aria)
**Data**: 22 Fevereiro 2026
**Status**: PRONTO PARA IMPLEMENTAÇÃO

