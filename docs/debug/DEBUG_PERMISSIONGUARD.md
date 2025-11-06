# 🔍 DEBUG: PermissionGuard - Acesso Negado para SuperAdmin

**Problema:** SuperAdmin (nível 0) está recebendo "Acesso Negado"  
**Status:** 🔧 DEBUG ATIVADO

---

## 🎯 **LOGS ADICIONADOS:**

Agora o `PermissionGuard` vai mostrar no console:

### **1. Estado das Permissões:**
```javascript
[PermissionGuard] 🔍 Validando acesso: {
  userRole: 'superadmin',
  accessLevel: 0,
  requiredRole: 'admin',
  requiredLevel: undefined,
  requiredPermission: undefined
}
```

### **2. Validação de Role:**
```javascript
[PermissionGuard] ✅ Role OK: superadmin (0) >= admin (1)
```

### **3. Resultado Final:**
```javascript
[PermissionGuard] ✅ ACESSO CONCEDIDO - Todas as verificações passaram
```

**OU (se negar):**
```javascript
[PermissionGuard] 🚫 ACESSO NEGADO: {
  userRole: '???',
  accessLevel: ???,
  requiredRole: 'admin',
  ...
}
```

---

## 🔧 **COMO DEBUGAR:**

### **Passo 1: Abrir Console** (F12)

### **Passo 2: Ir em `/configuracoes/usuarios`**

### **Passo 3: Procurar logs:**
```
[PermissionGuard] 🔍 Validando acesso:
```

### **Passo 4: Verificar:**
- `userRole`: Deve ser 'superadmin'
- `accessLevel`: Deve ser 0
- `requiredRole`: Deve ser 'admin'

### **Passo 5: Ver resultado:**
- Se mostrar `✅ ACESSO CONCEDIDO` → Bug no render
- Se mostrar `🚫 ACESSO NEGADO` → Bug na lógica

---

## 🎯 **POSSÍVEIS CAUSAS:**

### **1. Permissions Undefined:**
```
[PermissionGuard] ❌ Sem permissões carregadas
```
**Solução:** Aguardar loading ou verificar useUserPermissions

### **2. Role Incorreta:**
```
userRole: 'user' (deveria ser 'superadmin')
```
**Solução:** Verificar core_profiles.role_id

### **3. Lógica Invertida:**
```
0 > 1? → Bloqueando incorretamente
```
**Solução:** Revisar lógica (já está correta)

---

## ✅ **LÓGICA CORRETA:**

```typescript
Hierarquia: ['superadmin', 'admin', 'manager', 'user']
Índices:     [0,           1,       2,         3]

SuperAdmin: índice 0
Admin:      índice 1

SuperAdmin (0) > Admin (1)? NÃO
→ Então NÃO bloqueia
→ SuperAdmin TEM acesso
```

**Se está bloqueando:**
- ❌ `permissions.role` não é 'superadmin'
- ❌ `permissions` é undefined
- ❌ Há outro PermissionGuard envolvendo

---

## 🧪 **TESTE RÁPIDO:**

### **Cole no console:**
```javascript
// Ver permissões carregadas
console.log('Permissões:', window.__PERMISSIONS__);
```

### **Ou:**
```javascript
// Forçar bypass (temporário)
localStorage.setItem('debug_bypass_permissions', 'true');
location.reload();
```

---

## 📋 **CHECKLIST DE DEBUG:**

```
□ Console aberto (F12)
□ Ir em /configuracoes/usuarios
□ Procurar log: [PermissionGuard] 🔍
□ Ver userRole: deve ser 'superadmin'
□ Ver accessLevel: deve ser 0
□ Ver requiredRole: deve ser 'admin'
□ Ver resultado: deve ser ✅ ACESSO CONCEDIDO
```

**Se aparecer 🚫 ACESSO NEGADO:**
- Copie o log completo
- Me envie para analisar
- Vou corrigir a lógica específica

---

## 🎯 **AÇÕES IMEDIATAS:**

### **1. Hard Refresh:**
```
Ctrl + Shift + R
```
**Por quê:** Limpar cache de componentes

### **2. Ver Console:**
```
F12 → Console → Procurar [PermissionGuard]
```

### **3. Enviar Logs:**
```
Copiar todos os logs do PermissionGuard
Enviar para análise
```

---

## ⚡ **WORKAROUND TEMPORÁRIO:**

Se precisar acessar AGORA, edite temporariamente:

```typescript
// src/core/modules/users/pages/UserManagementPage.tsx
// LINHA 357

// ANTES:
<PermissionGuard requiredRole="admin">

// DEPOIS (temporário):
<PermissionGuard requiredLevel={1}>  // Nível 1 ou menor
```

**Ou simplesmente remova:**
```typescript
// Comentar temporariamente
// <PermissionGuard requiredRole="admin">
  <div className="...">
    ...
  </div>
// </PermissionGuard>
```

---

## 🎯 **PRÓXIMO PASSO:**

1. ✅ **Hard refresh** (Ctrl+Shift+R)
2. ✅ **Ir em** `/configuracoes/usuarios`
3. ✅ **Abrir console** (F12)
4. ✅ **Ver logs** do PermissionGuard
5. ✅ **Copiar e me enviar** os logs

Com os logs, vou identificar o problema exato!

---

**Status:** 🔧 **DEBUG MODE ATIVO**  
**Logs:** ✅ Adicionados  
**Próximo passo:** Ver console e enviar logs

