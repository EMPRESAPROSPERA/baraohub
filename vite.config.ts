import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from 'vite-plugin-pwa';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  // OTIMIZAÇÃO FASE 3: Build otimizado para produção
  build: {
    target: 'es2020',
    // P0 FIX: trocado de 'terser' para 'esbuild' porque o pacote opcional
    // `terser` não estava instalado, fazendo o build de produção falhar com
    // "terser not found" e impedindo o Publish/Update no domínio customizado.
    // esbuild é o minificador padrão do Vite 5 e não exige dependência extra.
    minify: 'esbuild',
    // terserOptions removidas — não se aplicam quando minify !== 'terser'.
    rollupOptions: {
      output: {
        // Split de vendors para cache eficiente — quando publica nova
        // versão, só o chunk alterado é re-baixado pelo browser.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined;
          // Normaliza separadores p/ funcionar em Windows/pnpm/Linux
          const nid = id.replace(/\\/g, '/');

          // CRÍTICO: React + qualquer lib que IMPORTE React precisam estar
          // no MESMO chunk. Caso contrário, em produção o "vendor" genérico
          // pode carregar antes do "react-vendor" e quebrar com:
          //   Cannot read properties of undefined (reading 'useLayoutEffect')
          // (tela branca). Lista explícita de libs React-dependentes:
          if (
            /\/node_modules\/(react|react-dom|scheduler)\//.test(nid) ||
            /\/node_modules\/react-router(-dom)?\//.test(nid) ||
            /\/node_modules\/@radix-ui\//.test(nid) ||
            /\/node_modules\/react-hook-form\//.test(nid) ||
            /\/node_modules\/@hookform\//.test(nid) ||
            /\/node_modules\/react-day-picker\//.test(nid) ||
            /\/node_modules\/cmdk\//.test(nid) ||
            /\/node_modules\/vaul\//.test(nid) ||
            /\/node_modules\/sonner\//.test(nid) ||
            /\/node_modules\/react-resizable-panels\//.test(nid) ||
            /\/node_modules\/embla-carousel-react\//.test(nid) ||
            /\/node_modules\/input-otp\//.test(nid) ||
            /\/node_modules\/react-helmet/.test(nid) ||
            /\/node_modules\/next-themes\//.test(nid) ||
            /\/node_modules\/react-error-boundary\//.test(nid) ||
            /\/node_modules\/use-sync-external-store\//.test(nid) ||
            /\/node_modules\/@tanstack\/react-/.test(nid)
          ) return 'react-vendor';

          if (nid.includes('@supabase')) return 'supabase-vendor';
          if (nid.includes('recharts') || nid.includes('/d3-')) return 'chart-vendor';
          if (nid.includes('lucide-react')) return 'icons-vendor';
          if (nid.includes('framer-motion')) return 'motion-vendor';
          return 'vendor';
        },
      },
    },
    // Otimizações de chunk
    chunkSizeWarningLimit: 1000,
    cssCodeSplit: true,
    sourcemap: mode !== 'production',
  },
  // OTIMIZAÇÃO: Configuração de dependências
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react/jsx-runtime',
      'react-router-dom',
      '@tanstack/react-query',
      '@supabase/supabase-js',
      'react-markdown',
      'remark-gfm',
      // Adicionar pacotes do Radix UI que podem causar problemas de carregamento dinâmico
      '@radix-ui/react-radio-group',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-select',
      '@radix-ui/react-tabs',
      '@radix-ui/react-label',
    ],
    exclude: ['@tanstack/react-virtual'],
    // Forçar re-otimização quando necessário
    force: false,
  },
  plugins: [
    react(), 
    mode === "development" && componentTagger(),
    // OTIMIZAÇÃO FASE 3: PWA melhorado com estratégias de cache agressivas
    VitePWA({
      registerType: 'autoUpdate',
      devOptions: {
        enabled: false // Desativa service worker em desenvolvimento para evitar logs
      },
      includeAssets: ['favicon-v2.ico', 'robots.txt', '*.png', '*.svg'],
      manifest: {
        name: 'Barão Hub - Sistema de Gestão',
        short_name: 'Barão Hub',
        description: 'Sistema de Gestão Empresarial do Grupo Barão',
        theme_color: '#2d9d5f',
        background_color: '#1a1c20',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: '/logo-192-v2.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/logo-192-v2.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable'
          },
          {
            src: '/logo-512-v2.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: '/logo-512-v2.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      },
      workbox: {
        mode: 'production',
        disableDevLogs: true,
        sourcemap: false,
        // Aumentar limite de tamanho de arquivo para cache
        maximumFileSizeToCacheInBytes: 8 * 1024 * 1024, // 8 MB
        // Cache de assets estáticos
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,ttf}'],
        // Estratégias de cache otimizadas
        runtimeCaching: [
          // API Supabase - Network First com fallback
          {
            urlPattern: /^https:\/\/soaajmlthzewgdqlcwuj\.supabase\.co\/rest\/.*$/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'supabase-api-cache',
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 5 * 60 // 5 minutos
              },
              networkTimeoutSeconds: 10,
            }
          },
          // Storage Supabase - Cache First para imagens
          {
            urlPattern: /^https:\/\/soaajmlthzewgdqlcwuj\.supabase\.co\/storage\/.*$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'supabase-storage-cache',
              expiration: {
                maxEntries: 500,
                maxAgeSeconds: 30 * 24 * 60 * 60 // 30 dias
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          // Edge Functions - Network First
          {
            urlPattern: /^https:\/\/soaajmlthzewgdqlcwuj\.functions\.supabase\.co\/.*$/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'edge-functions-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 2 * 60 // 2 minutos
              }
            }
          },
          // Google Fonts - Cache First
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 365 * 24 * 60 * 60 // 1 ano
              }
            }
          },
          // Imagens externas - Cache First
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'images-cache',
              expiration: {
                maxEntries: 300,
                maxAgeSeconds: 30 * 24 * 60 * 60 // 30 dias
              }
            }
          }
        ],
        // Pré-cache de rotas críticas
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api/, /^\/auth/],
      }
    })
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      "@ui": path.resolve(__dirname, "./packages/ui"),
      "@lib": path.resolve(__dirname, "./packages/lib"),  
      "@db": path.resolve(__dirname, "./packages/db"),
    },
    // CORREÇÃO: Garantir uma única instância do React (evita ReactCurrentDispatcher error)
    dedupe: ['react', 'react-dom'],
  },
}));
