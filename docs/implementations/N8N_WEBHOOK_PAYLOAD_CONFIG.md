# Configuração de Payloads N8N

## 📋 Visão Geral

Interface completa para configurar dinamicamente os payloads enviados aos webhooks do N8N, com suporte a variáveis dinâmicas do banco de dados e preview em tempo real.

**Acesso:** Apenas Super Administradores

## 🎯 Funcionalidades

### 1. **Editor de Payloads**
- Configure templates JSON para cada tipo de ação
- Suporte a variáveis dinâmicas no formato `{{table.column}}` ou `{{variable}}`
- Validação de JSON em tempo real
- Salvar/Ativar/Desativar configurações

### 2. **Preview em Tempo Real**
- Visualização instantânea do payload com variáveis substituídas
- Valores de exemplo para facilitar o entendimento
- Copiar payload formatado

### 3. **Campos Disponíveis do Banco**
- Lista completa de tabelas e colunas disponíveis
- Filtro por tabela
- Inserção rápida de variáveis com um clique
- Atualização dinâmica dos campos

### 4. **Gerenciamento de Configurações**
- Lista todas as configurações salvas
- Editar configurações existentes
- Excluir configurações
- Status ativo/inativo

## 🔐 Segurança

- **Acesso Restrito:** Apenas Super Administradores podem acessar
- **RLS Policies:** Proteção no banco de dados via Row Level Security
- **Validação:** Verificação de permissões em tempo real

## 📊 Estrutura da Tabela

```sql
CREATE TABLE core_n8n_webhook_payload_configs (
  id UUID PRIMARY KEY,
  action_type VARCHAR(100) UNIQUE NOT NULL,
  payload_template JSONB NOT NULL,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
);
```

## 🎨 Variáveis Disponíveis

### Variáveis Especiais
- `{{instance_id}}` - ID da instância
- `{{instance_name}}` - Nome da instância
- `{{company_id}}` - ID da empresa
- `{{hub_company_id}}` - ID da empresa (multi-tenant)
- `{{user_id}}` - ID do usuário
- `{{setup_id}}` - ID do setup
- `{{timestamp}}` - Timestamp atual (ISO)

### Campos do Banco de Dados
Formato: `{{table.column}}`

**Tabelas Principais:**
- `mod_comercial_atendimento_whatsapp_instances.*`
- `mod_comercial_atendimento_whatsapp_n8n_setup.*`
- `core_hub_companies.*`
- `core_profiles.*`

**Exemplos:**
- `{{mod_comercial_atendimento_whatsapp_instances.instance_name}}`
- `{{mod_comercial_atendimento_whatsapp_instances.status}}`
- `{{core_hub_companies.name}}`

## 📝 Tipos de Ação

1. **create** - Criar Instância
2. **connect** - Conectar Instância
3. **import_contacts** - Importar Contatos
4. **import_messages** - Importar Mensagens
5. **instance_connect** - Testar Conexão
6. **settings** - Configurar Settings
7. **webhooks** - Configurar Webhooks

## 🚀 Como Usar

### 1. Acessar a Interface

1. Vá para **Configurações > Sistema > Payloads N8N**
2. Verifique se você tem permissão de Super Admin

### 2. Criar uma Configuração

1. Selecione o tipo de ação no dropdown
2. Digite ou cole o template JSON no editor
3. Use variáveis no formato `{{variable}}` ou `{{table.column}}`
4. Adicione uma descrição (opcional)
5. Clique em "Salvar Configuração"

**Exemplo de Template:**
```json
{
  "action": "create",
  "instance_id": "{{instance_id}}",
  "instance_name": "{{instance_name}}",
  "company_id": "{{hub_company_id}}",
  "data": {
    "instance_name": "{{mod_comercial_atendimento_whatsapp_instances.instance_name}}",
    "hub_company_id": "{{hub_company_id}}"
  }
}
```

### 3. Visualizar Preview

1. Vá para a aba "Preview"
2. Veja o payload com variáveis substituídas por valores de exemplo
3. Use "Copiar Preview" para copiar o JSON formatado

### 4. Inserir Variáveis Rapidamente

1. Vá para a aba "Campos Disponíveis"
2. Filtre por tabela (opcional)
3. Clique em um campo para inserir automaticamente no editor
4. A variável será inserida no formato `{{table.column}}`

### 5. Gerenciar Configurações

1. Vá para a aba "Configurações Salvas"
2. Veja todas as configurações criadas
3. Clique em "Editar" para modificar
4. Clique no ícone de lixeira para excluir

## 🔄 Integração com n8nSetupService

O serviço `n8nSetupService` pode ser atualizado para usar essas configurações:

```typescript
// Buscar configuração salva
const { data: config } = await supabase
  .from('core_n8n_webhook_payload_configs')
  .select('payload_template')
  .eq('action_type', 'create')
  .eq('is_active', true)
  .maybeSingle();

// Substituir variáveis no template
const payload = replaceVariables(config.payload_template, {
  instance_id: '...',
  instance_name: '...',
  // ... outros valores
});
```

## 📚 Exemplos de Payloads

### Criar Instância
```json
{
  "action": "create",
  "instance_id": "{{instance_id}}",
  "instance_name": "{{instance_name}}",
  "hub_company_id": "{{hub_company_id}}",
  "data": {
    "instance_name": "{{instance_name}}",
    "hub_company_id": "{{hub_company_id}}"
  }
}
```

### Conectar Instância
```json
{
  "action": "connect",
  "instance_id": "{{instance_id}}",
  "instance_name": "{{mod_comercial_atendimento_whatsapp_instances.instance_name}}",
  "hub_company_id": "{{hub_company_id}}",
  "data": {
    "instance_name": "{{instance_name}}",
    "action_type": "instance_connect"
  }
}
```

## 🛠️ Manutenção

### Aplicar Migration

```bash
# A migration já está criada em:
supabase/migrations/20250110000000_create_n8n_webhook_payload_configs.sql
```

### Verificar Permissões

```sql
-- Verificar se RLS está ativo
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'core_n8n_webhook_payload_configs';

-- Verificar policies
SELECT * FROM pg_policies 
WHERE tablename = 'core_n8n_webhook_payload_configs';
```

## 🔍 Troubleshooting

### Erro: "Acesso Negado"
- Verifique se você é Super Admin
- Verifique se a role está correta em `core_profiles`

### Erro: "Tabela não encontrada"
- Execute a migration SQL
- Verifique se o Supabase está conectado

### Preview não atualiza
- Verifique se o JSON é válido
- Recarregue a página
- Verifique o console para erros

## 📝 Notas Importantes

1. **Variáveis são substituídas em tempo de execução** - O preview mostra apenas valores de exemplo
2. **Apenas uma configuração ativa por ação** - Ao salvar, a anterior é atualizada
3. **JSON deve ser válido** - O editor valida automaticamente
4. **Backup recomendado** - Faça backup das configurações antes de grandes mudanças

## 🎯 Próximos Passos

- [ ] Integrar com `n8nSetupService` para usar configurações salvas
- [ ] Adicionar histórico de mudanças
- [ ] Adicionar export/import de configurações
- [ ] Adicionar validação de schema JSON
- [ ] Adicionar testes de payload antes de salvar

---

**Última Atualização:** 2025-01-10  
**Versão:** 1.0.0

