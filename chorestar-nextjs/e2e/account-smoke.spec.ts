import { NOTHING_EQUIPPED, speciesOptions, wardrobe } from '../lib/pets/unlocks'
import { expect, test, type Page } from '@playwright/test'
import { enterKidPin } from './kid-keypad'

// Use the recording suite's test accounts without changing their plans or family data.
test.beforeEach(async ({ baseURL, page }) => {
  if (!baseURL || !['localhost', '127.0.0.1', '[::1]'].includes(new URL(baseURL).hostname)) {
    throw new Error('Account smoke tests require a local ChoreStar server')
  }
  page.setDefaultTimeout(15_000)
  page.setDefaultNavigationTimeout(60_000)
})

async function signInParent(page: Page, baseURL: string) {
  const { TEST_USER_EMAIL, TEST_USER_PASSWORD } = process.env
  if (!TEST_USER_EMAIL || !TEST_USER_PASSWORD) throw new Error('Missing parent test credentials')
  await page.goto('/login')
  expect(new URL(page.url()).origin).toBe(new URL(baseURL).origin)
  await page.getByLabel(/email/i).fill(TEST_USER_EMAIL)
  await page.getByLabel(/password/i).fill(TEST_USER_PASSWORD)
  await page.getByRole('button', { name: /^(sign in|log in)$/i }).click()
  await page.waitForURL('**/dashboard')
  // The URL changes before the signed-in dashboard finishes loading.
  await expect(page.getByRole('button', { name: 'Show everyone' })).toBeVisible({ timeout: 45_000 })
}

