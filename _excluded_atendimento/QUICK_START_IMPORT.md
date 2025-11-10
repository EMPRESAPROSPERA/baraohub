# 🚀 Guia Rápido - Importação de Contatos WhatsApp

## ⚡ Início Rápido

### Passo 1: Configurar N8N
1. Ir em **Configurações → Integrações**
2. Configurar **N8N Webhook**
3. Inserir URL do webhook
4. Salvar

### Passo 2: Criar Instância
1. Ir em **Atendimento → Configurar WhatsApp**
2. Clicar em **"Novo Setup"**
3. Preencher nome da instância
4. Escolher escopo (Global/Empresa/Grupo)
5. Criar

### Passo 3: Conectar WhatsApp
1. Escanear QR Code com WhatsApp
2. Aguardar confirmação "✅ Conectado!"
3. Sistema avança automaticamente

### Passo 4: Importar Contatos
1. Clicar em **"Importar Contatos"**
2. **Observar progresso em tempo real**:
   - Barra de progresso atualiza a cada 2-3 segundos
   - "127 de 961 contatos processados (13%)"
3. Aguardar conclusão

---

## 📊 Durante a Importação

### O Que Você Verá

```
Importando contatos...                    47%
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
450 de 961 contatos processados
```

### Tempo Estimado

| Quantidade | Tempo Aproximado |
|------------|------------------|
| 100 | 1-2 segundos |
| 500 | 3-5 segundos |
| 1.000 | 5-10 segundos |
| 5.000 | 25-40 segundos |
| 10.000 | 50-80 segundos |

---

## 💡 Após a Importação

### Visualização de Contatos

Você verá todos os contatos com:
- **Total**: `961 total`
- **Ativos**: `299 ativos` (verde)
- **Inativos**: `662 inativos` (laranja)

### Contatos Inativos

Se houver contatos inativos, você verá um **alerta laranja**:

```
⚠️ 662 contatos foram marcados como inativos

Isso pode ter acontecido porque o N8N retornou apenas 
uma parte dos contatos durante a última importação.
Os contatos não foram deletados, apenas ocultados.

[Reativar Contatos]
```

**Solução**: Clique em **"Reativar Contatos"** para restaurar todos.

---

## 🔧 Funcionalidades Avançadas

### Reimportar Contatos

Se precisar atualizar a lista de contatos:
1. Clicar em **"Reimportar Contatos"**
2. Sistema irá:
   - ✅ Atualizar contatos existentes
   - ✅ Adicionar novos contatos
   - ✅ Reativar contatos que estavam inativos
   - ⚠️ **NÃO** deletar outros contatos se receber < 500

### Filtros e Busca

- **Buscar**: Digite nome ou número do contato
- **Tipo**: Individual, Grupo ou Todos
- **Status**: Ativos, Inativos ou Todos

### Detalhes do Contato

Clique em qualquer contato para ver:
- Nome e número completos
- Foto de perfil
- Histórico de mudanças
- Data da última atividade

---

## ⚠️ Problemas Comuns

### 1. "Só 299 contatos, tinha 961"
**Causa**: Contatos marcados como inativos  
**Solução**: Clicar em "Reativar Contatos"

### 2. "Importação muito lenta"
**Causa**: Migration 015 não aplicada  
**Solução**: Verificar se campos de progresso existem (ver validação acima)

### 3. "Progresso não atualiza"
**Causa**: Realtime não conectado  
**Solução**: 
- Verificar console do navegador
- Refresh da página
- Verificar status do Supabase Realtime

### 4. "Erro ao importar"
**Causa**: N8N offline ou URL incorreta  
**Solução**:
- Verificar se N8N está rodando
- Testar webhook URL
- Verificar logs de erro (copyable)

---

## 🎯 Dicas de Performance

### Para Grandes Quantidades (10k+)

1. **Não interrompa** a importação
2. **Aguarde** conclusão (progresso mostra estimativa)
3. **Use filtros** para encontrar contatos específicos
4. **Evite** reimportar imediatamente após sucesso

### Monitoramento

Ver progresso em tempo real:
- Barra de progresso na UI
- Logs do console (a cada batch)
- Dados salvos no banco a cada batch

---

## 📚 Documentação Relacionada

- [README Database](./database/README.md)
- [Performance Optimizations](./database/PERFORMANCE_OPTIMIZATIONS.md)
- [Changelog](./database/CHANGELOG.md)
- [Technical Summary](./database/TECHNICAL_SUMMARY.md)

---

## ✅ Checklist de Sucesso

Após importação bem-sucedida, você deve ter:

- ✅ Todos os contatos exibidos na UI
- ✅ Contador mostra total correto
- ✅ Progresso chegou a 100%
- ✅ Status da etapa marcado como "completed"
- ✅ Contatos pesquisáveis
- ✅ Detalhes do contato acessíveis

---

**Pronto para usar!** 🎉

