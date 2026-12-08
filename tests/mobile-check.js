// Open the dev server with playwright-cli --browser=webkit --device="iPhone 16",
// then: playwright-cli run-code --filename=tests/mobile-check.js
async page => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  const rootColor = await page.locator('html').evaluate(el => getComputedStyle(el).backgroundColor)
  if (rootColor === 'rgba(0, 0, 0, 0)') throw new Error('Transparent root exposes white browser gutters')
  const chrome = await page.evaluate(() => ({
    theme: document.querySelector('meta[name="theme-color"]').getAttribute('content'),
    overscroll: getComputedStyle(document.documentElement).overscrollBehaviorY,
    body: getComputedStyle(document.body).backgroundColor,
  }))
  if (rootColor !== 'rgb(255, 255, 255)' || chrome.body !== rootColor || chrome.theme !== '#ffffff') {
    throw new Error('Browser tint and soft page-edge fades must share the white fallback')
  }
  if (chrome.overscroll !== 'auto') throw new Error('Native scrolling and pull-to-refresh must not be blocked')
  if (await page.locator('.network-background').evaluate(el => getComputedStyle(el).position) !== 'absolute') {
    throw new Error('Full-screen fixed background can force solid Safari toolbar bands')
  }
  const canvas = page.locator('.network-background canvas')
  const reallocations = await canvas.evaluate(el => {
    let writes = 0
    const width = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'width')
    Object.defineProperty(el, 'width', {
      configurable: true,
      get() { return width.get.call(this) },
      set(value) { writes++; width.set.call(this, value) },
    })
    window.dispatchEvent(new Event('resize'))
    window.dispatchEvent(new Event('resize'))
    delete el.width
    return writes
  })
  if (reallocations) throw new Error('Unchanged viewport unnecessarily clears the canvas')
  const originalHeight = await canvas.evaluate(el => el.height)
  await page.locator('.personal-page').evaluate(el => {
    const spacer = document.createElement('div')
    spacer.id = 'mobile-resize-check'
    spacer.style.cssText = 'height:120px;flex-shrink:0'
    el.append(spacer)
  })
  await page.waitForFunction(oldHeight => document.querySelector('.network-background canvas').height > oldHeight, originalHeight)
  await page.locator('#mobile-resize-check').evaluate(el => el.remove())
  await page.waitForFunction(oldHeight => document.querySelector('.network-background canvas').height === oldHeight, originalHeight)

  for (const [width, height] of [[393, 659], [393, 852], [402, 874], [440, 956], [768, 1024], [852, 393]]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => scrollTo(0, 0))
    if (height >= 620) {
      const start = await page.evaluate(() => ({
        contact: document.querySelector('.contact-card').getBoundingClientRect().bottom,
        experience: document.querySelector('.experience-card').getBoundingClientRect().top,
      }))
      if (start.contact > height || start.experience < height) throw new Error(`First-screen layout fails at ${width} × ${height}`)
    }
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
    const layout = await page.evaluate(() => {
      const background = document.querySelector('.network-background')
      const rect = background.getBoundingClientRect()
      const portrait = document.querySelector('.portrait').getBoundingClientRect()
      return {
        horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
        covered: rect.top <= 0 && rect.bottom >= innerHeight - 1 && rect.left <= 0 && rect.right >= innerWidth - 1,
        backgroundLayer: +getComputedStyle(background).zIndex,
        portrait: portrait.width,
        footerVisible: document.querySelector('footer').getBoundingClientRect().bottom <= innerHeight + 1,
      }
    })
    if (layout.horizontalOverflow || !layout.covered || !layout.footerVisible || layout.backgroundLayer < 0) {
      throw new Error(`Uncovered or overflowing mobile layout at ${width} × ${height}: ${JSON.stringify(layout)}`)
    }
  }
  await page.setViewportSize({ width: 393, height: 852 })
  await page.evaluate(() => scrollTo(0, 0))
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.reload()
  const firstScreen = await page.evaluate(() => ({
    experience: document.querySelector('.experience-card').getBoundingClientRect().top,
    contact: document.querySelector('.contact-card').getBoundingClientRect().bottom,
    height: innerHeight,
  }))
  if (firstScreen.experience < firstScreen.height || firstScreen.contact > firstScreen.height) {
    throw new Error(`First screen must show profile/contact only: ${JSON.stringify(firstScreen)}`)
  }
  await page.locator('.timeline > li').first().evaluate(el => {
    scrollTo(0, scrollY + el.getBoundingClientRect().top - innerHeight * .65)
  })
  await page.waitForFunction(() => +getComputedStyle(document.querySelector('.timeline > li')).opacity >= .999).catch(() => { throw new Error('First station did not reveal after initial scroll') })
  if (await page.locator('.timeline > li').last().evaluate(el => +getComputedStyle(el).opacity) > 0) {
    throw new Error('Off-screen school entry revealed before scrolling to it')
  }
  for (const station of await page.locator('.timeline > li').all()) {
    await station.scrollIntoViewIfNeeded()
    await page.waitForFunction(el => +getComputedStyle(el).opacity >= .999, await station.elementHandle()).catch(() => { throw new Error('Station did not reveal during sequential scrolling') })
  }
  await page.evaluate(() => scrollTo(0, 0))
  await page.waitForFunction(() => [...document.querySelectorAll('.timeline > li,.experience-card')].every(el => +getComputedStyle(el).opacity <= .001)).catch(() => { throw new Error('Experience did not hide after returning to top') })
  await page.locator('.timeline > li').first().evaluate(el => {
    scrollTo(0, scrollY + el.getBoundingClientRect().top - innerHeight * .65)
  })
  await page.waitForFunction(() => +getComputedStyle(document.querySelector('.timeline > li')).opacity >= .999).catch(() => { throw new Error('First station did not reveal again') })
  if (await page.locator('.timeline > li').last().evaluate(el => +getComputedStyle(el).opacity) > .001) {
    throw new Error('Repeat scroll reveal must still be independent per station')
  }
  const textFields = await page.locator('[data-animate-text]').all()
  if (textFields.length === 0) throw new Error('Visible text fields must retain individual animation')
  for (const field of textFields) {
    await field.scrollIntoViewIfNeeded()
    await page.waitForFunction(el => +getComputedStyle(el).opacity >= .999, await field.elementHandle()).catch(async () => { throw new Error(`Text did not reveal: ${await field.innerText()}`) })
  }
  await page.evaluate(() => scrollTo(0, 0))
  await page.waitForFunction(() => [...document.querySelectorAll('.experience-card [data-animate-text]')].every(el => +getComputedStyle(el).opacity <= .001))
  const expand = page.getByRole('button', { name: 'Show more', exact: true })
  await expand.scrollIntoViewIfNeeded()
  await page.waitForFunction(() => +getComputedStyle(document.querySelector('.details-toggle')).opacity >= .999)
  await expand.click()
  await page.waitForFunction(() => document.querySelectorAll('.past-station').length === 0)
  await page.waitForFunction(() => !!document.querySelector('.rotation-more') && !document.querySelector('.rotation-preview'))
  if (await page.locator('.skill-list').count()) throw new Error('Skills are not shown')
  for (const field of await page.locator('.rotation-more [data-animate-text]').all()) {
    await field.scrollIntoViewIfNeeded()
    await page.waitForFunction(el => +getComputedStyle(el).opacity >= .999, await field.elementHandle())
  }
  if (await page.evaluate(() => [document.documentElement, ...document.querySelectorAll('.experience-card, .experience-scroll')].some(el => el.scrollWidth > el.clientWidth))) throw new Error('Expanded mobile details scroll horizontally')
  if (await page.locator('.experience-scroll').evaluate(el => el.scrollHeight > el.clientHeight + 1)) throw new Error('Mobile details must flow with the page, not a nested scroll area')
  const collapse = page.getByRole('button', { name: 'Show less', exact: true })
  await collapse.scrollIntoViewIfNeeded()
  await collapse.click()
  await page.waitForFunction(() => !document.querySelector('.rotation-more') && document.querySelectorAll('.past-station').length === 1)
  for (const station of await page.locator('.past-station').all()) {
    await station.scrollIntoViewIfNeeded()
    await page.waitForFunction(el => +getComputedStyle(el).opacity >= .999 && [...el.querySelectorAll('[data-animate-text]')].every(field => +getComputedStyle(field).opacity >= .999), await station.elementHandle())
  }
  if (await page.locator('.glass').evaluateAll(elements => elements.some(el => el.style.transform.includes('perspective')))) {
    throw new Error('Touch devices must not retain a 3D card layer')
  }
  return 'PASS: opaque root, stable canvas resize, mobile viewport coverage, landscape, footer access and experience reveals'
}
