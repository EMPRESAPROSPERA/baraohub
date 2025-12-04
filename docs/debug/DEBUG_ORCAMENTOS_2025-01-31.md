# 🔍 DEBUG - Orçamentos Não Aparecendo

**Data:** 2025-01-31  
**Status:** 🔍 DEBUGGING

---

## ✅ CORREÇÕES APLICADAS

1. ✅ Migração aplicada - todos os orçamentos têm `hub_company_id`
2. ✅ Política RLS atualizada - usa `core_is_superadmin()`
3. ✅ Código ajustado - superadmin não filtra por empresa
4. ✅ Query simplificada - busca sem join primeiro, depois busca itens separadamente
5. ✅ Logs detalhados adicionados

---

## 🔍 PRÓXIMOS PASSOS PARA DEBUG

**Abra o Console do Navegador (F12) e verifique:**

1. **Logs de busca:**
   ```
   [WoodQuotationModule] 🔍 Buscando orçamentos de MADEIRAS para empresa: ...
   [WoodQuotationModule] 👤 Usuário é superadmin? true/false
   [WoodQuotationModule] 📋 Dados completos: { userCompany, userRole, isAdmin }
   ```

2. **Logs de filtro:**
   - Se aparecer `🔒 Aplicando filtro de empresa` → usuário normal
   - Se aparecer `🔓 Superadmin ou sem empresa` → superadmin ou sem empresa

3. **Logs de resultado:**
   ```
   [WoodQuotationModule] 📊 Resultado da query (sem join): { dataLength, error, ... }
   [WoodQuotationModule] 📦 Itens encontrados: ...
   [WoodQuotationModule] ✅ Orçamentos encontrados: ...
   ```

---

## 🎯 POSSÍVEIS PROBLEMAS

### 1. userRole não está sendo detectado como 'superadmin'
- **Sintoma:** Log mostra `userRole: undefined` ou diferente de 'superadmin'
- **Solução:** Verificar se `useCompanyScope` está retornando o role corretamente

### 2. userCompany está null
- **Sintoma:** Log mostra `userCompany: null`
- **Solução:** Verificar se o hook `useCompanyScope` está carregando corretamente

### 3. Query está falhando silenciosamente
- **Sintoma:** Log mostra `hasError: true` ou `error: ...`
- **Solução:** Verificar mensagem de erro específica

### 4. RLS está bloqueando mesmo para superadmin
- **Sintoma:** Query retorna vazio mesmo sendo superadmin
- **Solução:** Verificar se `core_is_superadmin()` está funcionando

---

## 📋 CHECKLIST DE DEBUG

- [ ] Abrir Console do Navegador (F12)
- [ ] Recarregar a página
- [ ] Verificar logs `[WoodQuotationModule]`
- [ ] Copiar todos os logs e enviar
- [ ] Verificar se há erros em vermelho

---

**Ação Necessária:** Verificar console do navegador e informar o que aparece nos logs

