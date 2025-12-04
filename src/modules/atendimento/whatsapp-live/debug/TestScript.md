# 🧪 **SCRIPT DE TESTES QA - MÍDIA WHATSAPP**

## 📋 **PRÉ-REQUISITOS**

### **Ambiente**

- [ ] Browser: Chrome/Edge atualizado
- [ ] DevTools aberto (F12)
- [ ] Network tab visível
- [ ] Console tab visível
- [ ] Aplicação rodando local ou produção

### **Acesso**

- [ ] Login feito na aplicação
- [ ] Acesso à página: `/debug/media`
- [ ] Acesso ao WhatsApp Live: `/comercial/atendimento-live`
- [ ] Instância WhatsApp ativa e conectada

### **Dados de Teste**

- [ ] Conversa com imagem antiga (>10min)
- [ ] Conversa com áudio antigo (>10min)  
- [ ] Arquivo `.jpg` ou `.png` para teste (< 16MB)
- [ ] Arquivo `.ogg` para teste (< 16MB)
- [ ] URLs de mídia válidas para debug

---

## 🧪 **FASE 1: DEBUG TÉCNICO**

### **Teste 1.1: Página de Debug**

1. **Acesso**: Ir para `/debug/media`
2. **Layout**: ✅ Verificar se carregou sem erro
3. **Input**: ✅ Campo de URL visível e funcional
4. **Botões**: ✅ Todos os botões presentes e clicáveis

### **Teste 1.2: HEAD Request**

1. **URL Pública**: `https://picsum.photos/400/300.jpg`
   - [ ] Colar URL no input
   - [ ] Clicar "HEAD Request"
   - [ ] **Expectativa**: Status 200, headers visíveis
   - [ ] **Network**: Verificar method=HEAD, cache=no-store
   - [ ] **Headers esperados**: content-type, cache-control, accept-ranges

2. **URL Cifrada**: `https://mmg.whatsapp.net/v/t62.xxx`
   - [ ] Colar URL cifrada (se disponível)
   - [ ] Clicar "HEAD Request"
   - [ ] **Expectativa**: Status 403 (esperado)
   - [ ] **Badge**: Deve mostrar "🔒 Cifrada"

### **Teste 1.3: Fetch BLOB**

1. **URL Pública**:
   - [ ] Usar imagem de teste: `https://picsum.photos/400/300.jpg`
   - [ ] Clicar "Fetch Blob"
   - [ ] **Expectativa**: object URL gerada (blob:...)
   - [ ] **Console**: Log "✅ Mídia baixada como BLOB"
   - [ ] **Network**: Accept headers corretos para imagem

2. **Testar Players**:
   - [ ] **Imagem**: Preview carrega corretamente
   - [ ] **Áudio**: Controles HTML5 aparecem
   - [ ] **Vídeo**: Player HTML5 aparece
   - [ ] **Botão "Abrir BLOB"**: Abre em nova aba

### **Teste 1.4: Descriptografia**

1. **URL Cifrada**:
   - [ ] Usar URL mmg.whatsapp.net se disponível
   - [ ] Clicar "Descriptografar"  
   - [ ] **Expectativa**: Sucesso ou erro claro
   - [ ] **Headers**: URL descriptografada se sucesso

---

## 🖼️ **FASE 2: RECEBER MÍDIA**

### **Teste 2.1: Imagem Nova**

1. **Preparação**: Enviar imagem para WhatsApp conectado
2. **Verificação**:
   - [ ] **Chat**: Mensagem aparece na conversa
   - [ ] **Preview**: Skeleton → Loading → Imagem carrega
   - [ ] **Console**: Logs de descriptografia se cifrada
   - [ ] **Network**: Request com Range, cache=no-store
   - [ ] **Status**: 200/206 para sucesso
   - [ ] **Content-Type**: image/jpeg ou image/png

### **Teste 2.2: Imagem Antiga (>10min)**

1. **Acesso**: Abrir conversa com imagem já recebida
2. **Verificação**:
   - [ ] **Preview**: Carrega automaticamente ao rolar
   - [ ] **Cache**: Não deve buscar novamente se já cached
   - [ ] **Modal**: Clicar na imagem abre modal
   - [ ] **Modal Player**: `<img>` funciona sem erro
   - [ ] **Download**: Botão baixar funciona

### **Teste 2.3: Áudio Novo**

1. **Preparação**: Enviar áudio .ogg para WhatsApp
2. **Verificação**:
   - [ ] **Interface**: Card de áudio com ícone musical
   - [ ] **Player**: `<audio controls>` aparece
   - [ ] **Controles**: Play/pause/volume funcionam
   - [ ] **Duration**: Duração exibe corretamente
   - [ ] **Progress**: Barra de progresso funciona
   - [ ] **Console**: Log de BLOB gerada

