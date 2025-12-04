# N8N Setup - Retomada Automática de Progresso

## 🔄 Como funciona a retomada

O sistema **NUNCA perde o progresso** do setup. Mesmo que o usuário:
- Feche o navegador
- Recarregue a página
- Mude de aba
- Desligue o computador

**O setup continuará de onde parou!**

---

## 📍 Mecanismos de Persistência

### 1. **Banco de Dados (Principal)**
Todas as informações são salvas em:
- `mod_comercial_atendimento_whatsapp_n8n_setup`
- `mod_comercial_atendimento_whatsapp_instances`
- `mod_comercial_atendimento_whatsapp_n8n_logs`

### 2. **LocalStorage (Auxiliar)**
Salva apenas o `instance_id` do setup em andamento:
```javascript
localStorage.setItem(`n8n_setup_instance_${companyId}`, instanceId);
```

**Benefício:** Retomada instantânea sem consultar banco.

---

## 🎯 Fluxo de Retomada

### Cenário 1: Recarregar a Página

```
1. Usuário recarrega a página
   ↓
2. useEffect() detecta localStorage
   ↓
3. Carrega `instance_id` salvo
   ↓
4. Busca setupData no banco
   ↓
5. Calcula próxima etapa pendente
   ↓
6. Muda automaticamente para a aba correta
   ↓
7. Preenche formulários com dados salvos
```

**Código:**
```typescript
// Linha 95-130: EvolutionN8nSetup.tsx
useEffect(() => {
  if (!companyId) return;

  const loadInProgressSetup = async () => {
    // 1. localStorage primeiro (mais rápido)
    const savedInstanceId = localStorage.getItem(`n8n_setup_instance_${companyId}`);
    
    if (savedInstanceId) {
      setSelectedInstanceId(savedInstanceId);
      return;
    }

    // 2. Banco de dados (se localStorage limpo)
    const result = await getInProgressSetups(companyId);
    if (result.success && result.data?.length > 0) {
      const latestSetup = result.data[0];
      setSelectedInstanceId(latestSetup.instance_id);
      
      toast({
        title: 'Setup retomado',
        description: `Continuando setup da instância "${latestSetup.instance?.instance_name}"`,
      });
    }
  };

  loadInProgressSetup();
}, [companyId]);
```

---

### Cenário 2: Fechar e Abrir Navegador

```
1. Navegador fechado com setup incompleto
   ↓
2. Usuário abre navegador no dia seguinte
   ↓
3. Acessa o sistema e vai em "Setup"
   ↓
4. Sistema busca no BANCO setups em andamento
   ↓
5. Encontra setup com overall_status = 'in_progress'
   ↓
6. Retoma automaticamente
   ↓
7. Mostra toast: "Setup retomado"
```

**SQL executado:**
```sql
SELECT *
FROM mod_comercial_atendimento_whatsapp_n8n_setup
WHERE company_id = 'xxx'
  AND overall_status IN ('in_progress', 'not_started')
ORDER BY created_at DESC
LIMIT 1;
```

---

### Cenário 3: Setup Concluído

```
1. Usuário completa todas as 6 etapas
   ↓
2. overall_status = 'completed'
   ↓
3. Sistema limpa localStorage automaticamente
   ↓
4. Próximo acesso começa setup novo
```

**Código:**
```typescript
// Linha 169-172: EvolutionN8nSetup.tsx
if (result.data.overall_status === 'completed') {
  console.log('[EvolutionN8nSetup] Setup concluído! Limpando localStorage.');
  localStorage.removeItem(`n8n_setup_instance_${companyId}`);
}
```

---

## 🔧 Determinação da Próxima Etapa

### Lógica Inteligente:

```typescript
// Linha 163-179: EvolutionN8nSetup.tsx
const getNextPendingStep = (): SetupStep | null => {
  if (!setupData) return 'create';

  const stepOrder: SetupStep[] = [
    'create', 
    'connect', 
    'settings', 
    'webhooks', 
    'import_contacts', 
    'import_messages'
  ];

  // Encontrar primeira etapa não concluída
  for (const step of stepOrder) {
    const status = getStepStatus(step);
    if (status !== 'completed') {
      return step; // ← Retorna primeira pendente
    }
  }

  return 'import_messages'; // Todas concluídas
};
```

### Exemplos:

| Etapas Concluídas | Próxima Aba |
|-------------------|-------------|
| Nenhuma | `create` |
| create | `connect` |
| create, connect | `settings` |
| create, connect, settings | `webhooks` |
| create, connect, settings, webhooks | `import_contacts` |
| create, connect, settings, webhooks, import_contacts | `import_messages` |
| Todas | `import_messages` (modo revisão) |

