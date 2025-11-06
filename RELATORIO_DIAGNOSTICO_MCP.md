# Relatório de Diagnóstico MCP - Barão Uni Nexus

**Data:** 04/11/2025  
**Status:** ❌ TODOS OS SERVIDORES COM PROBLEMAS

---

## 📊 Resumo Executivo

✅ **NPX:** Funcionando corretamente (v10.9.2)  
❌ **Servidores MCP:** 0/4 funcionando  
❌ **Pacote MCP:** Erro de dependências

---

## 🔍 Problemas Identificados

### 1️⃣ supabase-connect

- **Project Ref:** `yrnppwfdzrnllifjfiau`
- **Status:** ❌ PROJETO NÃO EXISTE
- **Erro:** `O nome remoto não pôde ser resolvido: 'yrnppwfdzrnllifjfiau.supabase.co'`
- **Causa:** Projeto foi deletado ou o Project Ref está incorreto

### 2️⃣ supabase-barao-hub ⚠️ (PRINCIPAL - BARÃO MÓVEIS)

- **Project Ref:** `soaajmlthzewgdqlcwuj`
- **Status:** ❌ TOKEN INVÁLIDO
- **Erro:** `(401) Não Autorizado`
- **Causa:** Token de acesso expirado ou inválido
- **Token atual:** `sbp_3fc8a969cb19a551fd9cf416bb9368990ffcc0d1`

### 3️⃣ supabase-mpConsorcio

- **Project Ref:** `apuamoerskotzllteudx`
- **Status:** ❌ TOKEN INVÁLIDO
- **Erro:** `(401) Não Autorizado`
- **Causa:** Token de acesso expirado ou inválido
- **Token atual:** `sbp_4892be71a8c1ff17158f6ff8dab95d66ab30aadc`

### 4️⃣ supabase-mercadoLivre

- **Project Ref:** `edoybkwugcivechwcuhl`
- **Status:** ❌ PROJETO NÃO EXISTE
- **Erro:** `O nome remoto não pôde ser resolvido: 'edoybkwugcivechwcuhl.supabase.co'`
- **Causa:** Projeto foi deletado ou o Project Ref está incorreto

### 5️⃣ Pacote @supabase/mcp-server-supabase

- **Status:** ❌ ERRO DE DEPENDÊNCIAS
- **Erro:** `ERR_MODULE_NOT_FOUND: Cannot find module '...stdio.js'`
- **Causa:** Versão do pacote com problemas ou cache corrompido do NPX

---

## 🔧 Soluções Recomendadas

### 🎯 PRIORIDADE 1: Corrigir Barão Hub (Principal)

#### Opção A: Regenerar Token de Acesso

1. Acesse: <https://supabase.com/dashboard/project/soaajmlthzewgdqlcwuj/settings/api>
2. Na seção "Access Tokens", clique em "Generate new token"
3. Copie o novo token
4. Substitua no arquivo `C:\Users\Gabriel Cazula\.cursor\mcp.json`

#### Opção B: Usar Service Role Key (Mais Permissões)

1. Acesse: <https://supabase.com/dashboard/project/soaajmlthzewgdqlcwuj/settings/api>
2. Copie o "service_role" key (secret)
3. Use no lugar do access token (mais permissões)

### 🎯 PRIORIDADE 2: Limpar Cache do NPX

```powershell
# Limpar cache do NPX
npm cache clean --force
npx clear-npx-cache

# Ou manualmente
Remove-Item -Recurse -Force "$env:LOCALAPPDATA\npm-cache\_npx"
```

### 🎯 PRIORIDADE 3: Corrigir/Remover Projetos Inexistentes

#### Para supabase-connect e supabase-mercadoLivre

1. Verifique se os projetos existem no dashboard do Supabase
2. Se não existem, remova da configuração MCP
3. Se existem, corrija o Project Ref

---

## 📝 Configuração MCP Corrigida (Template)

Após obter os novos tokens, use esta configuração:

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
        "SUPABASE_ACCESS_TOKEN": "SEU_NOVO_TOKEN_AQUI"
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
        "SUPABASE_ACCESS_TOKEN": "SEU_NOVO_TOKEN_AQUI"
      }
    }
  }
}
```

---

## ✅ Checklist de Correção

### Para Barão Hub (Principal)

- [ ] Acessar dashboard do Supabase
- [ ] Gerar novo Access Token
- [ ] Atualizar mcp.json com novo token
- [ ] Limpar cache do NPX
- [ ] Reiniciar Cursor
- [ ] Testar conexão novamente

### Para Outros Projetos

- [ ] Verificar se projetos existem no Supabase
- [ ] Corrigir Project Refs se necessário
- [ ] Gerar novos tokens para projetos válidos
- [ ] Remover projetos inexistentes da config

---

## 🚀 Comandos Rápidos de Teste

### Testar conexão após correções

```powershell
# Testar Barão Hub
$env:SUPABASE_ACCESS_TOKEN="SEU_NOVO_TOKEN"
npx -y @supabase/mcp-server-supabase@latest --project-ref=soaajmlthzewgdqlcwuj
```

### Verificar conectividade básica

```powershell
# Teste HTTP direto
$headers = @{
    "apikey" = "SEU_TOKEN"
    "Authorization" = "Bearer SEU_TOKEN"
}
Invoke-WebRequest -Uri "https://soaajmlthzewgdqlcwuj.supabase.co/rest/v1/" -Headers $headers
```

---

## 📞 Links Úteis

### Supabase Dashboard

- **Barão Hub:** <https://supabase.com/dashboard/project/soaajmlthzewgdqlcwuj>
- **MP Consórcio:** <https://supabase.com/dashboard/project/apuamoerskotzllteudx>

### Documentação

- [Supabase MCP Server](https://github.com/supabase/mcp-server-supabase)
- [MCP Protocol](https://modelcontextprotocol.io/)

---

## ⏭️ Próximos Passos

1. **AGORA:** Regenerar tokens no Supabase Dashboard
2. **DEPOIS:** Atualizar mcp.json com novos tokens
3. **POR FIM:** Limpar cache do NPX e reiniciar Cursor
4. **TESTAR:** Executar script de teste novamente

---

**Nota:** O problema principal é com os tokens expirados/inválidos. Após regenerá-los, tudo deve funcionar normalmente! 🎯

