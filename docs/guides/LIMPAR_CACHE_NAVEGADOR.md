# 🧹 Guia: Limpar Cache do Navegador Completamente

## Problema
Após reorganização do `/src/core/`, textos aparecem com caracteres corrompidos:
- "M�dulos" em vez de "Módulos"
- "configura��es" em vez de "configurações"
- "permiss�es" em vez de "permissões"

## Causa
**Cache do navegador** está servindo a versão antiga dos arquivos que foram corrompidos durante a movimentação e depois corrigidos.

---

## ✅ Solução Definitiva

### Método 1: Hard Refresh Completo (Recomendado)

#### Edge / Chrome:
1. Abra DevTools (`F12`)
2. **Clique com botão DIREITO** no ícone ⟳ (Recarregar)
3. Selecione **"Limpar cache e recarregar por completo"** ou **"Empty Cache and Hard Reload"**

### Método 2: Limpar Tudo Manualmente

#### Edge / Chrome:
1. Pressione `Ctrl + Shift + Delete`
2. Período: **"Todo o período"** ou **"Última hora"**
3. Marque:
   - ✅ Cookies e outros dados do site
   - ✅ Imagens e arquivos em cache
   - ✅ Dados de site hospedados
4. Clique em **"Limpar dados"**
5. **FECHE TODAS as abas** do localhost:8080
6. Abra uma **NOVA aba** e acesse: `http://localhost:8080`

### Método 3: Modo Anônimo (Temporário)

1. Pressione `Ctrl + Shift + N` (Edge/Chrome)
2. Acesse `http://localhost:8080`
3. Se aparecer correto, o problema é cache

---

## 🎯 Como Verificar se Funcionou

Após limpar o cache, você DEVE ver:

✅ **"Gerenciamento de Módulos"** (não "M�dulos")  
✅ **"Gestão de Usuários e Permissões"** (não "Gest�o")  
✅ **"Configurações"** (não "Configura��es")  

---

## 🔍 Debug Adicional

### Verifique no Console:

```javascript
// Abra console do navegador (F12) e digite:
performance.getEntriesByType("navigation")[0].type
```

- Se retornar **"navigate"** = Página carregada normalmente (pode ter cache)
- Se retornar **"reload"** = Hard refresh funcionou

### Verifique os Arquivos Carregados:

1. DevTools (`F12`)
2. Aba **"Network"** (Rede)
3. Recarregue (`Ctrl + F5`)
4. Procure por arquivos `.tsx`
5. Verifique coluna **"Size"**:
   - Se mostrar **(from memory cache)** ou **(from disk cache)** = Cache ativo
   - Se mostrar tamanho em KB = Arquivo carregado do servidor

---

## ⚡ Atalhos Úteis

| Ação | Atalho |
|------|--------|
| Hard Refresh | `Ctrl + F5` ou `Ctrl + Shift + R` |
| Limpar Cache | `Ctrl + Shift + Delete` |
| DevTools | `F12` |
| Modo Anônimo | `Ctrl + Shift + N` |
| Fechar aba | `Ctrl + W` |

---

## 🎯 Próximo Passo

**AGORA**: Execute o Método 1 ou 2 acima e recarregue a página!

Os arquivos no servidor estão corretos (verificamos). O problema é **100% cache do navegador**.

---

✅ **Status dos arquivos**: Todos corretos (UTF-8)  
⚠️ **Status do navegador**: Cache desatualizado  
🎯 **Solução**: Hard refresh ou limpar cache