---

## 💾 O que é Persistido em Cada Step

### STEP 1: CREATE
```json
{
  "instance_name": "producao-2024",
  "instance_id_evolution": "UUID",
  "hash": "HASH",
  "integration": "WHATSAPP-BAILEYS",
  "settings": {...},  // ← SALVO para Step 3
  "webhook": {...},   // ← SALVO para Step 4
  "created_at": "..."
}
```

### STEP 2: CONNECT
```json
{
  "qr_code": "data:image/png;base64,...",  // ← Mantido se recarregar
  "phone_number": "5511999999999",
  "status": "open",
  "connected_at": "..."
}
```

### STEP 3: SETTINGS
```json
{
  "settings_applied": {
    "rejectCall": true,
    "alwaysOnline": true,
    // ... configurações customizadas
  }
}
```

### STEP 4: WEBHOOKS
```json
{
  "webhook_url": "https://...",
  "events": [...],
  "configured_at": "..."
}
```

### STEP 5: CONTACTS
```json
{
  "total_contacts": 150,
  "imported_contacts": 150,  // ← Progress bar atualizado
  "failed_contacts": 0
}
```

### STEP 6: MESSAGES
```json
{
  "total_messages": 5420,
  "imported_messages": 5420,  // ← Progress bar atualizado
  "days_imported": 7,
  "media_imported": true
}
```

---

## 🎨 Indicadores Visuais

### Progress Bar Global:
```
[████████████░░░░░░░░] 67% Concluído
4 de 6 etapas
```

### Status de Cada Aba:
- ✅ **Verde + CheckCircle** - Concluído
- 🔵 **Azul + Spinner** - Em processamento
- ⏱️ **Cinza + Clock** - Pendente
- ❌ **Vermelho + AlertCircle** - Falhou

### Mensagens Contextuais:
```
┌─────────────────────────────────────────┐
│ ⏰ Setup em andamento - Continue na aba │
│    destacada                             │
└─────────────────────────────────────────┘
```

ou

```
┌─────────────────────────────────────────┐
│ ✅ Setup concluído com sucesso!         │
│    Instância: producao-2024              │
└─────────────────────────────────────────┘
```

---

## 🔄 Botão "Novo Setup"

Permite iniciar um novo setup sem perder o anterior:

```typescript
<Button onClick={() => {
  if (confirm('Deseja iniciar um novo setup?')) {
    localStorage.removeItem(`n8n_setup_instance_${companyId}`);
    setSelectedInstanceId(null);
    setSetupData(null);
    setActiveTab('create');
  }
}}>
  <RotateCcw /> Novo Setup
</Button>
```

**Importante:** O setup anterior **NÃO é deletado**, apenas "esquecido" pelo sistema.

---

## 📊 Exemplo Completo

### Dia 1 - 14h30:
```
Usuário cria instância "loja-centro"
├─ Step 1: CREATE ✅ concluído
├─ Step 2: CONNECT ✅ concluído (QR Code escaneado)
└─ Precisa sair para reunião
```

### Dia 1 - 18h00:
```
Usuário volta
├─ Sistema detecta localStorage
├─ Carrega setupData do banco
├─ Calcula: próxima etapa = "settings"
└─ Abre automaticamente na aba SETTINGS
```

### Dia 2 - 09h00:
```
Usuário abre navegador
├─ localStorage pode estar limpo (limpeza do browser)
├─ Sistema busca no BANCO: getInProgressSetups()
├─ Encontra setup "loja-centro" com 33% completo
├─ Mostra toast: "Setup retomado"
└─ Continua na aba SETTINGS
```

### Dia 2 - 10h00:
```
Usuário completa todas as etapas
├─ overall_status = 'completed'
├─ Sistema limpa localStorage automaticamente
└─ Próximo acesso: começa novo setup
```

---

## ✅ Checklist de Persistência

- [x] Dados salvos no banco a cada etapa
- [x] `instance_id` salvo no localStorage
- [x] Busca automática de setups em andamento
- [x] Aba ativa ajustada automaticamente
- [x] Formulários pré-preenchidos com dados salvos
- [x] Progress bar atualizado em tempo real
- [x] Toast de retomada para feedback
- [x] Limpeza automática quando concluído
- [x] Botão para iniciar novo setup

---

## 🎯 Resultado

**O usuário NUNCA perde progresso!** Mesmo após dias, o sistema retoma exatamente de onde parou, com todos os dados intactos.


