import { enterKidPin } from './kid-keypad';
import { test, expect } from '@playwright/test';

test.describe('Kid Login (recording flow)', () => {
  test('kid enters PIN and lands on dashboard', async ({ page }) => {
    const familyCode = process.env.TEST_FAMILY_CODE;
    const pin = process.env.TEST_CHILD_PIN;

    if (!familyCode || !pin) {
      test.skip();
      return;
    }

    await page.goto(`/kid-login/${familyCode}`);

    await expect(page.getByRole('heading', { name: /welcome/i })).toBeVisible({ timeout: 5000 });

    // Enter PIN using the numeric keypad
    await enterKidPin(page, pin, 150);
  });
});
