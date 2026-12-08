// Start npm run dev, open it with playwright-cli, then run:
// playwright-cli run-code --filename=tests/browser-check.js
async page => {
  await page.addInitScript(() => {
    window.revealSamples = {}
    window.stationStarts = {}
    new MutationObserver(records => {
      for (const { target } of records) {
        if (target instanceof HTMLElement && target.matches('.timeline > li') && parseFloat(target.style.opacity) > .02) {
          const title = target.querySelector('h3').textContent
          window.stationStarts[title] ??= performance.now()
        }
      }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['style'] })
    // Sample computed opacity: pure fades may run on the compositor without style mutations.
    function sampleReveals() {
      for (const target of document.querySelectorAll('.portrait-reveal,#profile-name,.role,.contact-links a')) {
        const key = target.id || target.className || target.getAttribute('href')
        const opacity = parseFloat(getComputedStyle(target).opacity)
        const sample = window.revealSamples[key] || { min: 1, max: 0 }
        sample.min = Math.min(sample.min, opacity)
        sample.max = Math.max(sample.max, opacity)
        window.revealSamples[key] = sample
      }
      if (performance.now() < 5000) requestAnimationFrame(sampleReveals)
    }
    requestAnimationFrame(sampleReveals)
  })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.reload()
  await page.waitForFunction(() => {
    const samples = Object.values(window.revealSamples)
    return samples.length === 6 && samples.every(sample => sample.min < 1 && sample.max >= .999)
  })
  if (await page.locator('.name-highlight').count()) throw new Error('Name highlight should be removed')
  await page.waitForFunction(() => Object.keys(window.stationStarts).length === 2)
  await page.waitForFunction(() => {
    const fields = [...document.querySelectorAll('[data-animate-text]')]
    return fields.length > 0 && fields.every(el => +getComputedStyle(el).opacity >= .999)
  })
  const starts = await page.evaluate(() => ['SAP', 'Schüler'].map(title => window.stationStarts[title]))
  if (starts[1] - starts[0] < 100) throw new Error('Experience stations must enter one after another')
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
    if (width >= 1000 && await page.evaluate(() => document.documentElement.scrollHeight > innerHeight)) {
      throw new Error(`Desktop scrolling at ${width} × ${height}`)
    }
    if (width >= 1000) {
      const profile = await page.locator('.profile-card').boundingBox()
      const contact = await page.locator('.contact-card').boundingBox()
      const experience = await page.locator('.experience-card').boundingBox()
      if (Math.abs(profile.y - experience.y) > 1 || Math.abs(contact.y + contact.height - experience.y - experience.height) > 1) {
        throw new Error(`Card edges do not form a rectangle at ${width}`)
      }
    }
    const overlaps = await page.locator('.contact-links a').evaluateAll(links => links.some(link => {
      const label = link.children[1].getBoundingClientRect()
      const arrow = link.querySelector('.link-arrow').getBoundingClientRect()
      return label.right > arrow.left - 4 || link.scrollWidth > link.clientWidth
    }))
    if (overlaps) throw new Error(`Contact label overlap at ${width}`)
  }
  await page.setViewportSize({ width: 1280, height: 720 })
  const email = page.getByRole('link', { name: /Work email/ })
  if (await email.getAttribute('href') !== 'mailto:lars.hoehn@sap.com') throw new Error('Wrong work email')
  if (await page.locator('html').getAttribute('lang') !== 'en') throw new Error('Wrong language')
  if (await page.getByText(/local preview/i).count()) throw new Error('Preview label still visible')
  await page.locator('#profile-name').hover()
  const nameStyle = await page.locator('.profile-heading').evaluate(el => ({
    transform: getComputedStyle(el).transform,
    overlay: getComputedStyle(el, '::after').content,
    name: getComputedStyle(el.querySelector('#profile-name')).color,
  }))
  if (nameStyle.transform !== 'none' || nameStyle.overlay !== 'none' || nameStyle.name !== 'rgb(24, 43, 71)') {
    throw new Error('Name must retain its normal color without hover movement or overlay')
  }
  if (await page.locator('.profile-intro').count()) throw new Error('Intro sentence should be removed')
  const portrait = await page.locator('.portrait').boundingBox()
  const heading = await page.locator('#profile-name').boundingBox()
  if (portrait.width < 160 || heading.x < portrait.x + portrait.width) throw new Error('Desktop profile must use a larger portrait beside the heading')
  if (await page.locator('.timeline > li').count() !== 2) throw new Error('SAP entries must be grouped')
  if (await page.locator('.timeline > li:first-child .rotation').count() !== 2) throw new Error('SAP roles must be grouped')
  if (await page.locator('.rotation-title').first().innerText() !== 'Semantic Search & Knowledge Graphs – AI Engineering | Practical Rotation 1') throw new Error('Outdated rotation title')
  await page.getByRole('button', { name: 'Show more', exact: true }).click()
  await page.waitForFunction(() => !!document.querySelector('.rotation-more') && !document.querySelector('.rotation-preview'))
  if (await page.locator('.skill-list').count()) throw new Error('Skills are not shown')
  const achievements = await page.locator('.rotation').first().innerText()
  for (const text of ['Knowledge Graph Platform', 'embedding-based retrieval', 'BM25']) {
    if (!achievements.includes(text)) throw new Error(`Missing supplied career detail: ${text}`)
  }
  await page.getByRole('button', { name: 'Show less', exact: true }).click()
  await page.waitForFunction(() => document.querySelectorAll('.past-station').length === 1)
  if (!await page.locator('.portrait').evaluate(el => el.complete && el.naturalWidth > 0)) throw new Error('Missing portrait')
  return 'PASS: individual reveals, background animation, reduced motion, responsive layout, contact spacing, work email, English, grouped experience and portrait'
}
