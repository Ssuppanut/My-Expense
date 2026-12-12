import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'en-US', viewport: { width: 375, height: 740 }, hasTouch: true });

const openBills = async (page: Page) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Load sample data' }).click();
  await expect(page.getByTestId('month-total')).toBeVisible();
  await page.goto('/subscriptions');
  await expect(page.getByTestId('due-list')).toBeVisible();
};

test('changing a bill asks whether recorded expenses change too', async ({ page }) => {
  await openBills(page);
  await page.getByRole('button', { name: 'Edit Video streaming' }).tap();
  await page.getByLabel('Amount').fill('99');
  await page.getByRole('button', { name: 'Save', exact: true }).tap();

  const ask = page.getByTestId('update-charges');
  await expect(ask).toContainText('Update them too?');
  await ask.getByRole('button', { name: /^Update all/ }).tap();
  await expect(page.getByText(/^Updated \d+ expenses?$/)).toBeVisible();

  // This month's charge may not be due yet, so look at last month.
  await page.goto('/transactions?q=Video%20streaming');
  await page.getByRole('button', { name: 'Previous month' }).tap();
  await expect(page.getByText('$99.00').first()).toBeVisible();
});

test('every action of the bill menu responds, also right after the sheet opens', async ({
  page,
}) => {
  await openBills(page);
  const options = page.getByRole('button', { name: 'Options for Video streaming' });
  const sheet = page.getByTestId('menu-sheet');
  const cancel = () => page.getByRole('button', { name: 'Cancel' }).last().tap();

  for (let round = 0; round < 3; round++) {
    await options.tap();
    await sheet.getByRole('button', { name: 'Edit' }).tap();
    await expect(page.getByLabel('Amount')).toBeVisible();
    await cancel();

    await options.tap();
    await sheet.getByRole('button', { name: 'Delete' }).tap();
    await expect(page.getByRole('alertdialog')).toBeVisible();
    await cancel();
    await expect(page.getByRole('alertdialog')).toBeHidden();
  }

  await options.tap();
  await sheet.getByRole('button', { name: 'Pause' }).tap();
  await expect(page.getByText('Paused (2)')).toBeVisible();
});
