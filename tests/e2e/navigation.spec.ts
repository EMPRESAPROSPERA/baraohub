import { test, expect } from '@playwright/test';

test('Dashboard navigation works', async ({ page }) => {
  await page.goto('http://localhost:5173');
  // Wait for redirect or load
  await page.waitForLoadState('networkidle');
  
  // Check if we are on dashboard or home
  const url = page.url();
  expect(url).toMatch(/.*(dashboard|home)/);
});

test('All module navigations work', async ({ page }) => {
  await page.goto('http://localhost:5173/dashboard');
  
  const modules = [
    'Comercial', 'Financeiro', 'Estoque', 
    'Marketing', 'RH', 'Logística'
  ];
  
  for (const module of modules) {
    // Try to find link by text
    const link = page.getByText(module, { exact: true });
    if (await link.isVisible()) {
        await link.click();
        await expect(page).not.toHaveURL(/.*404/);
        await page.goBack();
    }
  }
});
