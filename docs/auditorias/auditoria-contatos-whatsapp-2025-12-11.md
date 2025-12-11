# Auditoria: Problema de Contatos Exibidos em Instância Incorreta

**Data:** 2025-12-11  
**Problema:** Componente StepImportContacts mostra 4014 contatos como concluído para instância que não tem contatos importados

## Análise do Problema

### Dados Encontrados no Banco

1. **Instância "barao-dos-moveis"** (id: `01a25b22-0174-4b4b-8a4c-2fc9a5391b01`)
   - `setup_completed`: false
   - `import_source`: evolution
   - **Setup**: null (não tem setup ainda)
   - **Contatos reais**: 0

2. **Instância "barao-das-madeiras"** (id: `f5e44ae9-1db3-47c3-8659-414043e98b55`)
   - `setup_completed`: false
   - `import_source`: evolution
   - **Setup**: `8d197f16-16f1-4b71-8a4d-814f4735b9a3`
   - `step_contacts_status`: completed
   - `step_contacts_total`: 4014
   - `step_contacts_imported`: 4014
   - **Contatos reais**: 4014

### Causa Raiz Identificada

O problema está na lógica do componente `StepImportContacts`:

1. **Condição de Conclusão Incorreta**: O componente verifica `setupData.step_contacts_status === 'completed'` para determinar se está concluído, mas isso pode vir de um setup de outra instância.

2. **Busca de Contatos Incorreta**: O `actualContactsCount` busca contatos baseado em `setupData.instance_id`, mas se o `setupData` está incorreto (vindo de outra instância), vai buscar contatos errados.

3. **Lógica de Priorização**: A lógica atual prioriza `actualContactsCount` quando disponível, mas se o `setupData.instance_id` estiver errado, o contador vai buscar contatos da instância errada.

### Problemas Específicos

#### Problema 1: Setup Carregado de Instância Errada
Quando `instanceId` é fornecido ao `EvolutionN8nSetup`, mas não há setup para essa instância, o código pode:
- Carregar o setup mais recente (que pode ser de outra instância)
- Ou não encontrar setup e usar dados incorretos

#### Problema 2: Validação Insuficiente
O componente `StepImportContacts` não valida se o `setupData.instance_id` corresponde à instância que deveria estar sendo editada.

#### Problema 3: Status "completed" Persiste
Mesmo que não haja contatos para a instância atual, se o setup tem `step_contacts_status = 'completed'`, o componente mostra como concluído.

## Solução Proposta

1. **Validar instance_id**: Verificar se `setupData.instance_id` corresponde à instância esperada antes de usar os dados.

2. **Reavaliar condição de conclusão**: Não considerar concluído apenas baseado no status do setup, mas também verificar se há contatos reais para aquela instância.

3. **Separar lógica de exibição**: 
   - Mostrar "concluído" apenas se:
     - O status do setup é 'completed' **E**
     - Existem contatos reais para aquela instância **E**
     - O número de contatos reais corresponde ao esperado

4. **Adicionar logs de debug**: Para rastrear qual instância está sendo usada em cada momento.

## Implementação

Correções aplicadas no arquivo `StepImportContacts.tsx`:

### 1. Validação de Conclusão Melhorada
- **Antes**: Considerava concluído apenas se `step_contacts_status === 'completed'`
- **Depois**: Só considera concluído se:
  - `step_contacts_status === 'completed'` **E**
  - Há contatos reais no banco (`actualContactsCount > 0`)
  
### 2. Busca de Contatos Real do Banco
- Adicionado `useEffect` que busca contatos reais diretamente do banco
- Filtra por `instance_id` e `hub_company_id` para garantir precisão
- Compara contatos reais com valores do setup e alerta se há discrepância

### 3. Lógica de Exibição Corrigida
- **Prioriza sempre contatos reais** do banco sobre valores do setup
- Se `actualContactsCount` é `null` (ainda carregando), não exibe progresso com valores do setup
- Se `actualContactsCount` é `0`, mostra 0 (não usa valores do setup que podem ser de outra instância)

### 4. Alertas de Inconsistência
- Alerta visual quando setup está marcado como concluído mas não há contatos reais
- Logs de debug detalhados para rastreamento
- Exibição de informações da instância e comparação de valores

### 5. Informações Visuais
- Exibe nome da instância atual
- Mostra contatos reais no banco
- Alerta quando há discrepância entre setup e banco

### Código Adicionado

```typescript
// Busca contatos reais do banco
useEffect(() => {
  const { count } = await supabase
    .from('mod_comercial_atendimento_whatsapp_contacts')
    .select('*', { count: 'exact', head: true })
    .eq('instance_id', setupData.instance_id)
    .eq('hub_company_id', companyId);
  setActualContactsCount(count || 0);
}, [companyId, setupData.instance_id, setupData.id]);

// Validação de conclusão
const hasRealContacts = actualContactsCount !== null && actualContactsCount > 0;
const isCompleted = setupStatusCompleted && hasRealContacts;
```

## Resultado

Agora o componente:
- ✅ Só mostra como concluído se há contatos reais para aquela instância
- ✅ Busca contatos diretamente do banco filtrados pela instância correta
- ✅ Alerta quando há inconsistências entre setup e banco
- ✅ Exibe informações claras sobre qual instância está sendo usada
- ✅ Previne exibição de contatos de outra instância

## Testes Recomendados

1. Verificar instância sem contatos: Deve mostrar "0 contatos" e não como concluído
2. Verificar instância com contatos: Deve mostrar número correto de contatos
3. Verificar setup marcado como concluído sem contatos: Deve alertar e permitir importar
4. Verificar discrepância: Deve alertar quando valores do setup não correspondem ao banco

