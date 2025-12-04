# N8N Setup - Diagrama de Fluxo Completo

## 🔄 Fluxo de Retomada Automática

```
┌─────────────────────────────────────────────────────────┐
│ USUÁRIO ABRE PÁGINA "SETUP"                            │
└─────────────────────────────────────────────────────────┘
                         ↓
┌─────────────────────────────────────────────────────────┐
│ 1. Verificar localStorage                               │
│    Key: n8n_setup_instance_{companyId}                  │
└─────────────────────────────────────────────────────────┘
                         ↓
                    Existe ID?
                    ↙       ↘
               SIM           NÃO
                ↓             ↓
    ┌───────────────┐   ┌────────────────────────┐
    │ Carregar do   │   │ Buscar no Banco        │
    │ localStorage  │   │ getInProgressSetups()  │
    └───────────────┘   └────────────────────────┘
                ↓             ↓
                └─────┬───────┘
                      ↓
        ┌─────────────────────────────┐
        │ Encontrou setup em andamento?│
        └─────────────────────────────┘
                      ↓
                 SIM / NÃO
              ↙           ↘
         SIM               NÃO
          ↓                 ↓
  ┌────────────────┐   ┌─────────────────┐
  │ Carregar dados │   │ Começar novo    │
  │ do banco       │   │ Tab = 'create'  │
  └────────────────┘   └─────────────────┘
          ↓
  ┌────────────────────────────┐
  │ Calcular próxima etapa     │
  │ getNextPendingStep()       │
  └────────────────────────────┘
          ↓
  ┌────────────────────────────┐
  │ Mudar para aba correta     │
  │ setActiveTab(nextStep)     │
  └────────────────────────────┘
          ↓
  ┌────────────────────────────┐
  │ Preencher formulários      │
  │ com dados salvos           │
  └────────────────────────────┘
          ↓
  ┌────────────────────────────┐
  │ USUÁRIO CONTINUA SETUP     │
  └────────────────────────────┘
```

---

## 📊 Estados do Setup

```
┌──────────────────────────────────────────────────────┐
│ OVERALL_STATUS                                       │
├──────────────────────────────────────────────────────┤
│                                                      │
│  not_started  →  in_progress  →  completed          │
│                       ↓                              │
│                    failed                            │
│                                                      │
└──────────────────────────────────────────────────────┘

┌──────────────────────────────────────────────────────┐
│ STEP_STATUS (cada etapa individualmente)             │
├──────────────────────────────────────────────────────┤
│                                                      │
│  pending  →  processing  →  completed                │
│                  ↓                                   │
│               failed                                 │
│                                                      │
└──────────────────────────────────────────────────────┘
```

---

## 🎯 Decisão de Qual Aba Mostrar

### Algoritmo:

```typescript
function getNextPendingStep() {
  const steps = ['create', 'connect', 'settings', 'webhooks', 'import_contacts', 'import_messages'];
  
  for (const step of steps) {
    if (setupData[`step_${step}_status`] !== 'completed') {
      return step; // ← Primeira não concluída
    }
  }
  
  return 'import_messages'; // Todas concluídas
}
```

### Exemplos de Retomada:

| Status das Etapas | Aba Aberta | Motivo |
|-------------------|------------|--------|
| `create: pending` | **create** | Não começou ainda |
| `create: completed, connect: pending` | **connect** | Precisa conectar QR Code |
| `create: completed, connect: failed` | **connect** | Falhou, precisa tentar de novo |
| `create: completed, connect: processing` | **connect** | Ainda processando |
| `create: completed, connect: completed, settings: pending` | **settings** | Pronto para configurar |
| Todas `completed` | **import_messages** | Setup concluído (modo revisão) |

---

## 💾 Dados Carregados em Cada Retomada

### Step 2 (CONNECT):
```typescript
// Carrega automaticamente:
- QR Code anterior (se ainda válido)
- Status da conexão
- Nome da instância
```

### Step 3 (SETTINGS):
```typescript
// Pré-preenche com:
- Settings retornados no Step 1 (padrão da Evolution)
- OU settings configurados anteriormente (Step 3)
```

### Step 4 (WEBHOOKS):
```typescript
// Pré-preenche com:
- Webhook URL gerada automaticamente
- OU webhook configurado anteriormente
```

### Steps 5 e 6:
```typescript
// Mostra progresso:
- Total de itens (contacts/messages)
- Quantidade importada
- Progress bar atualizado
```

---

## 🧹 Limpeza de Dados

### Quando limpar localStorage:

✅ **Limpar automaticamente:**
- Setup concluído (`overall_status = 'completed'`)
- Usuário clica em "Novo Setup"

❌ **NÃO limpar:**
- Setup em andamento
- Setup com falha (usuário pode querer corrigir)

### Quando deletar do banco:

⚠️ **NUNCA deletar automaticamente!**

O histórico de setups deve ser mantido para:
- Auditoria
- Debugging
- Estatísticas
- Compliance

---

## 🎨 Feedback Visual

### Header do Setup:

**Setup Novo:**
```
┌────────────────────────────────────────────┐
│ Setup Evolution via N8N        [ 0% ]     │
│ Pronto para começar                       │
│ [████░░░░░░░░░░░░░░░░] 0 de 6 etapas     │
└────────────────────────────────────────────┘
```

**Setup em Andamento:**
```
┌────────────────────────────────────────────┐
│ Setup Evolution via N8N        [ 50% ]    │
│ • loja-centro                    [Novo]   │
│ Retomando de onde parou...                │
│ [██████████░░░░░░░░░░] 3 de 6 etapas     │
│                                           │
│ ⏰ Setup em andamento - Continue na aba   │
│    destacada                              │
└────────────────────────────────────────────┘
```

**Setup Concluído:**
```
┌────────────────────────────────────────────┐
│ Setup Evolution via N8N        [ 100% ]   │
│ • loja-centro                             │
│ Setup concluído!                          │
│ [████████████████████] 6 de 6 etapas     │
│                                           │
│ ✅ Setup concluído com sucesso!           │
│    Instância: loja-centro                 │
└────────────────────────────────────────────┘
```

---

## 🧪 Testes de Retomada

### Teste 1: Recarregar Página
1. Criar instância
2. Ir até Step 3
3. F5 (recarregar)
4. ✅ Deve abrir na Step 3
5. ✅ Dados do Step 1 e 2 mantidos

### Teste 2: Fechar e Abrir Browser
1. Criar instância
2. Ir até Step 4
3. Fechar navegador
4. Abrir navegador no dia seguinte
5. Ir em "Setup"
6. ✅ Deve mostrar toast "Setup retomado"
7. ✅ Deve abrir na Step 4
8. ✅ Todos os dados anteriores mantidos

### Teste 3: Limpar localStorage Manualmente
1. Criar instância
2. Ir até Step 5
3. F12 → Console → `localStorage.clear()`
4. F5 (recarregar)
5. ✅ Deve buscar no banco
6. ✅ Deve retomar na Step 5
7. ✅ Dados mantidos

### Teste 4: Setup Concluído
1. Completar todas as 6 etapas
2. F5 (recarregar)
3. ✅ Deve mostrar "Setup concluído"
4. ✅ localStorage limpo
5. ✅ Botão "Novo Setup" disponível

---

## 🚀 Resultado Final

**O sistema é 100% resiliente!** Não importa o que aconteça:
- Queda de energia ⚡
- Navegador crashar 💥
- Usuário fechar sem querer ❌
- Servidor reiniciar 🔄

**O progresso SEMPRE será mantido e o usuário poderá continuar de onde parou!** 🎉


