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
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: mode === 'production', // Remove console.log em produção
        drop_debugger: true,
        pure_funcs: mode === 'production' ? ['console.log', 'console.info'] : [],
      },
    },
    // rollupOptions: {
    //   output: {
    //     manualChunks(id) {
    //       // Vendor Isolation for Stability & Cache
    //       if (id.includes('node_modules')) {
    //         // Giant Libraries (Must be split)
    //         if (id.includes('pdfjs-dist') || id.includes('@react-pdf')) {
    //            return 'pdf-heavy';
    //         }
    //         if (id.includes('fabric')) {
    //            return 'fabric-editor';
    //         }
    //         if (id.includes('xlsx')) {
    //            return 'sheet-processor';
    //         }

    //         // Core UI & Framework
    //         if (id.includes('react') || id.includes('react-dom') || id.includes('react-router')) {
    //            return 'react-core';
    //         }
    //         if (id.includes('@radix-ui') || id.includes('class-variance-authority') || id.includes('clsx') || id.includes('tailwind-merge')) {
    //            return 'ui-libs';
    //         }
    //         if (id.includes('lucide-react')) {
    //            return 'ui-icons';
    //         }
            
    //         // Feature Specific
    //         if (id.includes('@tiptap')) {
    //            return 'editor-tiptap';
    //         }
    //         if (id.includes('@tanstack')) {
    //            return 'data-query';
    //         }
    //         if (id.includes('@supabase')) {
    //            return 'supabase-client';
    //         }
    //         if (id.includes('date-fns') || id.includes('react-day-picker')) {
    //            return 'date-libs';
    //         }
    //         if (id.includes('recharts')) {
    //            return 'charts';
    //         }
    //         if (id.includes('@dnd-kit') || id.includes('react-dnd') || id.includes('@hello-pangea')) {
    //            return 'drag-drop';
    //         }
            
    //         // Default Vendor
    //         return 'vendor';
    //       }
    //     },
    //   },
    // },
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
      includeAssets: ['favicon.ico', 'robots.txt', '*.png', '*.svg'],
      manifest: {
        name: 'Barão Hub - Sistema de Gestão',
        short_name: 'Barão Hub',
        description: 'Sistema de Gestão Empresarial do Grupo Barão',
        theme_color: '#2d9d5f',
        background_color: '#ffffff',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: '/placeholder.svg',
            sizes: '192x192',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          },
          {
            src: '/placeholder.svg',
            sizes: '512x512',
            type: 'image/svg+xml',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        // Aumentar limite de tamanho de arquivo para cache
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024, // 5 MB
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
