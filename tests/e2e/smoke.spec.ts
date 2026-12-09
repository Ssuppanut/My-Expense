import { expect, test, type Page } from '@playwright/test';

async function readTotal(page: Page): Promise<number> {
  const text = (await page.getByTestId('month-total').textContent()) ?? '';
  return Number(text.replace(/[^0-9.]/g, ''));
}

test('load sample data, quick add an expense, then undo it', async ({ page }) => {
  await page.goto('/');

  // Empty database shows the sample data button.
  await page.getByRole('button', { name: 'โหลดข้อมูลตัวอย่าง' }).click();
  await expect(page.getByTestId('month-total')).toBeVisible();
  const before = await readTotal(page);
  expect(before).toBeGreaterThan(0);

  // Quick add: amount + one category tap saves immediately.
  await page.getByRole('button', { name: 'เพิ่มรายจ่าย', exact: true }).click();
  const keypad = page.getByRole('group', { name: 'แป้นตัวเลข' });
  for (const key of ['1', '2', '3'])
    await keypad.getByRole('button', { name: key, exact: true }).click();
  await page.getByRole('button', { name: 'จุดทศนิยม' }).click();
  await keypad.getByRole('button', { name: '5', exact: true }).click();
  await expect(page.getByTestId('amount-display')).toHaveText('฿123.5');
  await page.getByRole('radio', { name: 'อาหาร' }).click();

  // Toast confirms and the dashboard total updates.
  const toast = page.getByText('บันทึกแล้ว');
  await expect(toast).toBeVisible();
  await expect.poll(() => readTotal(page)).toBeCloseTo(before + 123.5, 2);

  // Undo deletes it again.
  await page.getByRole('button', { name: 'เลิกทำ' }).click();
  await expect.poll(() => readTotal(page)).toBeCloseTo(before, 2);
});
