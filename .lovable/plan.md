
Objetivo

Corrigir definitivamente o fato de que o preview mostra a marca nova, mas a produção continua exibindo o logo antigo no login e o ícone branco no PWA.

Diagnóstico

- Do I know what the issue is? Sim.
- O problema real tem 2 camadas:
  1. A produção está servindo um build antigo. Evidências:
     - `https://baron-uni-nexus.lovable.app/manifest.webmanifest` ainda retorna `background_color: "#ffffff"` e ícones `/placeholder.svg`.
     - `https://baron-uni-nexus.lovable.app/favicon.png`, `/logo-192.png` e `/logo-512.png` retornam 404.
     - O HTML publicado de `/` e `/auth` ainda aponta para `https://app.grupoobarao.com.br/...`.
     - No código atual não existe mais nenhuma referência a `app.grupoobarao.com.br`.
  2. Mesmo no código atual, os arquivos de branding ainda têm fundo branco embutido. Isso aparece principalmente em `public/logo-512.png`, então o PWA continuaria “branco” mesmo após publicar.

Plano de correção

1. Corrigir o asset mestre
- Usar um único arquivo-fonte do selo GB com fundo realmente transparente.
- Reexportar a partir dele:
  - `src/assets/logo-barao-hub.png`
  - `src/assets/grupo-barao-logo.png`
  - `public/favicon.png`
  - `public/favicon.ico`
  - `public/logo-192.png`
  - `public/logo-512.png`

2. Versionar os arquivos públicos do branding
- Trocar os nomes dos ícones públicos para evitar reaproveitamento de cache do navegador e do sistema operacional, por exemplo:
  - `/favicon-v2.png`
  - `/favicon-v2.ico`
  - `/logo-192-v2.png`
  - `/logo-512-v2.png`

3. Atualizar as referências do app
- `index.html`: apontar para os novos favicons versionados.
- `vite.config.ts`: apontar o manifest para os novos `logo-192-v2.png` e `logo-512-v2.png`, mantendo `background_color` escuro.
- `src/core/pages/Auth.tsx`, `src/core/pages/ResetPassword.tsx` e `src/core/pages/Index.tsx`: confirmar uso apenas de assets locais importados de `src/assets`, sem qualquer fallback remoto.

4. Forçar renovação do PWA
- Atualizar novamente `PWA_RESET_VERSION` em `src/core/utils/pwa.ts`.
- Revisar o cache do service worker para o branding não continuar preso em versões antigas.
- Se o objetivo for apenas instalabilidade + ícone correto, simplificar o PWA para reduzir o risco de cache agressivo.

5. Validar em produção
- Após publicar, conferir diretamente:
  - `/manifest.webmanifest` com os novos caminhos versionados
  - `/favicon-v2.png`, `/favicon-v2.ico`, `/logo-192-v2.png` e `/logo-512-v2.png` respondendo 200
  - `/` e `/auth` sem `app.grupoobarao.com.br`
  - login exibindo o novo logo
  - PWA instalado sem quadrado branco

Arquivos alvo

- `index.html`
- `vite.config.ts`
- `src/core/utils/pwa.ts`
- `src/core/pages/Auth.tsx`
- `src/core/pages/ResetPassword.tsx`
- `src/core/pages/Index.tsx`
- `public/`
- `src/assets/`

Resultado esperado

- Produção passa a servir o build atual.
- O login usa o novo logo local.
- O manifest deixa de apontar para `placeholder.svg`.
- O favicon e os ícones do PWA passam a mostrar o selo correto, sem fundo branco.
