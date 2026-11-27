/**
 * Captures the 6 high-signal redesign screenshots when SCREENSHOTS=1.
 * Run: SCREENSHOTS=1 npx playwright test e2e/screenshots.spec.ts
 */
import { test } from '@playwright/test';
import { openApp } from '@x10/shared/e2e';

const LEAD = 'demo-lead';

async function dismissBanner(page: import('@playwright/test').Page) {
  await page.getByTestId('demo-banner').getByRole('button').first().click().catch(() => undefined);
}

test.describe('As-Built Plan screenshots', () => {
  test('desktop light stage + lens + tool', async ({ page }, info) => {
    test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to capture screenshots');
    test.skip(info.project.name !== 'desktop', 'desktop only');

    await page.emulateMedia({ colorScheme: 'light' });
    await openApp(page, '/', LEAD);
    await dismissBanner(page);
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'docs/redesign/desktop-light-stage.png' });

    // Switch lens to Slip + focus a Today item
    await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Slip/ }).click();
    await page.getByRole('button', { name: /slipped/i }).first().click();
    await page.waitForTimeout(600);
    await page.screenshot({ path: 'docs/redesign/desktop-lens.png' });

    // Tool screen (Reliability report)
    await page.getByRole('link', { name: 'Reliability' }).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: 'docs/redesign/desktop-tool.png', fullPage: true });
  });

  test('desktop dark stage', async ({ page }, info) => {
    test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to capture screenshots');
    test.skip(info.project.name !== 'desktop', 'desktop only');

    await page.emulateMedia({ colorScheme: 'dark' });
    await openApp(page, '/', LEAD);
    await dismissBanner(page);
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'docs/redesign/desktop-dark-stage.png' });
  });

  test('phone light stage', async ({ page }, info) => {
    test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to capture screenshots');
    test.skip(info.project.name !== 'phone', 'phone only');

    await page.emulateMedia({ colorScheme: 'light' });
    await openApp(page, '/', LEAD);
    await dismissBanner(page);
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'docs/redesign/phone-light-stage.png' });
  });

  test('phone dark stage', async ({ page }, info) => {
    test.skip(!process.env.SCREENSHOTS, 'Set SCREENSHOTS=1 to capture screenshots');
    test.skip(info.project.name !== 'phone', 'phone only');

    await page.emulateMedia({ colorScheme: 'dark' });
    await openApp(page, '/', LEAD);
    await dismissBanner(page);
    await page.waitForTimeout(800);
    await page.screenshot({ path: 'docs/redesign/phone-dark-stage.png' });
  });
});
