# 🧪 **QA MÍDIA WHATSAPP - GUIA RÁPIDO**

## 🚀 **ACESSO RÁPIDO**

### **URLs de Teste**

- **Debug Page**: `/debug/media`
- **WhatsApp Live**: `/comercial/atendimento-live`
- **Login**: `/login`

### **Arquivos de QA**

- 📊 **Script Completo**: `TestScript.md` (45 testes)
- 📋 **Template Report**: `QA_Report_Template.md`
- 🧪 **Debug Tool**: `DebugMedia.tsx` (página interativa)

---

## ⚡ **TESTE RÁPIDO (5 MIN)**

### **1. Debug Tool**

```
1. Ir para /debug/media
2. Testar URL: https://picsum.photos/400/300.jpg
3. Clicar: HEAD Request → Fetch BLOB → Verificar preview
4. ✅ Sucesso: Status 200, object URL gerada, imagem exibe
```

### **2. Receber Mídia**

```
1. Ir para /comercial/atendimento-live
2. Abrir conversa com imagem existente
3. ✅ Sucesso: Preview carrega automaticamente
4. Clicar na imagem → Modal abre
5. ✅ Sucesso: Imagem exibe em tela cheia
```

### **3. Enviar Mídia**

```
1. Na mesma conversa
2. Upload de imagem .jpg (< 16MB)
3. ✅ Sucesso: Toast de sucesso + mensagem aparece
4. Upload de áudio .ogg
5. ✅ Sucesso: Player de áudio funcional
```

---

## 🚨 **CHECKLIST CRÍTICO**

### **❌ BLOQUEADORES**

- [ ] Debug page não carrega
- [ ] Imagens não exibem (erro 403/404)
- [ ] Áudios não tocam
- [ ] Upload falha sempre
- [ ] Console cheio de erros

### **⚠️ WARNINGS**

- [ ] Performance > 5s para carregar
- [ ] Memory leaks (object URLs não revogadas)
- [ ] CORS errors no Network
- [ ] Headers faltando (Range, cache=no-store)

### **✅ SUCESSOS ESPERADOS**

- [ ] Players HTML5 funcionais
- [ ] Network requests com headers corretos
- [ ] Toast success apenas em HTTP 200
- [ ] Object URLs limpas no unmount
- [ ] Error states com retry buttons

---

## 🔧 **DEBUGGING TOOLS**

### **Console Commands**

```javascript
// Verificar object URLs ativas
document.querySelectorAll('img, video, audio').length

// Monitor requests de mídia
console.log('Verificando requests...');

// Limpar console
console.clear();
```

### **Network Tab (F12)**

```
Verificar:
✅ Range: bytes=0-
✅ cache: no-store  
✅ Accept: image/* ou audio/*
✅ Status: 200/206 (sucesso) ou 403 (esperado para cifrada)
```

### **URLs de Teste**

```
# Imagem pública
https://picsum.photos/400/300.jpg

# Teste de erro
https://httpstat.us/500

# Áudio (se disponível)
https://sample-music.netlify.app/mp3/Canon.mp3
```

---

## 📊 **RELATÓRIO FINAL**

### **Template Rápido**

```markdown
## 🎯 RESULTADO QA MÍDIA
**Data**: [HOJE]
**Testador**: [SEU NOME]

✅ **DEBUG TOOL**: OK/FAIL
✅ **RECEBER MÍDIA**: OK/FAIL  
✅ **ENVIAR MÍDIA**: OK/FAIL
✅ **NETWORK**: OK/FAIL
✅ **PERFORMANCE**: OK/FAIL

❌ **PROBLEMAS**:
1. [Problema 1]
2. [Problema 2]

🎯 **DECISÃO**: APROVADO/REPROVADO
```

---

## 🎯 **CRITÉRIOS MÍNIMOS**

### **PARA APROVAR**

- [x] Debug page funciona
- [x] Imagens carregam e exibem
- [x] Áudios tocam com controles
- [x] Upload de jpg/png/ogg funciona
- [x] Toasts corretos (success só em 200)
- [x] Sem errors críticos no console
- [x] Headers de network apropriados

### **PODE REPROVAR SE**

- [ ] > 3 issues críticos
- [ ] Funcionalidade central não funciona
- [ ] Memory leaks severos
- [ ] Performance inaceitável (> 10s)
- [ ] CORS errors impedem uso

---

## 🚀 **NEXT STEPS APÓS QA**

### **SE APROVADO** ✅

1. Completar relatório detalhado
2. Documentar issues menores conhecidos
3. Aprovar para produção
4. Monitor pós-deploy

### **SE REPROVADO** ❌

1. Listar issues críticos  
2. Priorizar correções
3. Re-agendar QA após fixes
4. Validar correções

---

## 📞 **CONTATOS**

**Dúvidas Técnicas**: [DEV LEAD]  
**Questões de QA**: [QA LEAD]  
**Urgências**: [PRODUCT OWNER]

---

**🎯 OBJETIVO**: Garantir que mídia WhatsApp funcione 100% antes do deploy.  
**⏱️ TEMPO ESTIMADO**: 30-45 min para QA completo.  
**🔄 STATUS**: Aguardando execução QA.

---

### 🏁 **FINALIZE COM**

Após completar os testes, preencher `QA_Report_Template.md` e enviar para aprovação final.

**Boa sorte com os testes!** 🧪✨
