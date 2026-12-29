import { expect, test } from '@playwright/test'

test('public pages have unique metadata, canonical URLs and sitemap entries', async ({ page, request }) => {
  const root = 'https://chorestar.app'
  const sitemap = await (await request.get('/sitemap.xml')).text()
  const robots = await (await request.get('/robots.txt')).text()
  expect(robots).toContain('Sitemap: ' + root + '/sitemap.xml')
  expect(sitemap).not.toMatch(/\/(dashboard|kid\/|pet-preview|premium-preview)/)
  const titles = new Set<string>()
  for (const path of ['', '/themes', '/how-to', '/support', '/faq']) {
    expect(sitemap).toContain('<loc>' + root + path + '</loc>')
    const response = await page.goto(path || '/')
    expect(response?.status()).toBe(200)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', root + path)
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /.{40}/)
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0)
    await expect(page.locator('h1')).toHaveCount(1)
    titles.add(await page.title())
    if (!path || path === '/faq') {
      const schema = await page.locator('script[type="application/ld+json"]').allTextContents()
      expect(schema.map(value => JSON.parse(value)).length).toBeGreaterThan(0)
    }
  }
  expect(titles.size).toBe(5)
})

test('the home page serves both brand fonts from the site', async ({ page }) => {
  await page.goto('/')
  const faces = await page.evaluate(async () => {
    const loaded = await Promise.all(['Lexend Variable', 'Fraunces Variable'].map(
      name => document.fonts.load('700 24px "' + name + '"', 'Star')
    ))
    return loaded.map(group => group.some(face => face.status === 'loaded'))
  })
  expect(faces).toEqual([true, true])
})
