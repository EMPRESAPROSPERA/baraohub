# 🚨 Solução Rápida - MCP Barão

## ❌ O Problema

Você está tendo erros ao usar o MCP porque:

1. **2 projetos NÃO EXISTEM** (foram deletados ou Project Ref errado)
2. **2 projetos têm TOKENS INVÁLIDOS** (expirados)
3. **Pacote MCP com erro de dependências** (cache corrompido)

---

## ✅ Solução em 3 Passos

### 🔥 PASSO 1: Limpar Cache (IMPORTANTE!)

```powershell
.\CORRIGIR_MCP.ps1
# Escolha opção 1
```

**OU manualmente:**
```powershell
npm cache clean --force
Remove-Item -Recurse -Force "$env:LOCALAPPDATA\npm-cache\_npx"
```

---

### 🔑 PASSO 2: Gerar Novos Tokens

#### Para Barão Hub (Principal):
1. Abra: https://supabase.com/dashboard/project/soaajmlthzewgdqlcwuj/settings/api
2. Clique em **"Generate new token"** ou copie o **"service_role"** key
3. Copie o token

#### Para MP Consórcio:
1. Abra: https://supabase.com/dashboard/project/apuamoerskotzllteudx/settings/api
2. Clique em **"Generate new token"** ou copie o **"service_role"** key
3. Copie o token

---

### 📝 PASSO 3: Atualizar Configuração

Edite: `C:\Users\Gabriel Cazula\.cursor\mcp.json`

**Remova** estas linhas (projetos que não existem):
- `supabase-connect`
- `supabase-mercadoLivre`

**Configure** apenas os projetos válidos:

```json
{
  "mcpServers": {
    "supabase-barao-hub": {
      "command": "cmd",
      "args": [
        "/c",
        "npx",
        "-y",
        "@supabase/mcp-server-supabase@latest",
        "--project-ref=soaajmlthzewgdqlcwuj"
      ],
      "env": {
        "SUPABASE_ACCESS_TOKEN": "COLE_O_NOVO_TOKEN_AQUI"
      }
    },
    "supabase-mpConsorcio": {
      "command": "cmd",
      "args": [
        "/c",
        "npx",
        "-y",
        "@supabase/mcp-server-supabase@latest",
        "--project-ref=apuamoerskotzllteudx"
      ],
      "env": {
        "SUPABASE_ACCESS_TOKEN": "COLE_O_NOVO_TOKEN_AQUI"
      }
    }
  }
}
```

---

### 🔄 PASSO 4: Reiniciar

1. Salve o arquivo `mcp.json`
2. **Feche completamente o Cursor**
3. Abra o Cursor novamente
4. Teste o MCP

---

## 🧪 Testar se Funcionou

Execute:
```powershell
.\TESTE_MCP_COMPLETO.ps1
```

Você deve ver:
```
✓ OK supabase-barao-hub
✓ OK supabase-mpConsorcio
```

---

## 🤖 Modo Automático

Se preferir fazer tudo automaticamente:

```powershell
.\CORRIGIR_MCP.ps1
```

Siga o assistente interativo:
1. Primeiro: Opção 1 (Limpar cache)
2. Depois: Opção 2 (Testar e atualizar token)
3. Por fim: Opção 4 (Remover projetos inexistentes)

---

## 📊 Resultado dos Testes Atuais

```
❌ supabase-connect      → Projeto não existe
❌ supabase-barao-hub    → Token inválido (401)
❌ supabase-mpConsorcio  → Token inválido (401)
❌ supabase-mercadoLivre → Projeto não existe
```

**Após correção, deve ficar:**
```
✅ supabase-barao-hub    → OK
✅ supabase-mpConsorcio  → OK
```

---

## 🆘 Ainda com Problemas?

Se após seguir os passos ainda tiver erro:

1. Verifique se copiou o token completo (sem espaços)
2. Tente usar o **service_role** key ao invés do access token
3. Verifique se o projeto está ativo no Supabase Dashboard
4. Tente limpar o cache do navegador também
5. Execute: `npx clear-npx-cache`

---

## 📞 Links Rápidos

- [Dashboard Barão Hub](https://supabase.com/dashboard/project/soaajmlthzewgdqlcwuj)
- [API Keys Barão Hub](https://supabase.com/dashboard/project/soaajmlthzewgdqlcwuj/settings/api)
- [Dashboard MP Consórcio](https://supabase.com/dashboard/project/apuamoerskotzllteudx)
- [API Keys MP Consórcio](https://supabase.com/dashboard/project/apuamoerskotzllteudx/settings/api)

---

**🎯 Tempo estimado:** 5 minutos  
**✨ Dificuldade:** Fácil


