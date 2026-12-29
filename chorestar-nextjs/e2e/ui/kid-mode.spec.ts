import { expect, test, type Page } from '@playwright/test'
import { enterKidPin } from '../kid-keypad'

const child = { id: '11111111-1111-4111-8111-111111111111', name: 'Alexander', avatar_file: '🦊' }
const familyCode = 'sample01'
const dashboard = `/kid/${child.id}`
const session = { child, familyCode, kidToken: 'fixture-only', expiresIn: 8 * 3600_000 }
const chores = [{ id: 'bed', name: 'Make your bed' }, { id: 'dog', name: 'Feed the dog' }]
const challenge = {
  id: 'team', title: 'Movie night', rewardText: 'Pick a movie', rewardCents: 0,
  metric: 'chores', mode: 'team', target: 6, choreFilter: 'any', phase: 'active',
  daysLeft: 3, current: 4, goal: 6, percent: 67, met: false, remaining: 2, teammates: [],
}

// No real kid sessions, PIN verification, payments or saved ticks.
async function mockFamily(page: Page, options: { vacation?: boolean; premium?: boolean } = {}) {
  const data: Record<string, unknown> = {
    '/api/kid/child': {
      child,
      theme: { seasonalTheme: options.premium ? 'ocean' : 'winter' },
      vacation: options.vacation ? { starts_on: '2020-01-01', ends_on: '2099-01-01' } : null,
    },
    '/api/kid/chores': { chores, completions: [] },
    '/api/kid/pet': { childId: child.id, pet: null },
    '/api/kid/challenges': { childId: child.id, challenges: options.premium ? [challenge] : [], currencyCode: 'USD' },
    '/api/kid/stats': { streak: 3, bestStreak: 4, weekEarnedCents: 100, currencyCode: 'USD', badges: [], earnedCount: 0, totalCount: 10, todayDue: 2, todayDone: 0 },
    '/api/routines': [{ id: 'morning', name: 'Morning routine', is_active: true, icon: 'wake-up', color: '#5146bc', reward_cents: 10, routine_steps: [{}] }],
  }
  await page.route('**/api/**', route => {
    const key = new URL(route.request().url()).pathname
    return key in data ? route.fulfill({ json: data[key] }) : route.fulfill({ status: 404, json: {} })
  })
}

async function openDashboard(page: Page) {
  await page.addInitScript(({ dashboard, session }) => {
    if (location.pathname === dashboard) localStorage.setItem('kidMode', JSON.stringify({ ...session, timestamp: Date.now() }))
  }, { dashboard, session })
  await page.goto(dashboard)
  await expect(page.getByRole('heading', { name: /Hi, Alexander!/ })).toBeVisible()
}

for (const pin of ['1234', '12345', '123456']) {
  test(`${pin.length}-digit PIN submits once and logout returns to the family keypad`, async ({ page }) => {
    await mockFamily(page)
    const submissions: unknown[] = []
    await page.route('**/api/child-pin/verify', route => {
      submissions.push(route.request().postDataJSON())
      return route.fulfill({ json: { success: true, child, kidToken: session.kidToken } })
    })
    await page.goto('/kid-login')
    await page.getByLabel('Family code', { exact: true }).fill(familyCode)
    await page.getByRole('button', { name: /Continue/ }).click()
    await expect(page.getByRole('heading', { name: /Welcome/ })).toBeVisible()
    await enterKidPin(page, pin)
    expect(submissions).toEqual([{ familyCode, pin }])
    await page.getByRole('button', { name: 'Logout' }).click()
    await expect(page).toHaveURL(new RegExp(`/kid-login/${familyCode}$`))
    await expect(page.getByRole('heading', { name: /Welcome/ })).toBeVisible()
    expect(await page.evaluate(() => localStorage.getItem('kidMode'))).toBeNull()
  })
}