### **Teste 2.4: Áudio Antigo (>10min)**

1. **Acesso**: Abrir conversa com áudio já recebido
2. **Verificação**:
   - [ ] **Player**: `<audio>` carrega automaticamente
   - [ ] **Playback**: Reproduz sem problemas
   - [ ] **Modal**: Abre modal e toca lá também
   - [ ] **Download**: Botão baixar funciona

---

## 📤 **FASE 3: ENVIAR MÍDIA**

### **Teste 3.1: Enviar Imagem**

1. **Preparação**: Arquivo `.jpg` ou `.png` < 16MB
2. **Processo de Envio**:
   - [ ] **Upload**: Selecionar arquivo via interface
   - [ ] **Validação**: Aceita apenas jpg/png
   - [ ] **Reject**: Rejeita outros tipos (ex: .gif)
   - [ ] **Size**: Rejeita arquivos > 16MB
3. **Network Verificação**:
   - [ ] **Method**: POST para sendWhatsAppMedia
   - [ ] **Headers**: Authorization: Bearer presente
   - [ ] **Body**: FormData com campo 'file'
   - [ ] **Endpoint**: Correto para instância
4. **Resultado**:
   - [ ] **HTTP 200**: Sucesso apenas se 200
   - [ ] **Toast Success**: Só aparece após 200
   - [ ] **Toast Error**: Aparece se falha/erro
   - [ ] **Chat**: Mensagem aparece após envio

### **Teste 3.2: Enviar Áudio**

1. **Preparação**: Arquivo `.ogg` < 16MB
2. **Processo**:
   - [ ] **Upload**: Aceita .ogg/.oga
   - [ ] **Endpoint**: POST para sendWhatsAppAudio (diferente de imagem)
   - [ ] **Validação**: Same size/type checks
3. **Resultado**:
   - [ ] **HTTP 200**: Success only on 200
   - [ ] **messageId**: Presente na resposta
   - [ ] **Chat**: Áudio aparece no chat

---

## 🌐 **FASE 4: NETWORK & PERFORMANCE**

### **Teste 4.1: Headers Compliance**

Para cada request de mídia, verificar:

```
✅ Request Headers:
Range: bytes=0-
User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36
Accept: image/webp,image/apng,image/*,*/*;q=0.8 (para imagens)
Accept: audio/webm,audio/ogg,audio/*;q=0.9 (para áudios)
Cache-Control: no-store

✅ Response Headers:
Content-Type: image/jpeg | audio/ogg | video/mp4
Content-Length: [number]
Accept-Ranges: bytes (if supported)
Access-Control-Allow-Origin: * (if CORS needed)
```

### **Teste 4.2: Status Codes**

- [ ] **200 OK**: Download completo bem-sucedido
- [ ] **206 Partial**: Se servidor suporta Range (aceitável)
- [ ] **403 Forbidden**: URL cifrada acessada diretamente (esperado para mmg.whatsapp.net)
- [ ] **404 Not Found**: URL expirada (erro)
- [ ] **❌ CORS Error**: Não deve ocorrer

### **Teste 4.3: Cache Behavior**

1. **First Load**:
   - [ ] Request vai para servidor
   - [ ] Headers incluem cache=no-store
   - [ ] Query buster (?_ts=timestamp) presente

2. **Second Load (mesmo elemento)**:
   - [ ] **Object URL**: Reutiliza se ainda ativa
   - [ ] **New Request**: Só se object URL revogada
   - [ ] **Memory**: Não vaza object URLs

---

## 🔄 **FASE 5: RELOAD & PERSISTENCE**

### **Teste 5.1: Page Reload**

1. **Estado Inicial**: Abrir chat com mídia carregada
2. **Ação**: Reload da página (F5)
3. **Verificação**:
   - [ ] **Mídia**: Recarrega automaticamente
   - [ ] **Players**: Funcionam após reload
   - [ ] **Object URLs**: Novas URLs geradas
   - [ ] **Memory**: URLs antigas revogadas

### **Teste 5.2: Navigation**

1. **Estado**: Chat com mídia aberta
2. **Ação**: Navegar para outra página e voltar
3. **Verificação**:
   - [ ] **Cleanup**: Object URLs revogadas ao sair
   - [ ] **Reload**: Mídia recarrega ao voltar
   - [ ] **Performance**: Sem memory leaks

---

## 🚨 **FASE 6: ERROR HANDLING**

