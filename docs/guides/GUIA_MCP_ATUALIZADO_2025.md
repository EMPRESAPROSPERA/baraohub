# 🎯 Guia MCP Atualizado 2025 - Supabase + Cursor

**Data:** 04/11/2025  
**Baseado em:** [Documentação Oficial Supabase MCP](https://supabase.com/docs/guides/getting-started/mcp)

---

## 🚨 MUDANÇA IMPORTANTE!

A Supabase **MUDOU COMPLETAMENTE** a forma de configurar o MCP em 2025!

### ❌ **Forma Antiga (Não use mais):**
```json
{
  "mcpServers": {
    "supabase": {
      "command": "cmd",
      "args": ["/c", "npx", "-y", "@supabase/mcp-server-supabase@latest"],
      "env": {
        "SUPABASE_ACCESS_TOKEN": "sbp_xxxxx"
      }
    }
  }
}
```

### ✅ **Forma Nova (Use esta!):**
```json
{
  "mcpServers": {
    "supabase": {
      "url": "https://mcp.supabase.com/mcp"
    }
  }
}
```

---

## 🎉 **Vantagens da Nova Forma:**

1. ✅ **Sem tokens manuais** - Não precisa mais copiar/colar tokens
2. ✅ **Autenticação OAuth** - Login seguro via navegador
3. ✅ **Sem NPX** - Não usa pacotes locais (sem erros de cache!)
4. ✅ **Servidor remoto** - Hospedado pela Supabase
5. ✅ **Múltiplos projetos** - Acesso automático a todos os seus projetos
6. ✅ **Atualização automática** - Sempre a versão mais recente

---

## 🚀 **Configuração Rápida (3 Passos)**

### **Passo 1: Atualizar Configuração**

Execute o script:
```powershell
.\ATUALIZAR_MCP_NOVA_VERSAO.ps1
```

Ou edite manualmente `C:\Users\Gabriel Cazula\.cursor\mcp.json`:

```json
{
  "mcpServers": {
    "supabase": {
      "url": "https://mcp.supabase.com/mcp"
    }
  }
}
```

### **Passo 2: Reiniciar Cursor**

1. Feche **completamente** o Cursor (não só a janela)
2. Abra o Cursor novamente

### **Passo 3: Autenticar**

1. O Cursor vai detectar a nova configuração MCP
2. Uma janela do navegador vai abrir automaticamente
3. Faça login na sua conta Supabase
4. Autorize o acesso aos seus projetos/organizações
5. Pronto! ✅

---

## 📝 **Opções de Configuração**

### **Opção 1: Todos os Projetos (Recomendado)**

Acesso a todos os seus projetos Supabase:

```json
{
  "mcpServers": {
    "supabase": {
      "url": "https://mcp.supabase.com/mcp"
    }
  }
}
```

### **Opção 2: Apenas Barão Hub**

Limitar acesso apenas ao projeto Barão:

```json
{
  "mcpServers": {
    "supabase-barao-hub": {
      "url": "https://mcp.supabase.com/mcp?project_ref=soaajmlthzewgdqlcwuj"
    }
  }
}
```

### **Opção 3: Múltiplos Projetos Específicos**

Barão Hub + MP Consórcio:

```json
{
  "mcpServers": {
    "supabase-barao-hub": {
      "url": "https://mcp.supabase.com/mcp?project_ref=soaajmlthzewgdqlcwuj"
    },
    "supabase-mpConsorcio": {
      "url": "https://mcp.supabase.com/mcp?project_ref=apuamoerskotzllteudx"
    }
  }
}
```

### **Opção 4: Modo Read-Only (Segurança Extra)**

Para apenas leitura (mais seguro):

```json
{
  "mcpServers": {
    "supabase": {
      "url": "https://mcp.supabase.com/mcp?readonly=true"
    }
  }
}
```

---

## 🔐 **Recursos de Segurança**

A nova configuração inclui várias melhorias de segurança:

### **Dynamic Client Registration**
- Autenticação OAuth2 padrão
- Sem tokens expostos no código
- Renovação automática de tokens

### **Scoped Access**
- Controle fino de permissões
- Limite por projeto
- Modo read-only disponível

### **Best Practices (Recomendações)**

Segundo a [documentação oficial](https://supabase.com/docs/guides/getting-started/mcp):

1. ⚠️ **Nunca conecte a produção** - Use apenas em desenvolvimento
2. 🔒 **Use read-only mode** - Se precisar conectar a dados reais
3. 🎯 **Scope por projeto** - Limite acesso ao projeto necessário
4. 🌿 **Use branching** - Crie branches de desenvolvimento no Supabase
5. 👥 **Não compartilhe com usuários finais** - Apenas para desenvolvedores

---

## 🧪 **Testar se Está Funcionando**

Após configurar, teste no Cursor:

1. Abra o Cursor
2. No chat do Cursor (Composer), pergunte:
   ```
   Liste as tabelas do meu banco de dados Supabase
   ```
3. O Cursor deve:
   - Detectar o MCP do Supabase
   - Conectar ao seu projeto
   - Listar as tabelas

---

## 🆘 **Solução de Problemas**

### **Problema: Janela do navegador não abre**

**Solução:**
1. Feche completamente o Cursor
2. Limpe o cache: `%APPDATA%\Cursor`
3. Abra o Cursor novamente

### **Problema: Erro de autenticação**

**Solução:**
1. Verifique se está logado no Supabase Dashboard
2. Tente fazer logout e login novamente
3. Verifique se a organização tem permissões corretas

### **Problema: Não encontra o projeto**

**Solução:**
1. Verifique se o `project_ref` está correto
2. Confirme que você tem acesso ao projeto no Dashboard
3. Tente usar a configuração sem `project_ref` (todos os projetos)

---

## 📊 **Comparação: Antes vs Agora**

| Aspecto | Forma Antiga | Forma Nova |
|---------|--------------|------------|
| **Tokens** | Manual (PAT) | Automático (OAuth) |
| **Instalação** | NPX local | Servidor remoto |
| **Cache** | Problemas frequentes | Sem problemas |
| **Atualização** | Manual | Automática |
| **Segurança** | Token exposto | OAuth seguro |
| **Complexidade** | Alta | Baixa |

---

## 🎓 **Comandos Úteis no Cursor**

Após conectar o MCP, você pode pedir ao Cursor:

```
- "Liste todas as tabelas do banco"
- "Mostre a estrutura da tabela usuarios"
- "Execute um SELECT * FROM empresas LIMIT 10"
- "Crie uma nova migração para adicionar coluna X"
- "Mostre as policies RLS da tabela Y"
- "Qual é o schema atual do banco?"
```

---

## 📚 **Links Úteis**

- [Documentação Oficial MCP Supabase](https://supabase.com/docs/guides/getting-started/mcp)
- [Blog Post: Supabase MCP Server](https://supabase.com/blog/mcp-server)
- [Model Context Protocol](https://modelcontextprotocol.io/)
- [Cursor MCP Documentation](https://docs.cursor.com/advanced/model-context-protocol)

---

## ✅ **Checklist Final**

- [ ] Backup do mcp.json antigo criado
- [ ] Nova configuração aplicada
- [ ] Cursor reiniciado completamente
- [ ] Autenticação OAuth concluída no navegador
- [ ] Teste básico realizado (listar tabelas)
- [ ] MCP funcionando corretamente ✨

---

**🎯 Tempo estimado:** 2 minutos  
**✨ Dificuldade:** Muito Fácil (mais simples que antes!)  
**🔄 Última atualização:** Novembro 2025


