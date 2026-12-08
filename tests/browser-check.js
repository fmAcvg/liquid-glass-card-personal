// Start npm run dev, open it with playwright-cli, then run:
// playwright-cli run-code --filename=tests/browser-check.js
async page => {
  const canvas = page.locator('.network-background canvas')
  const frame = () => canvas.evaluate(el => el.toDataURL())
  const waitFrames = () => page.evaluate(() => new Promise(resolve => {
    let frames = 0
    const tick = () => ++frames === 12 ? resolve() : requestAnimationFrame(tick)
    requestAnimationFrame(tick)
  }))

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  const before = await frame()
  await waitFrames()
  if (before === await frame()) throw new Error('Background is not animating')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await waitFrames()
  const still = await frame()
  await page.mouse.move(70, 180)
  await page.mouse.click(70, 180)
  await waitFrames()
  if (still !== await frame()) throw new Error('Reduced motion must remain static')

  for (const [width, height] of [[1440, 900], [1280, 720], [1024, 620], [768, 720], [390, 844], [320, 844]]) {
    await page.setViewportSize({ width, height })
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) {
      throw new Error(`Horizontal overflow at ${width}`)
    }
    if (width > 760 && await page.evaluate(() => document.documentElement.scrollHeight > innerHeight)) {
      throw new Error(`Desktop scrolling at ${width} × ${height}`)
    }
  }
  await page.setViewportSize({ width: 1280, height: 720 })
  const email = page.getByRole('link', { name: /Work email/ })
  if (await email.getAttribute('href') !== 'mailto:lars.hoehn@sap.com') throw new Error('Wrong work email')
  if (await page.locator('html').getAttribute('lang') !== 'en') throw new Error('Wrong language')
  if (await page.locator('.timeline li').count() !== 4) throw new Error('Missing experience entries')
  if (!await page.locator('.portrait').evaluate(el => el.complete && el.naturalWidth > 0)) throw new Error('Missing portrait')
  return 'PASS: animation, reduced motion, responsive layout, work email, English, experience and portrait'
}
