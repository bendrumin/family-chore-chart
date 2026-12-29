import { expect, test } from '@playwright/test'

for (const width of [320, 768, 1280]) {
  test(`homepage demo and shared screen instructions at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 840 })
    await page.goto('/')
    const demo = page.getByRole('region', { name: 'Try a sample chore chart' })
    const dog = demo.getByRole('button', { name: 'Feed the dog' })
    await expect(demo.getByRole('status')).toHaveText('1 of 3 done')
    await dog.click()
    await expect(dog).toHaveAttribute('aria-pressed', 'true')
    await demo.getByRole('button', { name: 'Pack your bag' }).click()
    await expect(demo.getByRole('status')).toHaveText('All done for today!')
    await dog.click()
    await expect(demo.getByRole('status')).toHaveText('2 of 3 done')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await page.getByRole('link', { name: /Set up a shared screen/ }).click()
    await expect(page).toHaveURL(/\/how-to#shared-screen$/)
    const guide = page.locator('#shared-screen')
    await expect(guide.getByRole('heading')).toBeInViewport()
    await expect(guide).toContainText('Samsung Family Hub')
    await expect(guide).toContainText('chorestar.app/kid-login')
    await expect(guide.getByRole('link', { name: 'Open kid login' })).toHaveAttribute('href', '/kid-login')
    await guide.getByRole('link', { name: 'Shared screen FAQ' }).click()
    // The dev server may need to compile the FAQ on first navigation.
    await expect(page).toHaveURL(/\/faq#shared-screens$/, { timeout: 15_000 })
    await expect(page.locator('#shared-screens h2')).toBeInViewport()
  })
}

test('search, filter, clear and follow the instructions from the FAQ', async ({ page }) => {
  await page.goto('/faq')
  const main = page.getByRole('main')
  const search = main.getByRole('searchbox')
  await search.fill('fridge SAMSUNG')
  await expect(main.locator('details')).toHaveCount(1)
  await main.locator('summary').click()
  await expect(main.getByText(/bookmark the login page/i)).toBeVisible()
  await expect(main.getByRole('link', { name: 'View instructions' })).toHaveAttribute('href', '/how-to#shared-screen')
  await search.fill('unmatched-search-phrase')
  await main.getByRole('button', { name: 'Clear filters' }).click()
  await expect(search).toHaveValue('')
  await main.getByRole('button', { name: 'Shared Screens' }).click()
  await expect(main.getByRole('heading', { level: 2, name: 'Account' })).toHaveCount(0)
  await main.getByText('How do siblings switch on the same device?').click()
  await expect(main.getByText(/Tap Logout in Kid Mode/)).toBeVisible()
})

test('all published guides have working anchors and matching structured steps', async ({ page }) => {
  await page.goto('/how-to')
  const guides = await page.locator('main section[id]').evaluateAll(sections =>
    sections.map(section => ({ id: section.id, count: section.querySelectorAll('ol > li').length })))
  const items = await page.locator('script[type="application/ld+json"]').evaluateAll(scripts =>
    scripts.map(s => JSON.parse(s.textContent || '{}')).find(s => s['@type'] === 'ItemList')?.itemListElement)
  expect(items).toHaveLength(guides.length)
  for (const [index, guide] of guides.entries()) {
    expect(new URL(items[index].url).hash).toBe(`#${guide.id}`)
    expect(items[index].step).toHaveLength(guide.count)
    await expect(page.locator(`main nav a[href="#${guide.id}"]`).first()).toBeAttached()
  }
})
