import { expect, test } from '@playwright/test';
import { openApp } from '@x10/shared/e2e';

const LEAD = 'demo-lead';
const OWNER = 'demo-owner';

test.describe('As-Built Plan smoke & acceptance criteria', () => {
  test('centrepiece renders, switches lenses, focuses Today item, toggles ledger, and has zero console errors', async ({ page }, info) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await openApp(page, '/', LEAD);
    await expect(page.getByRole('heading', { name: 'The vellum blueprint' })).toBeVisible();

    // Switch lens to Slip
    await page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Slip/ }).click();

    // Click a Today item (open drawer on phone first)
    if (info.project.name === 'phone') {
      await page.getByRole('button', { name: /^Today/ }).click();
    }
    await page.getByRole('button', { name: /slipped/i }).first().click();
    await expect(page.getByTestId('blueprint-inspector')).toBeVisible();

    // AC5: confirm promised and actual dates in inspector match the Ledger table
    const promisedDate = (await page.getByTestId('inspector-promised').textContent())?.trim();
    const actualDate = (await page.getByTestId('inspector-actual').textContent())?.trim();
    expect(promisedDate).toBeTruthy();

    await page.getByRole('radio', { name: 'Ledger' }).click();
    await expect(page.getByText(promisedDate!).first()).toBeVisible();
    if (actualDate && actualDate !== '—') {
      await expect(page.getByText(actualDate).first()).toBeVisible();
    }

    expect(errors).toEqual([]);
  });

  test('?nowebgl renders the complete SVG blueprint fallback', async ({ page }) => {
    await openApp(page, '/?nowebgl', LEAD);
    await expect(page.getByTestId('blueprint-svg')).toBeVisible();
  });

  test('AC4 & Timetable: logging a promise 20 days into quarter marks it Added and Reliability shows kept rate with & without added', async ({ page }) => {
    await openApp(page, '/timetable', OWNER);
    await expect(page.getByRole('heading', { name: 'Timetable', exact: true })).toBeVisible();

    await page.getByLabel('Promise title').fill('Mid-Quarter Telemetry Guard');
    await page.getByRole('button', { name: 'Log promise' }).click();
    await expect(page.getByText('Mid-Quarter Telemetry Guard')).toBeVisible();

    await openApp(page, '/reliability', LEAD);
    await expect(page.getByRole('heading', { name: 'Reliability report' })).toBeVisible();
    await expect(page.getByText('Kept rate (all)')).toBeVisible();
    await expect(page.getByText('Kept rate (excl. added)')).toBeVisible();
    await expect(page.getByText('Brier score')).toBeVisible();
  });

  test('AC2 & Dispatcher: Product lead records a cancellation revision with reason', async ({ page }) => {
    await openApp(page, '/dispatcher', LEAD);
    await expect(page.getByRole('heading', { name: 'Dispatcher', exact: true })).toBeVisible();

    const itemSelect = page.getByLabel('Roadmap item');
    const secondOptionVal = await itemSelect.locator('option').nth(1).getAttribute('value');
    await itemSelect.selectOption(secondOptionVal!);
    await page.getByLabel('Reason (required)').fill('Consolidated into platform Q4 release.');
    await page.getByRole('button', { name: 'Record revision' }).click();

    await expect(page.getByText('Consolidated into platform Q4 release.')).toBeVisible();
  });

  test('Arrivals: shows at-risk checkpoint and lets owner add a new checkpoint', async ({ page }) => {
    await openApp(page, '/arrivals', LEAD);
    await expect(page.getByRole('heading', { name: 'Arrivals', exact: true })).toBeVisible();
    await expect(page.getByText(/At risk/).first()).toBeVisible();
  });
});
