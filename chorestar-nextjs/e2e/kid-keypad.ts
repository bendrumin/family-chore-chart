import { expect, type Page } from '@playwright/test'

/** Only six digits submit automatically. Keep deliberate pacing for tutorial videos. */
export async function enterKidPin(page: Page, pin: string, paceMs = 0) {
  if (!/^\d{4,6}$/.test(pin)) throw new Error('Expected a four to six digit test PIN')
  for (const digit of pin) {
    const key = page.getByRole('button', { name: digit, exact: true })
    if (paceMs >= 500) await key.hover()
    await key.click()
    if (paceMs) await page.waitForTimeout(paceMs)
  }
  if (pin.length < 6) await page.getByTestId('kid-pin-go').click()
  await expect(page).toHaveURL(/\/kid\/[a-f0-9-]+$/, { timeout: 15_000 })
  await expect(page.getByRole('heading', { level: 1, name: /hi,/i })).toBeVisible()
}
