# Padrão de Arquitetura Reutilizável: API-FIRST & MULTI-TENANCY

Este documento descreve as premissas arquiteturais, garantias de segurança e o "Step-by-Step" para criar ou migrar módulos complexos no sistema. O foco primário é o **isolamento estrito de dados (Multi-Tenant) via `hub_company_id`** e uso de contratos via **Double Validation**.

## 1. Princípios Essenciais

### A. Isolamento Multi-Tenant Garantido
Toda e qualquer leitura ou inserção deve estar blindada pelo contexto locatário da empresa atual:
- **No Frontend**: A aplicação consome a variável `effectiveCompanyId` proveniente de um contexto superior. Sempre envie esse parâmetro explicitamente nas requisições, **sem agrupamentos de "sister companies"** globalizados se a UI for voltada à gestão estrita.
- **Na API (Mid-layer)**: Validação automática de escopo. Se o header ou token não corresponder ao ID tentado, aborte (HTTP 403).
- **No Banco de Dados**: A fundação final de segurança se baseia em **RLS (Row Level Security)** do Postgres/Supabase. Caso as camadas A e B falhem, as políticas `auth.uid()` ou similares impedem que *Tenant Xs* alcancem as *linhas Ys*.

### B. Double Validation
Não confie no Frontend cegamente, e não confie no banco "só porque está restrito":
1. O Formulário / React Query deve realizar tipagem TS estrita (Zod schemas).
2. O Endpoint receptor deve possuir **DTOs** para sanitização rigorosa.
3. Tratamento de Constraints do DB.

## 2. Padrão Estrutural: "As 7 Fases" da Implementação de Recurso

Para migrar um módulo atual (Ex: Comercial) para este padrão, aplique sempre o passo a passo:

1. **Definir Entidade e Modelagem (SQL)**
   - Schema claro e migrations.
   - Presença mandatória da coluna `hub_company_id`.
   - Adição da política RLS global.
2. **Camadas de Transferência (DTO)**
   - Criar em `src/[modulo]/dto/nome.dto.ts` esquemas de entrada (vazios, edições iterativas) com transformações em tempo de execução via Bibliotecas validadoras.
3. **Serviços de Negócio (Service)**
   - Lógica de software purificada sem acoplamento à rota. Exemplo `src/[modulo]/services/entidade.service.ts`.
4. **Exposição (Controller / Routes)**
   - Disponibilizar métodos REST em `src/[modulo]/controllers/[...].ts`.
   - Decorar endpoints para uso no **Swagger**.
5. **Observabilidade (Logs & Context)**
   - Registrar no Logger nativo da aplicação ou do Node eventos de criação/exclusão (Auditoria). Em ações destrutivas, usar *Soft Delete* se necessário.
6. **Frontend - Hooks & Queries**
   - Atualizar a aplicação React abstraindo o fetch/Supabase SDK para um arquivo `queries.ts` em volta de hooks do `@tanstack/react-query`.
7. **Integração de View (UI)**
   - Refatorar Componentes TSX consumindo a query padronizada e enviando comandos de mutation limpos.

## 3. Checklist de Implementação Rápido

- [ ] Nova tabela originada por CLI Snapshot (`supabase migration new ...`).
- [ ] Coluna `hub_company_id` do tipo UUID existente.
- [ ] RLS Policies vinculando ao Company Auth.
- [ ] DTO de Create bloqueando `undefined_attributes`.
- [ ] Service realizando injecções por DI.
- [ ] Teste do Swagger UI mostrando 200 OK e 400 Bad Request corretamente documentados.
- [ ] Componente React consome a API isolada da infraestrutura nativa.

*Fim da Documentação Padrão. Replique o fluxo para prioridades: Comercial, Operacional, Gestão.*
