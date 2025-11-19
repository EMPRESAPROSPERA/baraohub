import { defineConfig, devices } from '@playwright/test';

/**
 * Configuração E2E com Playwright
 * Testes de fluxos críticos do Barão Hub
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false, // Evitar conflitos em fluxos sequenciais
  forbidOnly: !!process.env.CI, // Falhar se houver .only() em CI
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  
  use: {
    baseURL: process.env.PLAYWRIGHT_TEST_BASE_URL || 'http://localhost:8080',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:8080',
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  },
});
