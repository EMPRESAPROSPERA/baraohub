# Relações - CRM

## Diagrama ER

```mermaid
erDiagram
    profiles ||--o{ funnels : owns
    profiles ||--o{ negocios : creates
    profiles ||--o{ negocios : assigned
    profiles ||--o{ companies : owns
    
    funnels ||--o{ funnel_stages : has
    funnels ||--o{ negocios : contains
    funnels ||--o{ deals : contains
    
    companies ||--o{ negocios : related_to
    companies ||--o{ deals : related_to
    
    negocios ||--|| dados_proposta_cliente : has_details
    negocios ||--o{ activity_log : has_history
    negocios ||--o{ tasks : has_tasks
    negocios ||--o{ scheduled_contacts : has_contacts
    negocios }o--|| activity_sequences : follows
    
    activity_sequences ||--o{ sequence_steps : contains
```

## Relacionamentos Detalhados

### 1. profiles → funnels (1:N)

- **Tipo**: One-to-Many
- **Campo**: `funnels.user_id`
- **On Delete**: CASCADE
- **Descrição**: Cada usuário pode criar múltiplos funis
- **Query Comum**:

  ```sql
  SELECT * FROM funnels WHERE user_id = auth.uid();
  ```

### 2. funnels → funnel_stages (1:N)

- **Tipo**: One-to-Many
- **Campo**: `funnel_stages.funnel_id`
- **On Delete**: CASCADE
- **Descrição**: Cada funil tem múltiplas etapas ordenadas
- **Constraint**: `UNIQUE(funnel_id, position)` - posição única por funil
- **Query Comum**:

  ```sql
  SELECT * FROM funnel_stages 
  WHERE funnel_id = '{id}' 
  ORDER BY position;
  ```

### 3. funnels → negocios (1:N)

- **Tipo**: One-to-Many  
- **Campo**: `negocios.funnel_id`
- **On Delete**: CASCADE
- **Descrição**: Cada funil contém múltiplos negócios
- **Query Comum**:

  ```sql
  SELECT * FROM negocios 
  WHERE funnel_id = '{id}'
  AND created_by = auth.uid();
  ```

### 4. companies → negocios (1:N)

- **Tipo**: One-to-Many (Opcional)
- **Campo**: `negocios.company_id`
- **On Delete**: SET NULL
- **Descrição**: Empresas podem ter múltiplos negócios
- **Nullable**: Sim - negócio pode existir sem empresa vinculada
- **Query Comum**:

  ```sql
  SELECT n.*, c.name as company_name
  FROM negocios n
  LEFT JOIN companies c ON n.company_id = c.id;
  ```

### 5. profiles → negocios (Criador) (1:N)

- **Tipo**: One-to-Many
- **Campo**: `negocios.created_by`
- **On Delete**: CASCADE
- **Descrição**: Cada negócio tem um criador
- **Query Comum**:

  ```sql
  SELECT n.*, p.first_name, p.last_name
  FROM negocios n
  JOIN profiles p ON n.created_by = p.id;
  ```

### 6. profiles → negocios (Responsável) (1:N)

- **Tipo**: One-to-Many
- **Campo**: `negocios.assigned_to`
- **On Delete**: CASCADE
- **Descrição**: Cada negócio tem um responsável/vendedor
- **Query Comum**:

  ```sql
  SELECT * FROM negocios 
  WHERE assigned_to = auth.uid();
  ```

### 7. negocios → dados_proposta_cliente (1:1)

- **Tipo**: One-to-One
- **Campo**: `dados_proposta_cliente.id` (mesmo ID)
- **On Delete**: CASCADE
- **Descrição**: Relacionamento especial - mesmo UUID em ambas tabelas
- **Uso**: Dados detalhados apenas para propostas complexas
- **Query Comum**:

  ```sql
  SELECT n.*, d.*
  FROM negocios n
  LEFT JOIN dados_proposta_cliente d ON n.id = d.id;
  ```

### 8. negocios → activity_log (1:N)

