import { PET_ITEMS } from '../../lib/pets/catalog'
import { expect, test } from '@playwright/test'

test('sample family unlocks a keepsake and shares progress without account writes', async ({ page }) => {
  const writes: string[] = []
  page.on('request', req => {
    if (req.method() !== 'GET' && req.url().includes('/api/')) writes.push(req.url())
  })
  await page.goto('/premium-preview')
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await expect(page.getByText('98 / 100 family chores')).toBeVisible()
  await page.getByText('Water the plants').click()
  await click('Customize')
  await page.getByLabel('Display chores').selectOption('Leo')
  await page.getByLabel('Family theme').selectOption('ocean')
  await page.getByLabel('Time of day').selectOption('Night')
  await expect(page.getByText(/Sunny is dreaming/)).toBeVisible()
  await click('Display')
  await expect(page.getByText('Water the plants')).toHaveCount(0)
  await expect(page.getByText('ChoreStar Premium')).toHaveCount(0)
  await page.getByText('Set the table').click()
  await expect(page.getByText('Adventure unlocked!')).toBeVisible()
  await click('Exit display')
  await expect(page.getByText('26 chores together')).toBeVisible()
  await click('Customize')
  await page.getByLabel('Sample milestone').selectOption('1000')
  await expect(page.getByText('Stargazing picnic', { exact: true })).toBeVisible()
  await page.getByText('Set the table').click()
  await expect(page.getByText('Adventure unlocked!')).toHaveCount(0)
  await click('Reset demo')
  await expect(page.getByText('98 / 100 family chores')).toBeVisible()
  expect(writes).toEqual([])
})

for (const width of [320, 768, 1280]) {
  test('pet studio and dashboard fit at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/premium-preview')
    const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await fits()
    await page.getByRole('button', { name: 'Star Pets' }).click()
    await page.getByRole('button', { name: 'Owl' }).click()
    await page.getByLabel('Pet name').fill('Moonbeam')
    await page.getByRole('button', { name: 'Adopt' }).click()
    await expect(page.getByRole('heading', { name: 'Moonbeam' })).toBeVisible()
    await page.getByRole('button', { name: 'Legendary' }).click()
    await page.getByLabel('Habitat').selectOption('bedroom')
    await page.getByRole('button', { name: /Try this month/ }).click()
    await page.getByRole('button', { name: 'Nap' }).click()
    await expect(page.getByText(/Moonbeam is dreaming/)).toBeVisible()
    await fits()
    await page.getByRole('button', { name: 'Customize' }).click()
    await fits()
    await page.getByRole('button', { name: 'Display', exact: true }).click()
    await fits()
  })
}

test('all six soft portraits load and follow the adopted pet across views', async ({ page }) => {
  await page.goto('/premium-preview')
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await click('Star Pets')
  const sources = new Set<string>()
  for (const species of ['Pup', 'Kitty', 'Bunny', 'Dino', 'Panda', 'Owl']) {
    const tile = page.getByRole('button', { name: species, exact: true })
    await tile.click()
    const name = await page.getByLabel('Pet name').inputValue()
    await click('Adopt')
    const portrait = page.getByAltText(name, { exact: true })
    await expect(portrait).toBeVisible()
    await portrait.evaluate(img => (img as HTMLImageElement).decode())
    const asset = (img: HTMLImageElement) => new URL(img.src).searchParams.get('url') ?? img.src
    const source = await portrait.evaluate(asset)
    expect(source).toBe(await tile.locator('img').evaluate(asset))
    sources.add(source)
    await page.getByLabel('Accessory').selectOption('bowtie')
    await page.getByRole('combobox', { name: 'Hat', exact: true }).selectOption('wizard_hat')
    await expect(portrait).toBeVisible()
    await expect(page.locator('[data-item="bowtie"]')).toBeVisible()
    await expect(page.locator('[data-item="wizard_hat"]')).toBeVisible()
  }
  expect(sources.size).toBe(6)
  await page.getByLabel('Habitat').selectOption('bedroom')
  await expect(page.getByAltText('Nova')).toBeVisible()
  await click('Play')
  await expect(page.getByAltText('Nova')).toHaveCount(0)
  await click('Soft 3D')
  await expect(page.getByLabel('Habitat')).toHaveValue('bedroom')
  await click('Display')
  await expect(page.getByAltText('Nova')).toBeVisible()
})

test('native portraits include each catalog item and reject items in the wrong slot', async ({ request }) => {
  async function png(params: Record<string, string>) {
    const result = await request.get('/api/pets/art', { params: { species: 'pup', stage: 'adult', size: '180', ...params } })
    expect(result.status()).toBe(200)
    expect(result.headers()['content-type']).toContain('image/png')
    const data = await result.body()
    expect(data.readUInt32BE(16)).toBe(180)
    expect(data.readUInt32BE(20)).toBe(180)
    return data
  }
  const style = 'soft-v1'
  const base = await png({ style })
  expect(base.equals(await png({}))).toBe(false)
  expect(base.equals(await png({ style, accessory: 'crown', hat: 'bowtie' }))).toBe(true)
  const seen = new Set([base.toString('base64')])
  for (const item of PET_ITEMS) {
    const dressed = await png({ style, [item.slot]: item.id })
    expect(seen.has(dressed.toString('base64')), item.id).toBe(false)
    seen.add(dressed.toString('base64'))
  }
})