### **Teste 6.1: Network Failures**

1. **Simular**: Desconectar internet
2. **Ação**: Tentar carregar mídia
3. **Verificação**:
   - [ ] **Error State**: UI mostra erro claro
   - [ ] **Retry Button**: Botão "Tentar Novamente" aparece
   - [ ] **Retry**: Funciona ao reconectar

### **Teste 6.2: Invalid URLs**

1. **URLs Inválidas**: Testar URLs quebradas
2. **Verificação**:
   - [ ] **Error Handling**: Não quebra a aplicação
   - [ ] **Fallback**: UI de erro adequada
   - [ ] **Console**: Logs de erro estruturados

### **Teste 6.3: Large Files**

1. **Upload**: Tentar arquivo > 16MB
2. **Verificação**:
   - [ ] **Validation**: Rejeita antes do upload
   - [ ] **Message**: Erro claro sobre limite
   - [ ] **No Request**: Não tenta enviar

---

## 📊 **RELATÓRIO FINAL**

### **Template de Report:**

```markdown
# 📋 RELATÓRIO QA - MÍDIA WHATSAPP
**Data**: [DATA]
**Testador**: [NOME] 
**Ambiente**: [LOCAL/PROD]
**Browser**: [CHROME/EDGE + VERSÃO]

## 🎯 RESUMO EXECUTIVO
- **Total Testes**: __ de __
- **✅ PASSOU**: __ testes  
- **❌ FALHOU**: __ testes
- **⚠️ OBSERVAÇÕES**: __ itens

## 📋 RESULTADOS DETALHADOS

### ✅ FUNCIONALIDADES OK
- [ ] Debug page carrega e funciona
- [ ] Imagem nova: preview + modal + download
- [ ] Imagem antiga: carregamento rápido
- [ ] Áudio novo: player HTML5 funcional
- [ ] Áudio antigo: reprodução sem problemas
- [ ] Envio imagem: validation + POST + toast correto
- [ ] Envio áudio: endpoint correto + success handling
- [ ] Network headers: Range, cache=no-store, Accept
- [ ] Status codes: 200/206 success, 403 expected for encrypted
- [ ] Page reload: mídia recarrega corretamente
- [ ] Error handling: retry buttons + fallbacks
- [ ] Memory management: object URLs revogadas

### ❌ PROBLEMAS ENCONTRADOS
1. **[PROBLEMA 1]**
   - **Descrição**: 
   - **Reprodução**: 
   - **Severidade**: Critical/High/Medium/Low
   - **Screenshot/Console**: 

2. **[PROBLEMA 2]**
   - **Descrição**: 
   - **Reprodução**: 
   - **Severidade**: 

### ⚠️ OBSERVAÇÕES
1. **Performance**: 
2. **UX**: 
3. **Compatibility**: 
4. **Security**: 

## 🎯 RECOMENDAÇÕES
- [ ] Corrigir issues críticos antes deploy
- [ ] Monitorar performance com volume alto
- [ ] Documentar URLs de teste para futuro
- [ ] Considerar cache de long-term para mídias

## ✅ APROVAÇÃO
- [ ] **APROVADO para produção** 
- [ ] **REJEITAR - correções necessárias**

**Comentários finais**:
[OBSERVAÇÕES GERAIS]
```

---

## 🔧 **FERRAMENTAS DE DEBUG**

### **Console Commands Úteis:**

```javascript
// Verificar object URLs ativas
performance.mark('start');
console.log('Object URLs criadas:', document.querySelectorAll('img, video, audio').length);

// Forçar garbage collection (Chrome)
if (window.gc) window.gc();

// Verificar memory usage
console.log('Memory:', performance.memory);

// Monitor network requests
const observer = new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    if (entry.name.includes('blob:') || entry.name.includes('mmg.whatsapp')) {
      console.log('Media request:', entry.name, entry.duration + 'ms');
    }
  }
});
observer.observe({entryTypes: ['resource']});
```

### **Debug URLs para Teste:**

```
# Imagens públicas
https://picsum.photos/400/300.jpg
https://via.placeholder.com/600x400.png

# Áudios de teste  
https://www.soundjay.com/misc/sounds/bell-ringing-05.mp3
https://sample-music.netlify.app/mp3/Canon.mp3

# URLs inválidas para teste de erro
https://invalid-domain-12345.com/image.jpg
https://httpstat.us/500
```

---

**🎯 OBJETIVO FINAL**: Garantir que toda mídia (imagem/áudio/vídeo) seja recebida, exibida e enviada corretamente, com performance adequada e error handling robusto.
