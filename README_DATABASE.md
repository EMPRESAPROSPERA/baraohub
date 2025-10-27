# 🗄️ README - Estrutura de Banco de Dados

**LEIA ANTES DE MODIFICAR O BANCO!**

---

## ⚠️ **SISTEMAS EM COEXISTÊNCIA:**

Atualmente temos **DOIS sistemas de empresas/usuários**:

### **✅ SISTEMA NOVO (USE ESTE!):**
```
core_hub_companies    → Empresas
core_profiles         → Usuários  
core_user_roles       → Roles
```

### **⚠️ SISTEMA ANTIGO (NÃO USE!):**
```
companies    → DEPRECATED (mantido por FKs)
profiles     → DEPRECATED (mantido por FKs)
user_roles   → DEPRECATED (mantido por FKs)
```

---

## 📖 **DOCUMENTAÇÃO COMPLETA:**

**Ver arquivo:** [`DATABASE_SYSTEMS.md`](./DATABASE_SYSTEMS.md)

---

## 🔍 **BUSCA RÁPIDA:**

### **Como saber qual sistema usar?**

**No código TypeScript:**
```bash
# Buscar usos do sistema ANTIGO (para corrigir):
grep -r "\.from(\"companies\")" src/
grep -r "\.from(\"profiles\")" src/
```

**No banco SQL:**
```sql
-- Ver comentários das tabelas:
SELECT 
  table_name,
  obj_description((table_schema||'.'||table_name)::regclass)
FROM information_schema.tables
WHERE table_name IN ('companies', 'core_hub_companies')
ORDER BY table_name;
```

---

## ✅ **MIGRAÇÃO JÁ REALIZADA:**

- [x] Empresas copiadas de `companies` → `core_hub_companies`
- [x] **MESMOS IDs mantidos** (FKs continuam funcionando)
- [x] Código atualizado para usar sistema novo
- [x] Tabelas antigas documentadas como DEPRECATED
- [ ] Migração de FKs (futuro)
- [ ] Remoção de tabelas antigas (futuro)

---

**Criado:** 2025-10-27  
**Status:** ✅ Migração parcial concluída