test('phone logout stays clear of a long greeting and today comes before rewards', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await mockFamily(page)
  await openDashboard(page)
  const heading = page.getByRole('heading', { level: 1 })
  const exit = page.getByRole('button', { name: 'Logout' })
  const chore = page.getByRole('button', { name: /Feed the dog/ })
  const routine = page.getByRole('button', { name: /Morning routine.*Start/i })
  await expect(routine).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-kid-theme', 'winter')
  await expect(page.locator('.kid-landscape')).toHaveCSS('background-image', /winter\.svg/)
  await expect(page.getByText('My Star Pet')).toHaveCount(0)
  await expect(page.getByRole('heading', { name: challenge.title })).toHaveCount(0)
  for (const width of [320, 375, 390, 430]) {
    await page.setViewportSize({ width, height: 780 })
    await page.evaluate(() => document.fonts.ready.then(() => true))
    await expect.poll(async () => heading.evaluate(h => h.offsetHeight / parseFloat(getComputedStyle(h).lineHeight))).toBeLessThan(1.1)
    const button = (await exit.boundingBox())!
    expect(button.height).toBeGreaterThanOrEqual(44)
    expect(button.y + button.height).toBeLessThanOrEqual((await heading.boundingBox())!.y)
    expect((await chore.boundingBox())!.y).toBeLessThan((await routine.boundingBox())!.y)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
})

test('pending, undo and failed saves never increase approved progress', async ({ page }) => {
  await mockFamily(page)
  const replies = ['pending', null, 'error', 'approved', 'approved']
  let release!: () => void
  const saving = new Promise<void>(resolve => { release = resolve })
  await page.route('**/api/kid/chores/toggle', async route => {
    const status = replies.shift()
    if (status === 'pending') await saving
    if (status === 'error') return route.fulfill({ status: 500, json: {} })
    return route.fulfill({ json: { success: true, completed: status !== null, status } })
  })
  await openDashboard(page)
  const bed = page.getByRole('button', { name: /^Make your bed,/ })
  const dog = page.getByRole('button', { name: /^Feed the dog,/ })
  await bed.click()
  await expect(bed).toBeDisabled()
  await expect(page.getByText('0 / 2 done')).toBeVisible()
  release()
  await expect(bed).toHaveAccessibleName(/waiting for a grown-up/)
  await expect(page.getByText(/0 \/ 2 done.*1 waiting/)).toBeVisible()
  await bed.click()
  await expect(bed).toHaveAttribute('aria-pressed', 'false')
  const failed = page.waitForResponse(r => r.url().endsWith('/chores/toggle') && r.status() === 500)
  await bed.click()
  await failed
  await expect(bed).toBeEnabled()
  await expect(page.getByText('0 / 2 done')).toBeVisible()
  await bed.click()
  await expect(page.getByText('1 / 2 done')).toBeVisible()
  await dog.click()
  await expect(page.getByText('2 / 2 done')).toBeVisible()
  expect(replies).toHaveLength(0)
})

test('Premium theme and team constellation use the supplied family progress', async ({ page }) => {
  await mockFamily(page, { premium: true })
  await openDashboard(page)
  await expect(page.locator('html')).toHaveAttribute('data-kid-theme', 'ocean')
  await expect(page.locator('.kid-landscape')).toHaveCSS('background-image', /ocean\.svg/)
  const team = page.getByRole('region', { name: challenge.title })
  await expect(team.getByRole('progressbar', { name: /Team progress/ })).toHaveAttribute('aria-valuenow', '67')
  await expect(team.locator('svg.lucide-star')).toHaveCount(6)
  await expect(team.locator('svg.lucide-star.fill-amber-300')).toHaveCount(4)
})

test('vacation hides chores and routines but keeps logout available', async ({ page }) => {
  await mockFamily(page, { vacation: true })
  await openDashboard(page)
  await expect(page.getByText(/on vacation!/i)).toBeVisible()
  await expect(page.getByRole('button', { name: /Feed the dog|Morning routine/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Logout' })).toBeVisible()
})
