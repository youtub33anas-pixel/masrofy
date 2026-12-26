const { test, expect } = require('@playwright/test');

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.waitForTimeout(2500);
  const skip = page.locator('#skipIntro');
  if (await skip.isVisible()) await skip.click();
  await expect(page.locator('#appShell')).toBeVisible();
});

test('first launch renders the dashboard and persists onboarding', async ({ page }) => {
  await expect(page.locator('#screen .heading')).toHaveText('ملخص أموالك');
  await page.reload();
  await expect(page.locator('#appShell')).toBeVisible();
  await expect(page.locator('#screen .heading')).toHaveText('ملخص أموالك');
});

test('income and expense update balances and category budget', async ({ page }) => {
  await page.locator('#screen [data-action="income"]').first().click();
  await page.locator('#amount').fill('5000');
  await page.locator('#title').fill('راتب تجريبي');
  await page.locator('#modalSave').click();
  await expect(page.locator('.balance')).toContainText('5,000');

  await page.locator('#screen [data-action="expense"]').first().click();
  await page.locator('#amount').fill('250');
  await page.locator('#title').fill('مشتريات تجريبية');
  await page.locator('#category').selectOption('food');
  await page.locator('#modalSave').click();

  await page.locator('#tabbar [data-tab="budgets"]').click();
  await expect(page.locator('#screen')).toContainText('250 / 2,000');
  await page.reload();
  await page.locator('#tabbar [data-tab="budgets"]').click();
  await expect(page.locator('#screen .heading')).toHaveText('الميزانيات');
});