- **Tipo**: One-to-Many
- **Campo**: `activity_log.deal_id`
- **On Delete**: CASCADE
- **Descrição**: Histórico de todas as ações no negócio
- **Query Comum**:

  ```sql
  SELECT * FROM activity_log 
  WHERE deal_id = '{id}'
  ORDER BY created_at DESC;
  ```

### 9. negocios → tasks (1:N)

- **Tipo**: One-to-Many (Opcional)
- **Campo**: `tasks.deal_id`
- **On Delete**: CASCADE
- **Descrição**: Tarefas relacionadas ao negócio
- **Nullable**: Sim - tarefas podem existir sem negócio
- **Query Comum**:

  ```sql
  SELECT * FROM tasks 
  WHERE deal_id = '{id}'
  AND status != 'completed';
  ```

### 10. activity_sequences → negocios (1:N)

- **Tipo**: One-to-Many (Opcional)
- **Campo**: `negocios.sequence_id`
- **On Delete**: SET NULL
- **Descrição**: Negócios podem seguir uma sequência de atividades
- **Uso**: Automação de follow-ups

### 11. activity_sequences → sequence_steps (1:N)

- **Tipo**: One-to-Many
- **Campo**: `sequence_steps.sequence_id`
- **On Delete**: CASCADE
- **Descrição**: Cada sequência tem múltiplos passos
- **Constraint**: `UNIQUE(sequence_id, step_order)`

---

## Cascatas e Regras de Integridade

### Delete em Cascade

Quando deletar um **profile**:

- ❌ Deleta todos os funis do usuário
- ❌ Deleta todos os negócios criados/atribuídos
- ❌ Deleta todas as companies do usuário

Quando deletar um **funnel**:

- ❌ Deleta todas as stages do funil
- ❌ Deleta todos os negócios do funil

Quando deletar um **negócio**:

- ❌ Deleta dados_proposta_cliente relacionado
- ❌ Deleta activity_log relacionado
- ❌ Deleta tasks relacionadas

### Set NULL

Quando deletar uma **company**:

- ✅ Negócios relacionados ficam com `company_id = NULL`

Quando deletar uma **activity_sequence**:

- ✅ Negócios relacionados ficam com `sequence_id = NULL`

---

## Índices para Performance

### Queries Mais Frequentes

1. **Buscar negócios por funil e usuário**:
   - Índices: `idx_negocios_funnel_id`, `idx_negocios_created_by`

2. **Buscar negócios atribuídos a mim**:
   - Índice: `idx_negocios_assigned_to`

3. **Buscar empresas por usuário**:
   - Índice: `idx_companies_user_id`

4. **Buscar etapas de um funil**:
   - Índice: `idx_funnel_stages_funnel_id`

5. **Buscar atividades de um negócio**:
   - Índice: `idx_activity_log_deal_id`

---

## Integridade Referencial

### Regras Importantes

1. **Negócio SEMPRE tem funil**: `funnel_id NOT NULL`
2. **Negócio SEMPRE tem responsável**: `assigned_to NOT NULL`
3. **Negócio SEMPRE tem criador**: `created_by NOT NULL`
4. **Negócio PODE NÃO TER empresa**: `company_id NULL` permitido
5. **Stage position é única por funil**: `UNIQUE(funnel_id, position)`
6. **Relacionamento 1:1 negócio-proposta**: `dados_proposta_cliente.id = negocios.id`

---

## Migração Entre Arquiteturas

### De `negocios` para `deals`

O sistema suporta duas arquiteturas em paralelo. Para migrar:

```sql
INSERT INTO deals (
  id, type, title, description, stage, priority,
  funnel_id, assigned_to, created_by, company_id,
  value, estimated_close_date, actual_close_date,
  legacy_source, legacy_id
)
SELECT 
  gen_random_uuid(),
  'standard',
  title, description, stage, priority,
  funnel_id, assigned_to, created_by, company_id,
  value, estimated_close_date, actual_close_date,
  'negocios',
  id
FROM negocios;
```

---

**Última Atualização**: 10 de Outubro de 2025
