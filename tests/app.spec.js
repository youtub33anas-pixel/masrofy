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
  await page.locator('#tabbar [data-tab="transactions"]').click();
  await page.locator('#txSearch').fill('مشتريات تجريبية');
  await expect(page.locator('#txResults')).toContainText('مشتريات تجريبية');
});

test('income allocation calculates percentages and validates a 100 percent total', async ({ page }) => {
  await page.locator('#tabbar [data-tab="more"]').click();
  await page.locator('#screen [data-tab="allocation"]').click();
  await expect(page.locator('#screen')).toContainText('توزيع الدخل');
  await expect(page.locator('#screen')).toContainText('50%');
  await page.locator('#screen [data-action="allocation"]').click();
  await page.locator('#needs').fill('60');
  await page.locator('#wants').fill('30');
  await page.locator('#savings').fill('10');
  await page.locator('#modalSave').click();
  await expect(page.locator('#screen')).toContainText('60%');
});

test('monthly obligations can be added with a recurrence setting', async ({ page }) => {
  await page.locator('#tabbar [data-tab="more"]').click();
  await page.locator('#screen [data-tab="obligations"]').click();
  await page.locator('#screen [data-action="obligation"]').click();
  await page.locator('#name').fill('إنترنت المنزل');
  await page.locator('#amount').fill('600');
  await page.locator('#repeat').selectOption('monthly');
  await page.locator('#modalSave').click();
  await expect(page.locator('#screen')).toContainText('إنترنت المنزل');
});

test('retired v1 local data is not retained by the new app', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('msr_v1', 'legacy-data'));
  await page.reload();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('msr_v1'))).toBeNull();
});
