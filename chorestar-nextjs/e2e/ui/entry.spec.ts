import { expect, test } from '@playwright/test'

const pages = [
  ['/login', 'Welcome back'],
  ['/signup', 'Create your family'],
  ['/forgot-password', 'Reset password'],
  ['/reset-password', 'Set new password'],
  ['/resend-confirmation', 'Resend confirmation email'],
  ['/signup-success?email=sample%40example.com', 'Check your email!'],
  ['/kid-login', 'Kid Login'],
] as const

for (const colorScheme of ['light', 'dark'] as const) {
  test(`signed-out account screens share navigation and fit in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    for (const [path, title] of pages) {
      await test.step(path, async () => {
        await page.goto(path)
        const nav = page.getByRole('navigation', { name: 'Main navigation' })
        await expect(nav.getByRole('link', { name: 'Sign In' })).toBeVisible()
        const resources = nav.getByRole('button', { name: 'Resources' })
        await resources.click()
        await expect(nav.getByRole('link', { name: 'FAQ' })).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(resources).toHaveAttribute('aria-expanded', 'false')
        const main = page.getByRole('main')
        await expect(main.getByRole('heading', { name: title, level: 1 })).toBeVisible()
        await expect(main.locator('header svg[aria-hidden="true"]').last()).toBeVisible()
        await expect(page.getByRole('contentinfo')).toBeVisible()
        await page.evaluate(() => document.fonts.ready)
        for (const width of [320, 768, 1280]) {
          await page.setViewportSize({ width, height: 800 })
          await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
        }
      })
    }
  })
}

test('a parent can find password recovery and return to choose kid login', async ({ page }) => {
  await page.goto('/login')
  const main = page.getByRole('main')
  await main.getByRole('link', { name: 'Forgot password?' }).click()
  await expect(page).toHaveURL(/\/forgot-password$/)
  await main.getByRole('link', { name: /back to login/i }).click()
  await expect(page).toHaveURL(/\/login$/)
  await main.getByRole('link', { name: 'Kid login' }).click()
  await expect(main.getByLabel('Family code', { exact: true })).toBeVisible()
})
