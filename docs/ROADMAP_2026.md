# Roadmap Estratégico e Prático - Nexus Barão

Este documento consolida as ações e os próximos passos para a evolução da arquitetura do projeto.

---

## FASE 1: DEPLOY IMEDIATO (Esta Semana)

### 1.1 Deploy das Migrations SQL
1. **Backup do banco de dados** (crítico):
   ```bash
   npx supabase db backup create
   ```
2. **Executar migrations**:
   ```bash
   npx supabase migration deploy
   ```
3. **Verificar RLS policies**:
   Confirmar se todas usam `hub_company_id`.

**Migrations prontas:**
- `20260309000000_fix_bank_accounts_multitenancy.sql`
- `20260309001000_bank_accounts_make_company_id_nullable.sql`
- `20260309002000_add_initial_balance_to_bank_accounts_view.sql`

### 1.2 Teste em Staging
1. Fazer build corporativo:
   ```bash
   npm run build
   ```
2. Testar endpoints:
   ```bash
   curl -H "Authorization: Bearer <token>" https://staging-api.com/api/v1/finance/bank-accounts
   ```
3. **Validar isolamento multi-tenant**:
   - Logar com empresa A, verificar dados
   - Trocar para empresa B, verificar isolamento
   - Tentar forçar `hub_company_id` de terceiros via API (deve falhar 403/NotFound)

### 1.3 Deploy em Produção
Após validação do staging:
```bash
git push origin main
npm run build:prod
npm start:prod
```
Verificar a *Swagger documentation*: `https://api.seu-dominio.com/api/doc`

---

## FASE 2: VALIDAÇÃO & OTIMIZAÇÃO (Próximas 2 Semanas)

### 2.1 Testes de Segurança
- [x] Testar isolamento entre empresas.
- [x] Tentar acessar dados de outra empresa (deve retornar 404/vazio via RLS).
- [x] Verificar logs de auditoria.
- [x] Testar com assinaturas/JWT inválidos.

### 2.2 Testes de Performance
Medir tempo de resposta bruto de listagens pesadas:
```bash
time curl /api/v1/finance/bank-accounts
```
Mapear o payload transportado:
```bash
curl /api/v1/finance/payment-rules | wc -c
```
**Recomendações Práticas:**
- Paginar listagens se as requisições se tornarem muito longas.
- Avaliar cache com Redis internamente.
- Monitorar e adicionar novos índices B-Tree no BD baseados no `hub_company_id`.

### 2.3 Monitoramento
Inserir observabilidade ao longo das pipelines:
```typescript
this.logger.log(`[${companyId}] Entity created: ${data.id}`, 'ServiceName');
```

---

## FASE 3: MIGRAÇÃO DE OUTROS MÓDULOS (Próximo Mês)

Com a arquitetura escalável comprovada, o fluxo de aplicar a novos módulos é previsível (As 7 Fases Standard).

### Prioridade 1: Comercial (Vendas, CRM, Marketing)
**Entidades alvo:** Leads (CRM), Propostas, Campanhas, Oportunidades.
1. Criar os `DTOs` e Data Values.
2. Criar camada de `Service`.
3. Adicionar Endpoints HTTP.
4. Conectar o Frontend (React Query Hooks).

### Prioridade 2: Operacional (Estoque, Catálogo, Logística)
**Entidades alvo:** Produtos/SKUs, Níveis de Estoque, Entregas.

### Prioridade 3: Gestão (RH, Planejamento, Parceiros)
**Entidades alvo:** Parceiros, Métricas e Entrevistas.

---

## FASE 4: OTIMIZAÇÕES AVANÇADAS (Segundo Mês)

### 4.1 Batch Endpoints
Para inserções gigantescas (útil nas integrações sistêmicas).
```http
POST /api/v1/finance/payment-configurations/batch 
```

### 4.2 Caching 
Uso intensivo de TTL Cache com chaves semânticas:
- Obtenção `GET /api/...` com query nativas rápidas.
- Invalidação por evento ou via `queryClient.invalidateQueries`.

### 4.3 Rate Limiting / API Gateway
Evitar enchentes de requisição abusivas por parceiro/API-Key externa:
```typescript
@UseGuards(RateLimitGuard)
```

---

## FASE 5: DOCUMENTAÇÃO & CONHECIMENTO (Contínuo)

- Manter padrões documentados em `docs/architecture/API-FIRST-PATTERN.md`.
- Garantir alinhamento da equipe de engenharia na dupla validação (Frontend Guards + DB RLS Auth).
- Demonstrativo nativo via Swagger UI com contratos blindados.