test('parent dashboard, Premium routines, settings and theme access', async ({ page, baseURL }) => {
  test.setTimeout(180_000)
  await signInParent(page, baseURL!)
  await page.getByRole('button', { name: 'Toggle navigation' }).click()
  const menu = page.getByRole('dialog', { name: 'Navigation menu' })
  await menu.getByText('Account & help', { exact: true }).click()
  await menu.getByRole('link', { name: 'Home', exact: true }).click()
  await page.waitForURL(new URL('/', baseURL!).href)
  const nav = page.getByRole('navigation', { name: /main navigation/i })
  await expect(nav.getByRole('link', { name: 'Dashboard' })).toBeVisible({ timeout: 15_000 })
  await expect(nav).not.toHaveCSS('background-color', /^(rgba\(255, 255, 255, 0\.8\)|rgba\(0, 0, 0, 0\))$/)

  await expect(page.locator('main header h1')).toBeVisible()
  const homeEdges = new Map<number, number[]>()
  for (const width of [320, 375, 768, 1280, 1600]) {
    await page.setViewportSize({ width, height: 800 })
    const home = await page.locator('main header').boundingBox()
    const title = await page.locator('main header h1').boundingBox()
    const actions = await page.locator('main a[href="/dashboard"]').first().boundingBox()
    expect(actions!.x).toBe(home!.x)
    homeEdges.set(width, [home!.x, home!.width, title!.x])
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  await page.setViewportSize({ width: 1280, height: 850 })

  await nav.getByRole('link', { name: 'Dashboard' }).click()
  await expect(page.getByRole('button', { name: 'Show everyone' })).toBeVisible({ timeout: 15_000 })
  await expect(page.getByRole('button', { name: 'New challenge' })).toBeVisible({ timeout: 15_000 })
  const chores = page.getByRole('region', { name: "Today's chores" })
  const extras = page.getByRole('complementary', { name: 'Family challenges and pets' })
  await expect(chores).toBeVisible({ timeout: 15_000 })
  for (const width of [320, 375, 768, 1280, 1600]) {
    await page.setViewportSize({ width, height: 850 })
    await expect(page.getByRole('button', { name: 'Show everyone' })).toBeVisible()
    const hero = await page.locator('.dashboard-scene').boundingBox()
    const title = await page.locator('.dashboard-content h2').first().boundingBox()
    expect([hero!.x, hero!.width, title!.x]).toEqual(homeEdges.get(width))
    const board = await chores.boundingBox()
    const side = await extras.boundingBox()
    if (width >= 1280) expect(side!.x).toBeGreaterThanOrEqual(board!.x + board!.width)
    else expect(side!.y).toBeGreaterThanOrEqual(board!.y + board!.height)
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  const recap = page.getByRole('region', { name: 'Family recap' })
  await expect(recap).toBeVisible({ timeout: 15000 })
  await recap.getByText('Family trophy shelf').click()
  await expect(recap.getByText('Loading badges…')).toHaveCount(0, { timeout: 15000 })
  await expect(recap.getByText('Try loading badges again')).toHaveCount(0)
  await recap.getByRole('button', { name: '30 days' }).click()
  await expect(recap.getByRole('button', { name: '30 days' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByText('Dashboard Studio', { exact: true }).click()
  await page.getByRole('checkbox', { name: 'Family recap' }).uncheck()
  await expect(recap).toHaveCount(0)
  const toggleMenu = page.getByRole('button', { name: 'Toggle navigation' })
  const drawer = page.getByRole('dialog', { name: 'Navigation menu' })
  await toggleMenu.click()
  await expect(drawer.getByRole('button', { name: 'Family recap' })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(toggleMenu).toBeFocused()
  await page.getByRole('button', { name: 'Reset layout' }).click()
  await expect(recap).toBeVisible()
  await toggleMenu.click()
  await drawer.getByRole('button', { name: 'Family recap' }).click()
  await expect(recap).toBeFocused()
  await expect(recap).toBeInViewport()
  const progress = page.getByRole('progressbar', { name: 'Family chores completed today' })
  const total = Number(await progress.getAttribute('aria-valuemax'))
  const done = Number(await progress.getAttribute('aria-valuenow'))
  const rows = chores.locator('article button[aria-pressed]')
  await expect(rows).toHaveCount(total)
  const left = chores.getByRole('button', { name: 'Left to do ' + (total - done), exact: true })
  await left.click()
  await expect(rows).toHaveCount(total - done)
  await expect(chores.locator('article button[aria-pressed=true]')).toHaveCount(0)
  await left.click()
  await expect(rows).toHaveCount(total)
  await chores.getByRole('button', { name: /^View .*week,/ }).first().click()
  await expect(page.locator('#tab-panel-chores')).toBeVisible()
  await page.getByRole('tab', { name: 'Routines' }).click()
  await expect(page.locator('#tab-panel-routines')).toBeVisible()
  await page.getByRole('button', { name: /add routine|new routine/i }).first().click()
  await expect(page.getByRole('heading', { name: /create new routine/i })).toBeVisible({ timeout: 15_000 })
  await expect(page.getByLabel(/what should this routine do/i)).toBeVisible({ timeout: 10_000 })
  await page.getByRole('button', { name: /homework hour/i }).click()
  await expect(page.getByText(/loaded homework hour template/i)).toBeVisible()
  // Leave the template unsaved.
  await page.goto('/dashboard?settings=family')
  const settings = page.getByRole('dialog', { name: /^settings$/i })
  await expect(settings).toBeVisible({ timeout: 15_000 })
  for (const name of ['Family', 'Chores', 'Rewards', 'Appearance', 'Insights', 'Downloads', 'Account', 'Billing']) {
    await test.step(name, async () => {
      const tab = settings.getByRole('tab', { name, exact: true })
      await tab.click()
      await expect(tab).toHaveAttribute('aria-selected', 'true')
      const panel = settings.getByRole('tabpanel', { name, exact: true })
      await expect(panel).toBeVisible()
      // Some tabs load their data or bundle after the panel opens.
      if (name === 'Insights') {
        // Analytics waits on several account queries. Verify the loaded view, not an error.
        await expect(panel.getByRole('heading', { name: /Analytics Dashboard|No Data Collected Yet/ })).toBeVisible({ timeout: 45_000 })
      } else {
        await expect(panel).toContainText(/\S/, { timeout: 15_000 })
      }
      if (name === 'Appearance') {
        await expect(panel.getByRole('button', { name: /turn (on|off) weekly report/i })).toBeVisible({ timeout: 30_000 })
        await expect(panel.getByRole('button', { name: /Ocean/i })).toBeVisible()
        await expect(panel.getByLabel('Premium theme')).toHaveCount(0)
      }
    })
  }
  await expect(settings.getByRole('heading', { name: 'Premium', exact: true })).toBeVisible()
  await expect(settings.getByText(/routine template library/i).first()).toBeVisible()
  // Simulate just the entitlement lookup in the browser. Never edit the test family's plan.
  for (const [createdAt, locks] of [['2026-10-01', 6], ['2026-01-01', 0]] as const) {
    await test.step('Free theme locks for ' + createdAt, async () => {
      const lookup = (url: URL) => url.pathname === '/rest/v1/profiles'
        && url.searchParams.get('select') === 'subscription_type,created_at'
      await page.route(lookup, route => route.request().method() === 'GET'
        ? route.fulfill({ json: [{ subscription_type: 'free', created_at: createdAt }] })
        : route.continue())
      await page.goto('/dashboard?settings=appearance')
      const panel = settings.getByRole('tabpanel', { name: 'Appearance' })
      await expect(panel.getByText(/A Sunday email/).getByText('Premium')).toBeVisible({ timeout: 15_000 })
      await expect(panel.getByLabel('Premium theme')).toHaveCount(locks)
      await page.unroute(lookup)
    })
  }

  // Render a named theme on the actual dashboard. Only substitute the read
  // response, so the test never saves a different theme to the family.
  await page.route('**/rest/v1/family_settings?**', async route => {
    const query = new URL(route.request().url()).searchParams
    if (route.request().method() !== 'GET') return route.abort()
    if (query.get('select') !== '*' || !query.has('user_id')) return route.continue()
    const response = await route.fetch()
    const rows = await response.json()
    if (!Array.isArray(rows)) return route.fulfill({ response })
    return route.fulfill({ response, json: rows.map(row => ({
      ...row, custom_theme: { seasonalTheme: 'aurora', mode: 'dark' },
    })) })
  })
  await page.goto('/dashboard')
  await expect(page.locator('.dashboard-scene')).toHaveCSS('background-image', /aurora\.svg/, { timeout: 15_000 })
  for (const width of [375, 1280]) {
    await page.setViewportSize({ width, height: 820 })
    await expect(page.getByRole('button', { name: 'Show everyone' })).toBeVisible()
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
  // Let in-flight theme reads finish before Playwright closes the page.
  await page.unrouteAll({ behavior: 'wait' })
})

test('kid can sign in on a phone and log out without ticking a chore', async ({ page, baseURL }) => {
  test.setTimeout(120_000)
  const { TEST_FAMILY_CODE, TEST_CHILD_PIN } = process.env
  if (!TEST_FAMILY_CODE || !TEST_CHILD_PIN) throw new Error('Missing kid test credentials')
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/kid-login')
  expect(new URL(page.url()).origin).toBe(new URL(baseURL!).origin)
  await page.getByLabel('Family code', { exact: true }).fill(TEST_FAMILY_CODE)
  await page.getByRole('button', { name: /Continue/ }).click()
  await expect(page.getByRole('heading', { name: /Welcome/ })).toBeVisible()
  await enterKidPin(page, TEST_CHILD_PIN)
  const logout = page.getByRole('button', { name: 'Logout' })
  const greeting = page.getByRole('heading', { level: 1, name: /hi,/i })
  const button = await logout.boundingBox()
  expect(button!.y + button!.height).toBeLessThanOrEqual((await greeting.boundingBox())!.y)
  await logout.click()
  await expect(page.getByRole('heading', { name: /Welcome/ })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('kidMode') === null)).toBe(true)
})

test('pending approval stays in Left to do until the family is finished', async ({ page, baseURL }) => {
  test.setTimeout(120_000)
  // Use the test parent's dashboard, substituting only the two read queries.
  // No taps on completion, review or payment controls.
  const choreId = '00000000-0000-4000-8000-000000000001'
  let status = 'pending'
  await page.route('**/rest/v1/chores?**', route => {
    const query = new URL(route.request().url()).searchParams
    const childId = query.get('child_id')?.match(/^in\.\(([a-f0-9-]+)/)?.[1]
    if (!childId || !query.get('order')?.startsWith('sort_order.') || route.request().method() !== 'GET') {
      return route.continue()
    }
    return route.fulfill({ json: [{ id: choreId, child_id: childId, name: 'Pack the school bag', reward_cents: 10 }] })
  })
  await page.route('**/rest/v1/chore_completions?**', route => {
    const query = new URL(route.request().url()).searchParams
    if (query.get('chore_id') !== `in.(${choreId})` || route.request().method() !== 'GET') return route.continue()
    return route.fulfill({ json: [{ id: 'sample', chore_id: choreId, status }] })
  })
  await signInParent(page, baseURL!)
  const chores = page.getByRole('region', { name: "Today's chores" })
  await toggleMenu.click()
  await drawer.getByRole('button', { name: 'Family recap' }).click()
  await expect(recap).toBeFocused()
  await expect(recap).toBeInViewport()
  const progress = page.getByRole('progressbar', { name: 'Family chores completed today' })
  await chores.getByRole('button', { name: 'Left to do 1', exact: true }).click()
  await expect(chores.getByText('Waiting for your OK')).toBeVisible()
  await expect(progress).toHaveAttribute('aria-valuenow', '0')
  status = 'approved'
  await page.reload()
  await expect(chores.getByText(/finished for today/i)).toBeVisible({ timeout: 15_000 })
  await expect(progress).toHaveAttribute('aria-valuenow', '1')
  await chores.getByRole('button', { name: 'Left to do 0', exact: true }).click()
  await expect(chores.getByText('Pack the school bag')).toHaveCount(0)
})

test('parent Star Pets previews and saves only the selected child’s unlocked items', async ({ page, baseURL }) => {
  test.setTimeout(120_000)
  const pet = {
    enabled: true, adopted: true, name: 'Sunny', species: 'pup', premium: true,
    speciesOptions: speciesOptions(true), stage: 'kid', level: 5, xp: 200,
    equipped: { ...NOTHING_EQUIPPED },
    wardrobe: wardrobe({ premium: true, level: 5, owned: new Set() }, NOTHING_EQUIPPED),
  }
  const writes: unknown[] = []
  let premium = true
  await page.route('**/api/pets', route => route.fulfill({ json: { premium, kids: [
    { childId: 'first', childName: 'River', pet: { ...pet, premium, speciesOptions: speciesOptions(premium) } },
    { childId: 'second', childName: 'Sky', pet: { ...pet, adopted: false, name: null, species: null } },
  ] } }))
  let failOnce = true
  await page.route('**/api/kid/pet', async route => {
    const body = route.request().postDataJSON()
    writes.push(body)
    if (body.action === 'equip' && failOnce) {
      failOnce = false
      return route.fulfill({ status: 503, json: { error: 'Save failed' } })
    }
    if (body.childId === 'second') {
      return route.fulfill({ json: { childId: 'second', pet: { ...pet, name: body.name, species: 'pup' } } })
    }
    if (body.action === 'adopt') Object.assign(pet, { species: body.species, name: body.name })
    if (body.action === 'equip') Object.assign(pet.equipped, { [body.slot]: body.itemId })
    await route.fulfill({ json: { childId: body.childId, pet } })
  })
  await signInParent(page, baseURL!)
  await page.getByRole('button', { name: 'Customize pet for River' }).press('Enter')
  const studio = page.getByRole('dialog', { name: 'Star Pets' })
  await expect(studio).toBeVisible({ timeout: 15000 })
  await expect(studio.getByRole('combobox', { name: 'Child' })).toHaveValue('first')
  await studio.getByRole('button', { name: 'Owl' }).click()
  await studio.getByLabel('Pet name').fill('Moonbeam')
  await studio.getByRole('combobox', { name: 'Accessory' }).selectOption('bowtie')
  await expect(studio.locator('option[value="bandana"]')).toHaveJSProperty('disabled', true)
  expect(writes).toEqual([])
  const save = studio.getByRole('button', { name: 'Save changes' })
  await save.click()
  await expect(studio.getByRole('alert')).toContainText('Some changes were saved')
  await save.click()
  await expect(save).toBeDisabled()
  const bow = { childId: 'first', action: 'equip', slot: 'accessory', itemId: 'bowtie' }
  await expect.poll(() => writes).toEqual([{ childId: 'first', action: 'adopt', name: 'Moonbeam', species: 'owl' }, bow, bow])
  await expect(studio.getByRole('alert')).toHaveCount(0)
  await studio.getByRole('combobox', { name: 'Child' }).selectOption('second')
  await expect(studio.getByRole('button', { name: 'Adopt pet' })).toBeDisabled()
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Adopt pet for Sky' }).click()
  await studio.getByLabel('Pet name').fill('Maple')
  await studio.getByRole('button', { name: 'Adopt pet' }).click()
  await expect(save).toBeVisible()
  await studio.getByLabel('Pet name').fill('Pepper')
  await save.click()
  await expect.poll(() => writes.slice(3)).toEqual([
    { childId: 'second', action: 'adopt', species: 'pup', name: 'Maple' },
    { childId: 'second', action: 'rename', name: 'Pepper' },
  ])
  await expect(studio.getByLabel('Pet name')).toBeEnabled()
  await page.keyboard.press('Escape')
  premium = false
  await page.setViewportSize({ width: 320, height: 700 })
  await page.getByRole('button', { name: 'Toggle navigation' }).click()
  await page.getByRole('dialog', { name: 'Navigation menu' }).getByRole('button', { name: 'Star Pets' }).click()
  await expect(studio.getByRole('button', { name: /Kitty/ })).toBeDisabled()
  await expect(studio.getByRole('combobox', { name: 'Accessory' })).toHaveCount(0)
  expect(await studio.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
})
