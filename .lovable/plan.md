

## Diagnóstico

Investiguei o problema e encontrei **3 causas raiz**:

1. **index.html sem tag de favicon** -- Não existe nenhuma tag `<link rel="icon">` no HTML. O navegador procura `/favicon.ico` por padrão (que foi deletado), resultando em ícone branco.

2. **Ícones PWA sem redimensionamento** -- Os arquivos `logo-192.png` e `logo-512.png` são cópias idênticas da imagem original (224KB cada, ~1874x1006px). O manifesto PWA declara 192x192 e 512x512, mas os arquivos têm dimensões erradas. Isso faz o sistema operacional ignorar os ícones.

3. **LoginPage usa caminho público errado** -- O `LoginPage.tsx` referencia `src="/logo-barao-hub.png"` diretamente do public, em vez de importar do `src/assets/`. O arquivo em `public/logo-barao-hub.png` é um arquivo antigo diferente (744KB vs 224KB), logo mostra o logo errado/branco.

## Plano de Correção

### 1. Copiar e redimensionar a nova logo

- Copiar `user-uploads://Captura_de_tela_2026-04-04_171900.png` (o logo dourado GB) para todos os locais necessários
- Usar ImageMagick para gerar versões nos tamanhos corretos:
  - `public/favicon.png` → 64x64
  - `public/logo-192.png` → 192x192
  - `public/logo-512.png` → 512x512
  - `public/logo-barao-hub.png` → tamanho original (para LoginPage)
  - `src/assets/grupo-barao-logo.png` → tamanho original (para landing page)
  - `src/assets/logo-barao-hub.png` → tamanho original (para header/layout)

### 2. Adicionar tag favicon no index.html

Inserir `<link rel="icon" type="image/png" href="/favicon.png">` no `<head>`.

### 3. Corrigir LoginPage.tsx

Alterar de referência direta `/logo-barao-hub.png` para import do asset:
```tsx
import baraoHubLogo from "@/assets/logo-barao-hub.png";
// ...
<img src={baraoHubLogo} ... />
```

### 4. Incrementar versão do PWA Reset

Atualizar `PWA_RESET_VERSION` em `pwa.ts` para forçar limpeza de cache em todos os usuários.

### Arquivos modificados
- `index.html` -- adicionar link favicon
- `src/core/systems/auth/pages/LoginPage.tsx` -- corrigir referência do logo
- `src/core/utils/pwa.ts` -- bump versão de reset
- `public/favicon.png`, `public/logo-192.png`, `public/logo-512.png` -- ícones redimensionados
- `public/logo-barao-hub.png`, `src/assets/grupo-barao-logo.png`, `src/assets/logo-barao-hub.png` -- logo atualizado

