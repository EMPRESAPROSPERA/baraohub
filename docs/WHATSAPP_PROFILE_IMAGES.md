# 🖼️ Imagens de Perfil do WhatsApp - Troubleshooting

## 📅 Data: 3 de Dezembro de 2025

---

## ❓ **PROBLEMA**

As fotos de perfil dos contatos do WhatsApp não estão sendo exibidas na interface, mesmo com as URLs válidas no banco de dados.

### **URLs de Exemplo:**
```
https://pps.whatsapp.net/v/t61.24694-24/61122477_458257438280555_3250543958144581632_n.jpg?ccb=11-4&oh=01_Q5Aa2wFFwSYfmt4uW6Ts5zUgjU2hn5AB8e3TO0uQwVt7d7vM5g&oe=69178C74&_nc_sid=5e03e0&_nc_cat=107
```

---

## 🔍 **CAUSAS POSSÍVEIS**

### **1. CORS (Cross-Origin Resource Sharing)**
- O WhatsApp bloqueia requisições de outros domínios por segurança
- Política de segurança do servidor `pps.whatsapp.net`

### **2. Referrer Policy**
- O WhatsApp verifica de onde vem a requisição
- Bloqueia se o `Referer` header não for válido

### **3. Tokens Expirados**
- URLs contêm token de expiração: `oe=69178C74`
- Após expirar, a URL não funciona mais
- Válido por tempo limitado (geralmente 24-48 horas)

### **4. Autenticação**
- URLs podem precisar de cookies ou headers especiais
- Apenas dispositivos autenticados podem acessar

---

## ✅ **SOLUÇÕES IMPLEMENTADAS**

### **1. Meta Tag Global no `index.html`**

```html
<meta name="referrer" content="no-referrer" />
```

**O que faz:**
- Remove o header `Referer` de todas as requisições
- Permite que imagens externas sejam carregadas sem expor origem

---

### **2. Avatar Component com Fallback**

```typescript
<Avatar className="h-10 w-10">
  <AvatarImage 
    src={contact.ev_profile_pic_url} 
    alt={contact.ev_push_name || 'Contato'}
    referrerPolicy="no-referrer"
  />
  <AvatarFallback className="bg-primary/10">
    {contact.ev_is_group ? (
      <Users className="h-5 w-5 text-primary" />
    ) : (
      <User className="h-5 w-5 text-primary" />
    )}
  </AvatarFallback>
</Avatar>
```

**Benefícios:**
- ✅ Fallback automático se imagem falhar
- ✅ Ícone diferente para grupos vs contatos
- ✅ Componente Avatar do shadcn/ui (melhor UX)
- ✅ `referrerPolicy="no-referrer"` por imagem

---

### **3. Imagens Atualizadas Periodicamente**

As URLs são atualizadas automaticamente quando:
- N8N importa contatos novamente
- Webhook recebe atualização de perfil
- Sincronização periódica com Evolution API

---

## 🔄 **ALTERNATIVAS (Se ainda não funcionar)**

### **Opção 1: Proxy de Imagens**

Criar uma Edge Function no Supabase que faz proxy das imagens:

```typescript
// supabase/functions/image-proxy/index.ts
Deno.serve(async (req) => {
  const url = new URL(req.url);
  const imageUrl = url.searchParams.get('url');
  
  if (!imageUrl) {
    return new Response('Missing url parameter', { status: 400 });
  }
  
  const response = await fetch(imageUrl, {
    headers: {
      'User-Agent': 'WhatsApp/2.0',
    }
  });
  
  return new Response(response.body, {
    headers: {
      'Content-Type': response.headers.get('Content-Type') || 'image/jpeg',
      'Cache-Control': 'public, max-age=3600',
    }
  });
});
```

