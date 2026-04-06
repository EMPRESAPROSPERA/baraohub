
Objetivo: corrigir de forma definitiva o logo branco do PWA e o logo incorreto do login em produção.

Diagnóstico
- Do I know what the issue is? Sim.
- O problema atual não é mais a falta de `<link rel="icon">`: `index.html` já aponta para `/favicon.png`.
- O login real publicado também não vem de `src/core/systems/auth/pages/LoginPage.tsx`; a rota pública usa `Pages.Auth`, ou seja, `src/core/pages/Auth.tsx`.
- Existem 2 causas raiz:
  1. A produção está servindo um build antigo. Evidências: o `manifest.webmanifest` publicado ainda aponta para `/placeholder.svg`; `/favicon.png`, `/logo-192.png` e `/logo-512.png` dão 404; e `/auth` ainda renderiza logos remotos de `app.grupoobarao.com.br`.
  2. Os assets atuais ainda têm fundo branco embutido. Pelas imagens do projeto, `public/logo-192.png`, `public/logo-512.png` e `public/favicon.png` continuam com um quadrado branco, então o PWA permanece “branco” mesmo após publicar.

Plano de correção
1. Corrigir o asset mestre
- Gerar uma versão PNG realmente transparente do selo GB, sem fundo branco.
- Reexportar a partir dela:
  - `src/assets/logo-barao-hub.png`
  - `src/assets/grupo-barao-logo.png`
  - `public/favicon.png`
  - `public/logo-192.png`
  - `public/logo-512.png`
- Se o host continuar servindo `/favicon.ico` antigo, gerar também um `public/favicon.ico` novo para sobrescrever esse legado.

2. Corrigir o PWA
- Ajustar `vite.config.ts` para garantir que o manifesto publicado use só os ícones PNG corretos.
- Trocar `background_color` do manifest para uma cor escura/brand-safe, evitando splash branco na abertura do app.
- Remover qualquer resquício de placeholder/ícone legado do fluxo de build.

3. Corrigir o login publicado
- Validar e manter `src/core/pages/Auth.tsx` e `src/core/pages/ResetPassword.tsx` usando apenas o asset local atualizado.
- Validar também `src/core/pages/Index.tsx`, porque a home publicada ainda mostra imagem remota antiga.

4. Forçar atualização em produção
- Incrementar novamente `PWA_RESET_VERSION` em `src/core/utils/pwa.ts`.
- Publicar a nova versão para substituir o build antigo que ainda está no ar.

Validação
- Confirmar em produção:
  - `/manifest.webmanifest` apontando para `/logo-192.png` e `/logo-512.png`
  - `/favicon.png`, `/logo-192.png`, `/logo-512.png` e `/favicon.ico` respondendo 200
  - `/auth` sem referências a `app.grupoobarao.com.br` para logo
  - ícone instalado sem quadrado branco
  - splash do PWA sem fundo branco
- Se o app já estiver instalado, testar desinstalar/reinstalar uma vez, porque o sistema operacional costuma cachear ícones antigos além do service worker.

Detalhes técnicos
- Arquivos principais: `vite.config.ts`, `src/core/utils/pwa.ts`, `src/core/pages/Auth.tsx`, `src/core/pages/ResetPassword.tsx`, `src/core/pages/Index.tsx`, `public/`, `src/assets/`.
- Correção real = asset transparente + novo publish. Só publicar sem trocar o asset não resolve; só trocar o asset sem publicar também não resolve.
