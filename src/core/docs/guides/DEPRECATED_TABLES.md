# ⚠️ TABELAS DEPRECATED - NÃO USAR!

**Se você está vendo `.from("companies")` ou `.from("profiles")` no código:**

## ❌ **NÃO USE:**
```typescript
.from("companies")    // Sistema antigo!
.from("profiles")     // Sistema antigo!
.from("user_roles")   // Sistema antigo!
```

## ✅ **USE:**
```typescript
.from("core_hub_companies")  // Sistema novo multi-tenant
.from("core_profiles")       // Sistema novo de usuários
// Role vem direto de core_profiles.role (enum)
```

---

## 📖 **DOCUMENTAÇÃO COMPLETA:**
Ver: [`DATABASE_SYSTEMS.md`](../DATABASE_SYSTEMS.md)

---

**Por que mantemos as antigas?**
~40 tabelas ainda têm foreign keys apontando para `companies.id`.
Quando migrarmos todas as FKs, deletaremos as antigas.

**Data de migração:** 2025-10-27  
**IDs mantidos:** ✅ Sim (f7e8d9c0... continua igual)

