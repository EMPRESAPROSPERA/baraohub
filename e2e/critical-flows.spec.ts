import { expect, test } from '@playwright/test';

/**
 * Testes E2E para Fluxos Críticos do Barão Hub
 * 
 * Cobre:
 * - Login de usuário
 * - Criação de orçamento (Madeiras)
 * - Aprovação de orçamento com preview PDF
 * - Verificação de propagação para Produção
 */

test.describe('Fluxo Crítico: Login → Orçamento → Produção', () => {
  
  test.beforeEach(async ({ page }) => {
    // Navegar para página de login
    await page.goto('/auth');
  });

  test('deve permitir login com credenciais válidas', async ({ page }) => {
    // Preencher formulário de login
    await page.fill('input[type="email"]', process.env.TEST_USER_EMAIL || 'admin@barao.com.br');
    await page.fill('input[type="password"]', process.env.TEST_USER_PASSWORD || 'test123');
    
    // Clicar em entrar
    await page.click('button:has-text("Entrar")');
    
    // Aguardar redirecionamento para dashboard
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });
    
    // Verificar que o usuário está autenticado
    await expect(page.locator('text=Dashboard')).toBeVisible();
  });

  test('fluxo completo: criar orçamento → aprovar → verificar produção', async ({ page }) => {
    // 1. Login
    await page.fill('input[type="email"]', process.env.TEST_USER_EMAIL || 'admin@barao.com.br');
    await page.fill('input[type="password"]', process.env.TEST_USER_PASSWORD || 'test123');
    await page.click('button:has-text("Entrar")');
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });

    // 2. Navegar para módulo Comercial
    await page.click('text=Comercial');
    await expect(page).toHaveURL(/\/comercial/);
    
    // Aguardar carregamento completo
    await page.waitForLoadState('networkidle');

    // 3. Criar novo orçamento
    const createButton = page.locator('button:has-text("Novo Orçamento")').first();
    await expect(createButton).toBeVisible({ timeout: 5000 });
    await createButton.click();

    // Preencher formulário de orçamento
    // (Assumindo que um cliente de teste já existe)
    await page.click('text=Selecionar Cliente');
    await page.click('text=Cliente Teste'); // Ajustar nome conforme dados de teste
    
    // Adicionar item ao orçamento
    await page.click('button:has-text("Adicionar Item")');
    await page.fill('input[placeholder*="Nome do produto"]', 'Madeira de Teste');
    await page.fill('input[placeholder*="Quantidade"]', '10');
    await page.fill('input[placeholder*="Preço"]', '150.00');
    
    // Salvar orçamento
    await page.click('button:has-text("Salvar Orçamento")');
    
    // Aguardar confirmação de criação
    await expect(page.locator('text=Orçamento criado com sucesso')).toBeVisible({ timeout: 5000 });

    // 4. Marcar orçamento como ganho (com preview PDF)
    const approveButton = page.locator('button:has-text("Marcar como Ganho")').first();
    await approveButton.click();
    
    // Aguardar modal de preview PDF aparecer
    await expect(page.locator('text=Preview do Orçamento')).toBeVisible({ timeout: 5000 });
    
    // Verificar que o iframe ou preview PDF está presente
    const pdfPreview = page.locator('iframe[title*="PDF"]').or(page.locator('[data-testid="pdf-preview"]'));
    await expect(pdfPreview).toBeVisible({ timeout: 8000 });
    
    // Confirmar aprovação após preview
    await page.click('button:has-text("Confirmar Aprovação")');
    
    // Aguardar feedback de sucesso
    await expect(page.locator('text=Orçamento aprovado')).toBeVisible({ timeout: 5000 });

    // 5. Navegar para módulo de Produção
    await page.click('text=Produção');
    await expect(page).toHaveURL(/\/producao/);
    await page.waitForLoadState('networkidle');

    // 6. Verificar que ordem de produção foi criada
    await expect(page.locator('text=Madeira de Teste')).toBeVisible({ timeout: 10000 });
    
    // Verificar status da ordem
    const orderStatus = page.locator('text=aguardando').or(page.locator('text=Aguardando'));
    await expect(orderStatus).toBeVisible();
  });

  test('deve exibir mensagem de erro para credenciais inválidas', async ({ page }) => {
    // Tentar login com credenciais incorretas
    await page.fill('input[type="email"]', 'invalido@test.com');
    await page.fill('input[type="password"]', 'senhaerrada');
    await page.click('button:has-text("Entrar")');
    
    // Verificar mensagem de erro
    await expect(page.locator('text=Credenciais inválidas').or(page.locator('text=Email ou senha incorretos'))).toBeVisible({ timeout: 5000 });
  });

  test('deve permitir logout após autenticação', async ({ page }) => {
    // Login
    await page.fill('input[type="email"]', process.env.TEST_USER_EMAIL || 'admin@barao.com.br');
    await page.fill('input[type="password"]', process.env.TEST_USER_PASSWORD || 'test123');
    await page.click('button:has-text("Entrar")');
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10000 });

    // Clicar em menu de usuário
    await page.click('[data-testid="user-menu"]').catch(() => page.click('button:has-text("Perfil")'));
    
    // Clicar em logout
    await page.click('text=Sair');
    
    // Verificar redirecionamento para login
    await expect(page).toHaveURL(/\/auth/);
  });
});

/**
 * Para executar os testes:
 * 
 * ```bash
 * # Instalar Playwright (primeira vez)
 * npx playwright install
 * 
 * # Executar todos os testes E2E
 * npm run test:e2e
 * # ou
 * npx playwright test
 * 
 * # Executar em modo UI (visual)
 * npx playwright test --ui
 * 
 * # Executar apenas um teste específico
 * npx playwright test -g "fluxo completo"
 * 
 * # Ver relatório após execução
 * npx playwright show-report
 * ```
 * 
 * **Configuração de Ambiente:**
 * Criar arquivo `.env.test` com:
 * ```
 * TEST_USER_EMAIL=admin@barao.com.br
 * TEST_USER_PASSWORD=sua_senha_de_teste
 * PLAYWRIGHT_TEST_BASE_URL=http://localhost:8080
 * ```
 */
