import { expect, test } from '@playwright/test'
import { THEME_COLORS } from '../../lib/constants/seasonal-themes'
import { PREMIUM_THEME_IDS } from '../../lib/utils/subscription'

test('every theme previews its own artwork without saving family settings', async ({ page }) => {
  const writes: string[] = []
  page.on('request', request => {
    if (request.method() !== 'GET' && request.url().includes('/family_settings')) writes.push(request.method())
  })
  await page.goto('/themes')
  const picker = page.getByRole('group', { name: 'Family themes' })
  const sample = page.locator('.theme-sample')
  const buttons = picker.getByRole('button')
  const ids = Object.keys(THEME_COLORS)
  await expect(buttons).toHaveCount(ids.length + 1)
  await expect(picker.getByLabel('Premium theme')).toHaveCount(PREMIUM_THEME_IDS.length)
  for (const id of ids) {
    const tile = picker.locator(`button:has([style*="/themes/${id}.svg"])`)
    await tile.click()
    await expect(tile).toHaveAttribute('aria-pressed', 'true')
    await expect(sample).toHaveAttribute('data-preview', id)
    await expect(sample.locator('.family-landscape')).toHaveCSS('background-image', new RegExp('/themes/' + id + '\\.svg'))
    await page.evaluate(async theme => {
      const image = new Image()
      image.src = '/themes/' + theme + '.svg'
      await image.decode()
    }, id)
  }
  await picker.getByRole('button', { name: 'ChoreStar', exact: true }).click()
  await expect(sample.locator('.family-landscape')).toHaveCSS('background-image', /family-hills\.svg/)
  expect(writes).toEqual([])
})

test('theme gallery stays usable on a small phone in dark mode', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/themes')
  await page.getByRole('button', { name: /Lavender/ }).click()
  await expect(page.getByRole('heading', { name: 'Lavender' })).toBeInViewport()
  await expect(page.getByRole('link', { name: 'Open Appearance' })).toHaveAttribute('href', '/dashboard?settings=appearance')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})