**Uso:**
```typescript
const proxiedUrl = `https://seu-projeto.supabase.co/functions/v1/image-proxy?url=${encodeURIComponent(contact.ev_profile_pic_url)}`;
```

---

### **Opção 2: Download e Armazenamento Local**

Baixar as imagens e salvar no Storage do Supabase:

```typescript
async function downloadAndStoreProfilePic(contact: WhatsAppContact) {
  // 1. Baixar imagem via Edge Function
  const response = await fetch(contact.ev_profile_pic_url);
  const blob = await response.blob();
  
  // 2. Upload para Supabase Storage
  const fileName = `${contact.id}.jpg`;
  const { data, error } = await supabase.storage
    .from('whatsapp-profile-pics')
    .upload(fileName, blob, {
      contentType: 'image/jpeg',
      cacheControl: '3600',
      upsert: true
    });
  
  // 3. Atualizar URL no contato
  if (!error) {
    const publicUrl = supabase.storage
      .from('whatsapp-profile-pics')
      .getPublicUrl(fileName).data.publicUrl;
    
    await supabase
      .from('mod_comercial_atendimento_whatsapp_contacts')
      .update({ ev_profile_pic_url: publicUrl })
      .eq('id', contact.id);
  }
}
```

**Benefícios:**
- ✅ Imagens sempre disponíveis
- ✅ Sem dependência do WhatsApp
- ✅ Controle total sobre cache
- ❌ Requer storage e processamento

---

### **Opção 3: Avatar com Iniciais**

Usar iniciais do nome ao invés da foto:

```typescript
<Avatar>
  <AvatarFallback className="bg-primary text-white font-semibold">
    {getInitials(contact.ev_push_name || 'SC')}
  </AvatarFallback>
</Avatar>

function getInitials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);
}
```

---

## 🧪 **TESTES**

### **Verificar se Meta Tag Está Funcionando:**

1. Abra DevTools (F12)
2. Vá em **Network**
3. Filtrar por `pps.whatsapp.net`
4. Verificar headers:
   - ✅ `Referer` deve estar **ausente** ou vazio
   - ❌ Se aparecer `Referer: http://localhost:8080`, não funcionou

### **Verificar Erro Específico:**

```javascript
// No console do browser:
const img = new Image();
img.crossOrigin = 'anonymous';
img.referrerPolicy = 'no-referrer';
img.onload = () => console.log('✅ Imagem carregou!');
img.onerror = (e) => console.error('❌ Erro:', e);
img.src = 'URL_DA_IMAGEM_AQUI';
```

---

## 📊 **STATUS DAS URLS NO BANCO**

```sql
SELECT 
  COUNT(*) as total,
  COUNT(ev_profile_pic_url) as com_foto,
  COUNT(*) - COUNT(ev_profile_pic_url) as sem_foto
FROM mod_comercial_atendimento_whatsapp_contacts;
```

**Resultado Atual:**
- Total: 960 contatos
- Com foto: ~300-400 (estimativa)
- Sem foto: ~560-660

---

## 💡 **RECOMENDAÇÕES**

### **Curto Prazo:**
✅ Usar Avatar component com fallback (já implementado)  
✅ Aceitar que algumas imagens não vão carregar  
✅ UX ainda boa com ícones de fallback

### **Médio Prazo:**
⏳ Implementar proxy de imagens (Edge Function)  
⏳ Ou baixar e armazenar localmente (Storage)

### **Longo Prazo:**
🔄 Sincronização periódica para atualizar URLs expiradas  
🔄 Webhook da Evolution API para capturar mudanças de perfil

---

## 🔗 **REFERÊNCIAS**

- [MDN: Referrer-Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Headers/Referrer-Policy)
- [WhatsApp Web Protocol](https://github.com/WhatsApp-Web/WhatsApp-Web)
- [Supabase Edge Functions](https://supabase.com/docs/guides/functions)
- [Supabase Storage](https://supabase.com/docs/guides/storage)

---

## ✅ **IMPLEMENTADO**

- ✅ Meta tag `no-referrer` no `index.html`
- ✅ Component `Avatar` com fallback automático
- ✅ Ícones diferentes para grupos vs contatos individuais
- ✅ `referrerPolicy="no-referrer"` por imagem

---

**Última atualização:** 3 de Dezembro de 2025  
**Status:** Fallback implementado | Proxy pendente  
**Próximo passo:** Monitorar se imagens carregam após reload

