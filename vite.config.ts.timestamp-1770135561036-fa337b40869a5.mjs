// vite.config.ts
import { defineConfig } from "file:///D:/github/barao/baron-uni-nexus/node_modules/vite/dist/node/index.js";
import react from "file:///D:/github/barao/baron-uni-nexus/node_modules/@vitejs/plugin-react-swc/index.js";
import path from "path";
import { componentTagger } from "file:///D:/github/barao/baron-uni-nexus/node_modules/lovable-tagger/dist/index.js";
import { VitePWA } from "file:///D:/github/barao/baron-uni-nexus/node_modules/vite-plugin-pwa/dist/index.js";
var __vite_injected_original_dirname = "D:\\github\\barao\\baron-uni-nexus";
var vite_config_default = defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080
  },
  // OTIMIZAÇÃO FASE 3: Build otimizado para produção
  build: {
    target: "es2020",
    minify: "terser",
    terserOptions: {
      compress: {
        drop_console: mode === "production",
        // Remove console.log em produção
        drop_debugger: true,
        pure_funcs: mode === "production" ? ["console.log", "console.info"] : []
      }
    },
    rollupOptions: {
      output: {
        // manualChunks(id) {
        //   // Vendor Isolation for Stability & Cache
        //   if (id.includes('node_modules')) {
        //     return 'vendor'; // Default to single vendor chunk for simplicity and safety
        //   }
        // },
      }
    },
    // Otimizações de chunk
    chunkSizeWarningLimit: 1e3,
    cssCodeSplit: true,
    sourcemap: mode !== "production"
  },
  // OTIMIZAÇÃO: Configuração de dependências
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-router-dom",
      "@tanstack/react-query",
      "@supabase/supabase-js",
      "react-markdown",
      "remark-gfm",
      // Adicionar pacotes do Radix UI que podem causar problemas de carregamento dinâmico
      "@radix-ui/react-radio-group",
      "@radix-ui/react-dialog",
      "@radix-ui/react-dropdown-menu",
      "@radix-ui/react-select",
      "@radix-ui/react-tabs",
      "@radix-ui/react-label"
    ],
    exclude: ["@tanstack/react-virtual"],
    // Forçar re-otimização quando necessário
    force: false
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    // OTIMIZAÇÃO FASE 3: PWA melhorado com estratégias de cache agressivas
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "robots.txt", "*.png", "*.svg"],
      manifest: {
        name: "Bar\xE3o Hub - Sistema de Gest\xE3o",
        short_name: "Bar\xE3o Hub",
        description: "Sistema de Gest\xE3o Empresarial do Grupo Bar\xE3o",
        theme_color: "#2d9d5f",
        background_color: "#ffffff",
        display: "standalone",
        scope: "/",
        start_url: "/",
        icons: [
          {
            src: "/placeholder.svg",
            sizes: "192x192",
            type: "image/svg+xml",
            purpose: "any maskable"
          },
          {
            src: "/placeholder.svg",
            sizes: "512x512",
            type: "image/svg+xml",
            purpose: "any maskable"
          }
        ]
      },
      workbox: {
        // Aumentar limite de tamanho de arquivo para cache
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        // 3 MB
        // Cache de assets estáticos
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2,ttf}"],
        // Estratégias de cache otimizadas
        runtimeCaching: [
          // API Supabase - Network First com fallback
          {
            urlPattern: /^https:\/\/soaajmlthzewgdqlcwuj\.supabase\.co\/rest\/.*$/,
            handler: "NetworkFirst",
            options: {
              cacheName: "supabase-api-cache",
              expiration: {
                maxEntries: 200,
                maxAgeSeconds: 5 * 60
                // 5 minutos
              },
              networkTimeoutSeconds: 10
            }
          },
          // Storage Supabase - Cache First para imagens
          {
            urlPattern: /^https:\/\/soaajmlthzewgdqlcwuj\.supabase\.co\/storage\/.*$/,
            handler: "CacheFirst",
            options: {
              cacheName: "supabase-storage-cache",
              expiration: {
                maxEntries: 500,
                maxAgeSeconds: 30 * 24 * 60 * 60
                // 30 dias
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          // Edge Functions - Network First
          {
            urlPattern: /^https:\/\/soaajmlthzewgdqlcwuj\.functions\.supabase\.co\/.*$/,
            handler: "NetworkFirst",
            options: {
              cacheName: "edge-functions-cache",
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 2 * 60
                // 2 minutos
              }
            }
          },
          // Google Fonts - Cache First
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-cache",
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 365 * 24 * 60 * 60
                // 1 ano
              }
            }
          },
          // Imagens externas - Cache First
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp)$/,
            handler: "CacheFirst",
            options: {
              cacheName: "images-cache",
              expiration: {
                maxEntries: 300,
                maxAgeSeconds: 30 * 24 * 60 * 60
                // 30 dias
              }
            }
          }
        ],
        // Pré-cache de rotas críticas
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/api/, /^\/auth/]
      }
    })
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__vite_injected_original_dirname, "./src"),
      "@ui": path.resolve(__vite_injected_original_dirname, "./packages/ui"),
      "@lib": path.resolve(__vite_injected_original_dirname, "./packages/lib"),
      "@db": path.resolve(__vite_injected_original_dirname, "./packages/db")
    },
    // CORREÇÃO: Garantir uma única instância do React (evita ReactCurrentDispatcher error)
    dedupe: ["react", "react-dom"]
  }
}));
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcudHMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCJEOlxcXFxnaXRodWJcXFxcYmFyYW9cXFxcYmFyb24tdW5pLW5leHVzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ZpbGVuYW1lID0gXCJEOlxcXFxnaXRodWJcXFxcYmFyYW9cXFxcYmFyb24tdW5pLW5leHVzXFxcXHZpdGUuY29uZmlnLnRzXCI7Y29uc3QgX192aXRlX2luamVjdGVkX29yaWdpbmFsX2ltcG9ydF9tZXRhX3VybCA9IFwiZmlsZTovLy9EOi9naXRodWIvYmFyYW8vYmFyb24tdW5pLW5leHVzL3ZpdGUuY29uZmlnLnRzXCI7aW1wb3J0IHsgZGVmaW5lQ29uZmlnIH0gZnJvbSBcInZpdGVcIjtcbmltcG9ydCByZWFjdCBmcm9tIFwiQHZpdGVqcy9wbHVnaW4tcmVhY3Qtc3djXCI7XG5pbXBvcnQgcGF0aCBmcm9tIFwicGF0aFwiO1xuaW1wb3J0IHsgY29tcG9uZW50VGFnZ2VyIH0gZnJvbSBcImxvdmFibGUtdGFnZ2VyXCI7XG5pbXBvcnQgeyBWaXRlUFdBIH0gZnJvbSAndml0ZS1wbHVnaW4tcHdhJztcblxuLy8gaHR0cHM6Ly92aXRlanMuZGV2L2NvbmZpZy9cbmV4cG9ydCBkZWZhdWx0IGRlZmluZUNvbmZpZygoeyBtb2RlIH0pID0+ICh7XG4gIHNlcnZlcjoge1xuICAgIGhvc3Q6IFwiOjpcIixcbiAgICBwb3J0OiA4MDgwLFxuICB9LFxuICAvLyBPVElNSVpBXHUwMEM3XHUwMEMzTyBGQVNFIDM6IEJ1aWxkIG90aW1pemFkbyBwYXJhIHByb2R1XHUwMEU3XHUwMEUzb1xuICBidWlsZDoge1xuICAgIHRhcmdldDogJ2VzMjAyMCcsXG4gICAgbWluaWZ5OiAndGVyc2VyJyxcbiAgICB0ZXJzZXJPcHRpb25zOiB7XG4gICAgICBjb21wcmVzczoge1xuICAgICAgICBkcm9wX2NvbnNvbGU6IG1vZGUgPT09ICdwcm9kdWN0aW9uJywgLy8gUmVtb3ZlIGNvbnNvbGUubG9nIGVtIHByb2R1XHUwMEU3XHUwMEUzb1xuICAgICAgICBkcm9wX2RlYnVnZ2VyOiB0cnVlLFxuICAgICAgICBwdXJlX2Z1bmNzOiBtb2RlID09PSAncHJvZHVjdGlvbicgPyBbJ2NvbnNvbGUubG9nJywgJ2NvbnNvbGUuaW5mbyddIDogW10sXG4gICAgICB9LFxuICAgIH0sXG4gICAgcm9sbHVwT3B0aW9uczoge1xuICAgICAgb3V0cHV0OiB7XG4gICAgICAgIC8vIG1hbnVhbENodW5rcyhpZCkge1xuICAgICAgICAvLyAgIC8vIFZlbmRvciBJc29sYXRpb24gZm9yIFN0YWJpbGl0eSAmIENhY2hlXG4gICAgICAgIC8vICAgaWYgKGlkLmluY2x1ZGVzKCdub2RlX21vZHVsZXMnKSkge1xuICAgICAgICAvLyAgICAgcmV0dXJuICd2ZW5kb3InOyAvLyBEZWZhdWx0IHRvIHNpbmdsZSB2ZW5kb3IgY2h1bmsgZm9yIHNpbXBsaWNpdHkgYW5kIHNhZmV0eVxuICAgICAgICAvLyAgIH1cbiAgICAgICAgLy8gfSxcbiAgICAgIH0sXG4gICAgfSxcbiAgICAvLyBPdGltaXphXHUwMEU3XHUwMEY1ZXMgZGUgY2h1bmtcbiAgICBjaHVua1NpemVXYXJuaW5nTGltaXQ6IDEwMDAsXG4gICAgY3NzQ29kZVNwbGl0OiB0cnVlLFxuICAgIHNvdXJjZW1hcDogbW9kZSAhPT0gJ3Byb2R1Y3Rpb24nLFxuICB9LFxuICAvLyBPVElNSVpBXHUwMEM3XHUwMEMzTzogQ29uZmlndXJhXHUwMEU3XHUwMEUzbyBkZSBkZXBlbmRcdTAwRUFuY2lhc1xuICBvcHRpbWl6ZURlcHM6IHtcbiAgICBpbmNsdWRlOiBbXG4gICAgICAncmVhY3QnLFxuICAgICAgJ3JlYWN0LWRvbScsXG4gICAgICAncmVhY3Qtcm91dGVyLWRvbScsXG4gICAgICAnQHRhbnN0YWNrL3JlYWN0LXF1ZXJ5JyxcbiAgICAgICdAc3VwYWJhc2Uvc3VwYWJhc2UtanMnLFxuICAgICAgJ3JlYWN0LW1hcmtkb3duJyxcbiAgICAgICdyZW1hcmstZ2ZtJyxcbiAgICAgIC8vIEFkaWNpb25hciBwYWNvdGVzIGRvIFJhZGl4IFVJIHF1ZSBwb2RlbSBjYXVzYXIgcHJvYmxlbWFzIGRlIGNhcnJlZ2FtZW50byBkaW5cdTAwRTJtaWNvXG4gICAgICAnQHJhZGl4LXVpL3JlYWN0LXJhZGlvLWdyb3VwJyxcbiAgICAgICdAcmFkaXgtdWkvcmVhY3QtZGlhbG9nJyxcbiAgICAgICdAcmFkaXgtdWkvcmVhY3QtZHJvcGRvd24tbWVudScsXG4gICAgICAnQHJhZGl4LXVpL3JlYWN0LXNlbGVjdCcsXG4gICAgICAnQHJhZGl4LXVpL3JlYWN0LXRhYnMnLFxuICAgICAgJ0ByYWRpeC11aS9yZWFjdC1sYWJlbCcsXG4gICAgXSxcbiAgICBleGNsdWRlOiBbJ0B0YW5zdGFjay9yZWFjdC12aXJ0dWFsJ10sXG4gICAgLy8gRm9yXHUwMEU3YXIgcmUtb3RpbWl6YVx1MDBFN1x1MDBFM28gcXVhbmRvIG5lY2Vzc1x1MDBFMXJpb1xuICAgIGZvcmNlOiBmYWxzZSxcbiAgfSxcbiAgcGx1Z2luczogW1xuICAgIHJlYWN0KCksIFxuICAgIG1vZGUgPT09IFwiZGV2ZWxvcG1lbnRcIiAmJiBjb21wb25lbnRUYWdnZXIoKSxcbiAgICAvLyBPVElNSVpBXHUwMEM3XHUwMEMzTyBGQVNFIDM6IFBXQSBtZWxob3JhZG8gY29tIGVzdHJhdFx1MDBFOWdpYXMgZGUgY2FjaGUgYWdyZXNzaXZhc1xuICAgIFZpdGVQV0Eoe1xuICAgICAgcmVnaXN0ZXJUeXBlOiAnYXV0b1VwZGF0ZScsXG4gICAgICBpbmNsdWRlQXNzZXRzOiBbJ2Zhdmljb24uaWNvJywgJ3JvYm90cy50eHQnLCAnKi5wbmcnLCAnKi5zdmcnXSxcbiAgICAgIG1hbmlmZXN0OiB7XG4gICAgICAgIG5hbWU6ICdCYXJcdTAwRTNvIEh1YiAtIFNpc3RlbWEgZGUgR2VzdFx1MDBFM28nLFxuICAgICAgICBzaG9ydF9uYW1lOiAnQmFyXHUwMEUzbyBIdWInLFxuICAgICAgICBkZXNjcmlwdGlvbjogJ1Npc3RlbWEgZGUgR2VzdFx1MDBFM28gRW1wcmVzYXJpYWwgZG8gR3J1cG8gQmFyXHUwMEUzbycsXG4gICAgICAgIHRoZW1lX2NvbG9yOiAnIzJkOWQ1ZicsXG4gICAgICAgIGJhY2tncm91bmRfY29sb3I6ICcjZmZmZmZmJyxcbiAgICAgICAgZGlzcGxheTogJ3N0YW5kYWxvbmUnLFxuICAgICAgICBzY29wZTogJy8nLFxuICAgICAgICBzdGFydF91cmw6ICcvJyxcbiAgICAgICAgaWNvbnM6IFtcbiAgICAgICAgICB7XG4gICAgICAgICAgICBzcmM6ICcvcGxhY2Vob2xkZXIuc3ZnJyxcbiAgICAgICAgICAgIHNpemVzOiAnMTkyeDE5MicsXG4gICAgICAgICAgICB0eXBlOiAnaW1hZ2Uvc3ZnK3htbCcsXG4gICAgICAgICAgICBwdXJwb3NlOiAnYW55IG1hc2thYmxlJ1xuICAgICAgICAgIH0sXG4gICAgICAgICAge1xuICAgICAgICAgICAgc3JjOiAnL3BsYWNlaG9sZGVyLnN2ZycsXG4gICAgICAgICAgICBzaXplczogJzUxMng1MTInLFxuICAgICAgICAgICAgdHlwZTogJ2ltYWdlL3N2Zyt4bWwnLFxuICAgICAgICAgICAgcHVycG9zZTogJ2FueSBtYXNrYWJsZSdcbiAgICAgICAgICB9XG4gICAgICAgIF1cbiAgICAgIH0sXG4gICAgICB3b3JrYm94OiB7XG4gICAgICAgIC8vIEF1bWVudGFyIGxpbWl0ZSBkZSB0YW1hbmhvIGRlIGFycXVpdm8gcGFyYSBjYWNoZVxuICAgICAgICBtYXhpbXVtRmlsZVNpemVUb0NhY2hlSW5CeXRlczogMyAqIDEwMjQgKiAxMDI0LCAvLyAzIE1CXG4gICAgICAgIC8vIENhY2hlIGRlIGFzc2V0cyBlc3RcdTAwRTF0aWNvc1xuICAgICAgICBnbG9iUGF0dGVybnM6IFsnKiovKi57anMsY3NzLGh0bWwsaWNvLHBuZyxzdmcsd29mZjIsdHRmfSddLFxuICAgICAgICAvLyBFc3RyYXRcdTAwRTlnaWFzIGRlIGNhY2hlIG90aW1pemFkYXNcbiAgICAgICAgcnVudGltZUNhY2hpbmc6IFtcbiAgICAgICAgICAvLyBBUEkgU3VwYWJhc2UgLSBOZXR3b3JrIEZpcnN0IGNvbSBmYWxsYmFja1xuICAgICAgICAgIHtcbiAgICAgICAgICAgIHVybFBhdHRlcm46IC9eaHR0cHM6XFwvXFwvc29hYWptbHRoemV3Z2RxbGN3dWpcXC5zdXBhYmFzZVxcLmNvXFwvcmVzdFxcLy4qJC8sXG4gICAgICAgICAgICBoYW5kbGVyOiAnTmV0d29ya0ZpcnN0JyxcbiAgICAgICAgICAgIG9wdGlvbnM6IHtcbiAgICAgICAgICAgICAgY2FjaGVOYW1lOiAnc3VwYWJhc2UtYXBpLWNhY2hlJyxcbiAgICAgICAgICAgICAgZXhwaXJhdGlvbjoge1xuICAgICAgICAgICAgICAgIG1heEVudHJpZXM6IDIwMCxcbiAgICAgICAgICAgICAgICBtYXhBZ2VTZWNvbmRzOiA1ICogNjAgLy8gNSBtaW51dG9zXG4gICAgICAgICAgICAgIH0sXG4gICAgICAgICAgICAgIG5ldHdvcmtUaW1lb3V0U2Vjb25kczogMTAsXG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSxcbiAgICAgICAgICAvLyBTdG9yYWdlIFN1cGFiYXNlIC0gQ2FjaGUgRmlyc3QgcGFyYSBpbWFnZW5zXG4gICAgICAgICAge1xuICAgICAgICAgICAgdXJsUGF0dGVybjogL15odHRwczpcXC9cXC9zb2Fham1sdGh6ZXdnZHFsY3d1alxcLnN1cGFiYXNlXFwuY29cXC9zdG9yYWdlXFwvLiokLyxcbiAgICAgICAgICAgIGhhbmRsZXI6ICdDYWNoZUZpcnN0JyxcbiAgICAgICAgICAgIG9wdGlvbnM6IHtcbiAgICAgICAgICAgICAgY2FjaGVOYW1lOiAnc3VwYWJhc2Utc3RvcmFnZS1jYWNoZScsXG4gICAgICAgICAgICAgIGV4cGlyYXRpb246IHtcbiAgICAgICAgICAgICAgICBtYXhFbnRyaWVzOiA1MDAsXG4gICAgICAgICAgICAgICAgbWF4QWdlU2Vjb25kczogMzAgKiAyNCAqIDYwICogNjAgLy8gMzAgZGlhc1xuICAgICAgICAgICAgICB9LFxuICAgICAgICAgICAgICBjYWNoZWFibGVSZXNwb25zZToge1xuICAgICAgICAgICAgICAgIHN0YXR1c2VzOiBbMCwgMjAwXVxuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSxcbiAgICAgICAgICAvLyBFZGdlIEZ1bmN0aW9ucyAtIE5ldHdvcmsgRmlyc3RcbiAgICAgICAgICB7XG4gICAgICAgICAgICB1cmxQYXR0ZXJuOiAvXmh0dHBzOlxcL1xcL3NvYWFqbWx0aHpld2dkcWxjd3VqXFwuZnVuY3Rpb25zXFwuc3VwYWJhc2VcXC5jb1xcLy4qJC8sXG4gICAgICAgICAgICBoYW5kbGVyOiAnTmV0d29ya0ZpcnN0JyxcbiAgICAgICAgICAgIG9wdGlvbnM6IHtcbiAgICAgICAgICAgICAgY2FjaGVOYW1lOiAnZWRnZS1mdW5jdGlvbnMtY2FjaGUnLFxuICAgICAgICAgICAgICBleHBpcmF0aW9uOiB7XG4gICAgICAgICAgICAgICAgbWF4RW50cmllczogNTAsXG4gICAgICAgICAgICAgICAgbWF4QWdlU2Vjb25kczogMiAqIDYwIC8vIDIgbWludXRvc1xuICAgICAgICAgICAgICB9XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSxcbiAgICAgICAgICAvLyBHb29nbGUgRm9udHMgLSBDYWNoZSBGaXJzdFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHVybFBhdHRlcm46IC9eaHR0cHM6XFwvXFwvZm9udHNcXC5nb29nbGVhcGlzXFwuY29tXFwvLiovLFxuICAgICAgICAgICAgaGFuZGxlcjogJ0NhY2hlRmlyc3QnLFxuICAgICAgICAgICAgb3B0aW9uczoge1xuICAgICAgICAgICAgICBjYWNoZU5hbWU6ICdnb29nbGUtZm9udHMtY2FjaGUnLFxuICAgICAgICAgICAgICBleHBpcmF0aW9uOiB7XG4gICAgICAgICAgICAgICAgbWF4RW50cmllczogMjAsXG4gICAgICAgICAgICAgICAgbWF4QWdlU2Vjb25kczogMzY1ICogMjQgKiA2MCAqIDYwIC8vIDEgYW5vXG4gICAgICAgICAgICAgIH1cbiAgICAgICAgICAgIH1cbiAgICAgICAgICB9LFxuICAgICAgICAgIC8vIEltYWdlbnMgZXh0ZXJuYXMgLSBDYWNoZSBGaXJzdFxuICAgICAgICAgIHtcbiAgICAgICAgICAgIHVybFBhdHRlcm46IC9cXC4oPzpwbmd8anBnfGpwZWd8c3ZnfGdpZnx3ZWJwKSQvLFxuICAgICAgICAgICAgaGFuZGxlcjogJ0NhY2hlRmlyc3QnLFxuICAgICAgICAgICAgb3B0aW9uczoge1xuICAgICAgICAgICAgICBjYWNoZU5hbWU6ICdpbWFnZXMtY2FjaGUnLFxuICAgICAgICAgICAgICBleHBpcmF0aW9uOiB7XG4gICAgICAgICAgICAgICAgbWF4RW50cmllczogMzAwLFxuICAgICAgICAgICAgICAgIG1heEFnZVNlY29uZHM6IDMwICogMjQgKiA2MCAqIDYwIC8vIDMwIGRpYXNcbiAgICAgICAgICAgICAgfVxuICAgICAgICAgICAgfVxuICAgICAgICAgIH1cbiAgICAgICAgXSxcbiAgICAgICAgLy8gUHJcdTAwRTktY2FjaGUgZGUgcm90YXMgY3JcdTAwRUR0aWNhc1xuICAgICAgICBuYXZpZ2F0ZUZhbGxiYWNrOiAnL2luZGV4Lmh0bWwnLFxuICAgICAgICBuYXZpZ2F0ZUZhbGxiYWNrRGVueWxpc3Q6IFsvXlxcL2FwaS8sIC9eXFwvYXV0aC9dLFxuICAgICAgfVxuICAgIH0pXG4gIF0uZmlsdGVyKEJvb2xlYW4pLFxuICByZXNvbHZlOiB7XG4gICAgYWxpYXM6IHtcbiAgICAgIFwiQFwiOiBwYXRoLnJlc29sdmUoX19kaXJuYW1lLCBcIi4vc3JjXCIpLFxuICAgICAgXCJAdWlcIjogcGF0aC5yZXNvbHZlKF9fZGlybmFtZSwgXCIuL3BhY2thZ2VzL3VpXCIpLFxuICAgICAgXCJAbGliXCI6IHBhdGgucmVzb2x2ZShfX2Rpcm5hbWUsIFwiLi9wYWNrYWdlcy9saWJcIiksICBcbiAgICAgIFwiQGRiXCI6IHBhdGgucmVzb2x2ZShfX2Rpcm5hbWUsIFwiLi9wYWNrYWdlcy9kYlwiKSxcbiAgICB9LFxuICAgIC8vIENPUlJFXHUwMEM3XHUwMEMzTzogR2FyYW50aXIgdW1hIFx1MDBGQW5pY2EgaW5zdFx1MDBFMm5jaWEgZG8gUmVhY3QgKGV2aXRhIFJlYWN0Q3VycmVudERpc3BhdGNoZXIgZXJyb3IpXG4gICAgZGVkdXBlOiBbJ3JlYWN0JywgJ3JlYWN0LWRvbSddLFxuICB9LFxufSkpO1xuIl0sCiAgIm1hcHBpbmdzIjogIjtBQUF1UixTQUFTLG9CQUFvQjtBQUNwVCxPQUFPLFdBQVc7QUFDbEIsT0FBTyxVQUFVO0FBQ2pCLFNBQVMsdUJBQXVCO0FBQ2hDLFNBQVMsZUFBZTtBQUp4QixJQUFNLG1DQUFtQztBQU96QyxJQUFPLHNCQUFRLGFBQWEsQ0FBQyxFQUFFLEtBQUssT0FBTztBQUFBLEVBQ3pDLFFBQVE7QUFBQSxJQUNOLE1BQU07QUFBQSxJQUNOLE1BQU07QUFBQSxFQUNSO0FBQUE7QUFBQSxFQUVBLE9BQU87QUFBQSxJQUNMLFFBQVE7QUFBQSxJQUNSLFFBQVE7QUFBQSxJQUNSLGVBQWU7QUFBQSxNQUNiLFVBQVU7QUFBQSxRQUNSLGNBQWMsU0FBUztBQUFBO0FBQUEsUUFDdkIsZUFBZTtBQUFBLFFBQ2YsWUFBWSxTQUFTLGVBQWUsQ0FBQyxlQUFlLGNBQWMsSUFBSSxDQUFDO0FBQUEsTUFDekU7QUFBQSxJQUNGO0FBQUEsSUFDQSxlQUFlO0FBQUEsTUFDYixRQUFRO0FBQUE7QUFBQTtBQUFBO0FBQUE7QUFBQTtBQUFBO0FBQUEsTUFPUjtBQUFBLElBQ0Y7QUFBQTtBQUFBLElBRUEsdUJBQXVCO0FBQUEsSUFDdkIsY0FBYztBQUFBLElBQ2QsV0FBVyxTQUFTO0FBQUEsRUFDdEI7QUFBQTtBQUFBLEVBRUEsY0FBYztBQUFBLElBQ1osU0FBUztBQUFBLE1BQ1A7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQTtBQUFBLE1BRUE7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLE1BQ0E7QUFBQSxNQUNBO0FBQUEsTUFDQTtBQUFBLElBQ0Y7QUFBQSxJQUNBLFNBQVMsQ0FBQyx5QkFBeUI7QUFBQTtBQUFBLElBRW5DLE9BQU87QUFBQSxFQUNUO0FBQUEsRUFDQSxTQUFTO0FBQUEsSUFDUCxNQUFNO0FBQUEsSUFDTixTQUFTLGlCQUFpQixnQkFBZ0I7QUFBQTtBQUFBLElBRTFDLFFBQVE7QUFBQSxNQUNOLGNBQWM7QUFBQSxNQUNkLGVBQWUsQ0FBQyxlQUFlLGNBQWMsU0FBUyxPQUFPO0FBQUEsTUFDN0QsVUFBVTtBQUFBLFFBQ1IsTUFBTTtBQUFBLFFBQ04sWUFBWTtBQUFBLFFBQ1osYUFBYTtBQUFBLFFBQ2IsYUFBYTtBQUFBLFFBQ2Isa0JBQWtCO0FBQUEsUUFDbEIsU0FBUztBQUFBLFFBQ1QsT0FBTztBQUFBLFFBQ1AsV0FBVztBQUFBLFFBQ1gsT0FBTztBQUFBLFVBQ0w7QUFBQSxZQUNFLEtBQUs7QUFBQSxZQUNMLE9BQU87QUFBQSxZQUNQLE1BQU07QUFBQSxZQUNOLFNBQVM7QUFBQSxVQUNYO0FBQUEsVUFDQTtBQUFBLFlBQ0UsS0FBSztBQUFBLFlBQ0wsT0FBTztBQUFBLFlBQ1AsTUFBTTtBQUFBLFlBQ04sU0FBUztBQUFBLFVBQ1g7QUFBQSxRQUNGO0FBQUEsTUFDRjtBQUFBLE1BQ0EsU0FBUztBQUFBO0FBQUEsUUFFUCwrQkFBK0IsSUFBSSxPQUFPO0FBQUE7QUFBQTtBQUFBLFFBRTFDLGNBQWMsQ0FBQywwQ0FBMEM7QUFBQTtBQUFBLFFBRXpELGdCQUFnQjtBQUFBO0FBQUEsVUFFZDtBQUFBLFlBQ0UsWUFBWTtBQUFBLFlBQ1osU0FBUztBQUFBLFlBQ1QsU0FBUztBQUFBLGNBQ1AsV0FBVztBQUFBLGNBQ1gsWUFBWTtBQUFBLGdCQUNWLFlBQVk7QUFBQSxnQkFDWixlQUFlLElBQUk7QUFBQTtBQUFBLGNBQ3JCO0FBQUEsY0FDQSx1QkFBdUI7QUFBQSxZQUN6QjtBQUFBLFVBQ0Y7QUFBQTtBQUFBLFVBRUE7QUFBQSxZQUNFLFlBQVk7QUFBQSxZQUNaLFNBQVM7QUFBQSxZQUNULFNBQVM7QUFBQSxjQUNQLFdBQVc7QUFBQSxjQUNYLFlBQVk7QUFBQSxnQkFDVixZQUFZO0FBQUEsZ0JBQ1osZUFBZSxLQUFLLEtBQUssS0FBSztBQUFBO0FBQUEsY0FDaEM7QUFBQSxjQUNBLG1CQUFtQjtBQUFBLGdCQUNqQixVQUFVLENBQUMsR0FBRyxHQUFHO0FBQUEsY0FDbkI7QUFBQSxZQUNGO0FBQUEsVUFDRjtBQUFBO0FBQUEsVUFFQTtBQUFBLFlBQ0UsWUFBWTtBQUFBLFlBQ1osU0FBUztBQUFBLFlBQ1QsU0FBUztBQUFBLGNBQ1AsV0FBVztBQUFBLGNBQ1gsWUFBWTtBQUFBLGdCQUNWLFlBQVk7QUFBQSxnQkFDWixlQUFlLElBQUk7QUFBQTtBQUFBLGNBQ3JCO0FBQUEsWUFDRjtBQUFBLFVBQ0Y7QUFBQTtBQUFBLFVBRUE7QUFBQSxZQUNFLFlBQVk7QUFBQSxZQUNaLFNBQVM7QUFBQSxZQUNULFNBQVM7QUFBQSxjQUNQLFdBQVc7QUFBQSxjQUNYLFlBQVk7QUFBQSxnQkFDVixZQUFZO0FBQUEsZ0JBQ1osZUFBZSxNQUFNLEtBQUssS0FBSztBQUFBO0FBQUEsY0FDakM7QUFBQSxZQUNGO0FBQUEsVUFDRjtBQUFBO0FBQUEsVUFFQTtBQUFBLFlBQ0UsWUFBWTtBQUFBLFlBQ1osU0FBUztBQUFBLFlBQ1QsU0FBUztBQUFBLGNBQ1AsV0FBVztBQUFBLGNBQ1gsWUFBWTtBQUFBLGdCQUNWLFlBQVk7QUFBQSxnQkFDWixlQUFlLEtBQUssS0FBSyxLQUFLO0FBQUE7QUFBQSxjQUNoQztBQUFBLFlBQ0Y7QUFBQSxVQUNGO0FBQUEsUUFDRjtBQUFBO0FBQUEsUUFFQSxrQkFBa0I7QUFBQSxRQUNsQiwwQkFBMEIsQ0FBQyxVQUFVLFNBQVM7QUFBQSxNQUNoRDtBQUFBLElBQ0YsQ0FBQztBQUFBLEVBQ0gsRUFBRSxPQUFPLE9BQU87QUFBQSxFQUNoQixTQUFTO0FBQUEsSUFDUCxPQUFPO0FBQUEsTUFDTCxLQUFLLEtBQUssUUFBUSxrQ0FBVyxPQUFPO0FBQUEsTUFDcEMsT0FBTyxLQUFLLFFBQVEsa0NBQVcsZUFBZTtBQUFBLE1BQzlDLFFBQVEsS0FBSyxRQUFRLGtDQUFXLGdCQUFnQjtBQUFBLE1BQ2hELE9BQU8sS0FBSyxRQUFRLGtDQUFXLGVBQWU7QUFBQSxJQUNoRDtBQUFBO0FBQUEsSUFFQSxRQUFRLENBQUMsU0FBUyxXQUFXO0FBQUEsRUFDL0I7QUFDRixFQUFFOyIsCiAgIm5hbWVzIjogW10KfQo=
