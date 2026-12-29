// Render the store listing with actual simulator captures. The app's screen
// stays uncropped. Run from ChoreStar-iOS after collecting Snapshot PNGs.
// node scripts/frame-screenshots.mjs <raw dir> <device name> <output dir>
import { createRequire } from 'node:module'
import { mkdir, readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const web = fileURLToPath(new URL('../../chorestar-nextjs/', import.meta.url))
const { chromium } = createRequire(join(web, 'package.json'))('playwright')
const [source, device, target] = process.argv.slice(2)
if (!target) throw Error('Provide a Snapshot folder, device name and staging folder')
const fonts = await readFile(join(web, 'public/fonts/lexend-latin-wght-normal.woff2'), 'base64')
const story = [
  ['01-home', 'See today at a glance', 'One home for the whole family'],
  ['02-kid-dashboard', 'A space for each kid', 'Check off chores and celebrate progress'],
  ['09-kid-pet', 'Meet your Star Pet', 'Chores help your little friend grow'],
  ['10-kid-jars', 'Practice with money', 'Split earnings into Spend, Save and Give'],
  ['11-team-challenge', 'Win as a family', 'Work together toward a shared reward'],
  ['05-routines', 'Make mornings easier', 'Follow a routine one step at a time'],
  ['04-chores', 'Who’s doing what?', 'Assign chores and see what’s left'],
  ['07-stats', 'See the week unfold', 'Follow progress across the family'],
  ['03-kid-store', 'Choose a reward', 'Spend earnings in your family store'],
  ['06-family', 'Everyone in one place', 'See each child’s chores and earnings'],
]
const files = await readdir(source)
const captures = story.filter(([key]) => files.includes(device + '-' + key + '.png'))
if (!captures.length) throw Error('No captures for ' + device)
await mkdir(target, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  for (const capture of captures) {
    const [key, title, detail] = capture
    const raw = await readFile(join(source, device + '-' + key + '.png'))
    const width = raw.readUInt32BE(16), height = raw.readUInt32BE(20)
    const wide = width > height
    const tablet = !wide && width / height > 0.6
    const size = wide ? 0.73 : tablet ? 0.755 : 0.765
    const u = Math.min(width, height) / 100
    const hue = [246, 258, 282, 185, 259, 32, 242, 187, 279, 244][story.indexOf(capture)]
    await page.setViewportSize({ width, height })
    await page.setContent(`<!doctype html><style>
      @font-face{font-family:Lexend;src:url(data:font/woff2;base64,${fonts});font-weight:100 900}
      *{box-sizing:border-box}
      html{font-size:${u}px}
      body{margin:0;height:100vh;overflow:hidden;font:500 3rem Lexend;color:#19193e;text-align:center;
        background:radial-gradient(ellipse at 50% 23%,white 5%,transparent 72%),linear-gradient(155deg,hsl(${hue},100%,95%),#faf9ff 48%,hsl(${hue},90%,88%))}
      header{height:${wide ? 22 : tablet ? 20 : 18}vh;display:flex;flex-direction:column;align-items:center;justify-content:center}
      h1{margin:0 0 .85rem;font-size:${wide ? 5.3 : tablet ? 5.6 : 7.7}rem;letter-spacing:-.055em;font-weight:810;line-height:1.14}
      p{margin:0;color:#494b70;font-size:${tablet || wide ? 2.6 : 3.85}rem}
      img{display:block;margin:auto;width:${size * 100}vw;height:auto;border-radius:${wide || tablet ? 3 : 5}rem;
        box-shadow:0 0 0 .26rem #ffffffed,0 1.5rem 3.8rem #30216a29,0 .4rem .8rem #30216a12}
      body:before,body:after{content:'';position:absolute;bottom:-29vh;width:130vw;height:56vh;background:hsl(${hue},72%,75%);opacity:.15;border-radius:50%;z-index:-1}
      body:before{right:9vw;transform:rotate(18deg)}
      body:after{left:8vw;transform:rotate(-22deg)}
    </style><header><h1>${title}</h1><p>${detail}</p></header><img alt="" src="data:image/png;base64,${raw.toString('base64')}">`)
    await page.evaluate(async () => { await document.fonts.ready; await document.images[0].decode() })
    if (!await page.evaluate(() => document.images[0].getBoundingClientRect().bottom <= innerHeight &&
      document.querySelector('h1').getBoundingClientRect().height < parseFloat(getComputedStyle(document.querySelector('h1')).fontSize) * 1.3)) throw Error('Layout overflow ' + key)
    await page.screenshot({ path: join(target, String(story.indexOf(capture) + 1).padStart(2, '0') + key.slice(2) + '.png') })
    console.log(key)
  }
} finally {
  await browser.close()
}
