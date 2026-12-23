import { chromium } from 'playwright'
import { preview } from 'vite'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const server = await preview({ preview: { host: '127.0.0.1', port: 4189, open: false } })
const browser = await chromium.launch()
const errors = []
async function setup(url, options = {}) {
  const p = await browser.newPage({
    acceptDownloads: true,
    viewport: { width: 1440, height: 900 },
    ...options,
  })
  p.setDefaultTimeout(12000)
  p.on('pageerror', (err) => {
    errors.push(err.message)
    console.log(err.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text())
    }
  })
  await p.goto(url)
  await p.waitForSelector('nav')
  await p.evaluate(() => document.fonts.ready)
  return p
}
try {
  const p = await setup(server.resolvedUrls.local[0])
  const click = (name) => p.getByRole('button', { name, exact: true }).first().click()
  const close = () => p.keyboard.press('Escape')
  const count = () => p.locator('.clock strong').textContent()
  const snap = async (name, delay = 250) => {
    await p.mouse.move(600, 90)
    await p.waitForTimeout(delay)
    if (process.env.SCREENSHOTS) {
      await p.locator('.toast').waitFor({ state: 'hidden' })
      await p.screenshot({ path: 'docs/' + name + '.png' })
    }
  }
  await snap('observatory', 1350)
  await click('Pause')
  const before = await count()
  await p.waitForTimeout(120)
  assert.equal(await count(), before)
  await click('Step forward (.)')
  assert.notEqual(await count(), before)
  await click('Reset simulation (R)')
  assert.match(await count(), /^0\.000/)
  await click('Simulation speed')
  await click('2×')
  await click('Play')
  await p.waitForTimeout(500)
  await click('Pause')
  assert.ok(parseFloat(await count()) > 0.13)
  const t = await count()
  for (const view of ['Trajectory', 'Field', 'Potential', 'Celestial']) {
    await click(view + ' view')
    if (view === 'Potential') await snap('potential', 380)
    assert.equal(await count(), t)
    assert.equal(
      await p.getByRole('button', { name: view + ' view' }).getAttribute('aria-pressed'),
      'true',
    )
  }
  await click('System details')
  await p.getByText('Model & initial conditions').click()
  assert.ok((await p.getByText('m = 1', { exact: false }).count()) >= 1)
  await close()
  await click('Orbital trails')
  await p.getByLabel('Trail length', { exact: false }).first().press('ArrowLeft')
  await close()
  await click('Settings')
  await p.getByLabel('Visual quality').selectOption('Eco')
  await p.getByRole('switch', { name: 'Body labels' }).click()
  await p.getByRole('switch', { name: 'Body labels' }).click()
  await p.getByLabel('Visual quality').selectOption('High')
  await close()
  await click('Diagnostics')
  assert.ok(await p.getByText('Relative energy error', { exact: false }).count())
  await close()
  await click('Camera controls')
  await p.getByLabel('Track', { exact: true }).selectOption('1')
  await click('Oblique')
  await click('Zoom in')
  await p.getByLabel('Reference frame').selectOption('Rotating')
  await click('Reset camera')
  await close()
  await p.mouse.move(810, 440)
  await p.mouse.down()
  await p.mouse.move(890, 510, { steps: 5 })
  await p.mouse.up()
  await p.mouse.wheel(0, 100)
  await p.mouse.dblclick(690, 370)
  await click('Hide controls (H)')
  assert.equal(await p.locator('header').count(), 0)
  await click('Show controls')
  const [image] = await Promise.all([
    p.waitForEvent('download', { timeout: 15000 }),
    click('Save image (S)'),
  ])
  const png = await readFile(await (await image).path())
  assert.ok(png.length > 20000 && png[1] === 80)
  console.log('Playback, layers, panels, tracking, gestures, hidden UI, PNG passed')
  await click('Atlas')
  await snap('atlas', 600)
  assert.equal(await p.locator('.catalogButton').count(), 12)
  await click('Astronomy')
  await p.locator('.catalogButton').filter({ hasText: 'Webb' }).click()
  await snap('webb', 700)
  await click('Camera controls')
  await click('Whole system')
  await close()
  await click('Settings')
  await p.getByRole('switch', { name: 'Enhanced body sizes' }).click()
  await close()
  await p.locator('.titleButton').click()
  await click('Figure Eight')
  console.log('Atlas selection, L2, physical sizes passed')
  await click('Laboratory')
  await snap('laboratory', 700)
  await p.getByLabel('Mass', { exact: true }).fill('1.1')
  await p.getByLabel('position z').fill('.2')
  await p.getByLabel('velocity y').fill('.22')
  await click('Body B')
  await p.getByLabel('position z').fill('-.2')
  await p.getByLabel('Configuration name').fill('Local test')
  await click('Apply & run')
  await click('Save')
  const [json] = await Promise.all([p.waitForEvent('download', { timeout: 15000 }), click('Export')])
  const path = await (await json).path()
  const data = JSON.parse(await readFile(path, 'utf8'))
  assert.equal(data.bodies[0].mass, 1.1)
  assert.equal(data.bodies[1].position[2], -0.2)
  await p.getByLabel('Random seed').fill('291')
  await click('Generate')
  const generated = await p.getByLabel('Mass', { exact: true }).inputValue()
  await click('Generate')
  assert.equal(generated, await p.getByLabel('Mass', { exact: true }).inputValue())
  await p
    .locator('input[type=file]')
    .setInputFiles({ name: 'data.json', mimeType: 'application/json', buffer: Buffer.from('{}') })
  await p.getByRole('alert').waitFor()
  await p.locator('input[type=file]').setInputFiles(path)
  // File.text() and the subsequent React render can finish after setInputFiles resolves.
  await p.waitForFunction(
    () => document.querySelector('input[aria-label="Configuration name"]').value === 'Local test',
  )
  assert.equal(await p.getByLabel('Configuration name').inputValue(), 'Local test')
  await click('Restore original configuration')
  assert.equal(await p.getByLabel('Mass', { exact: true }).inputValue(), '1')
  await p.getByText('Orbital discovery').click()
  await click('Search for near returns')
  await p.locator('.candidate').first().click()
  assert.match(await p.getByLabel('Configuration name').inputValue(), /^Candidate/)
  await click('Atlas')
  await click('Saved')
  assert.equal(await p.locator('.catalogButton').count(), 1)
  await p.locator('.catalogButton').first().click()
  assert.equal(await p.locator('h1').textContent(), 'Local test')
  console.log(
    'Edit, JSON round-trip, invalid input, seeded generation, worker search and saved Atlas passed',
  )
  await click('Chaos')
  await click('Simulation speed')
  await click('10×')
  await p.waitForFunction(() => parseFloat(document.querySelector('.clock strong').textContent) >= 38)
  await click('Pause')
  await snap('chaos')
  assert.ok(parseFloat(await p.locator('.rms code').textContent()) > 0.01)
  await click('Overlay')
  assert.ok(await p.locator('.overlay').count())
  await click('Explain divergence')
  await close()
  await p.locator('.perturb input').press('ArrowLeft')
  assert.match(await count(), /^0\.000/)
  await click('Replay experiment')
  await p.waitForTimeout(150)
  assert.ok(parseFloat(await count()) > 0)
  await click('Observatory')
  assert.equal(await p.locator('h1').textContent(), 'Local test')
  console.log('Paired run, logarithmic chart, overlay, offset and replay passed')
  const offline = await setup(new URL('../dist/standalone.html', import.meta.url).href, {
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  })
  await offline.getByRole('button', { name: 'Play', exact: true }).waitFor()
  assert.equal(await offline.evaluate(() => document.images[0].naturalWidth > 0), true)
  assert.ok(await offline.evaluate(() => document.fonts.check('16px Newsreader')))
  await offline.getByRole('button', { name: 'Play', exact: true }).click()
  await offline.waitForTimeout(1400)
  if (process.env.SCREENSHOTS) await offline.screenshot({ path: 'docs/mobile.png' })
  for (const mode of ['Laboratory', 'Chaos', 'Atlas', 'Observatory']) {
    await offline.getByRole('button', { name: mode, exact: true }).click()
    assert.equal(
      await offline.evaluate(() =>
        Array.from(document.querySelectorAll('header button,footer button')).every((n) => {
          const r = n.getBoundingClientRect()
          return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight
        }),
      ),
      true,
    )
    if (mode === 'Laboratory') {
      await offline.getByText('Orbital discovery').click()
      await offline.getByRole('button', { name: 'Search for near returns' }).click()
      await offline.locator('.candidate').first().waitFor()
    }
  }
  assert.deepEqual(errors, [])
  console.log('Standalone HTML, inline worker, reduced motion and mobile navigation passed')
} finally {
  await browser.close()
  await server.close()
}
