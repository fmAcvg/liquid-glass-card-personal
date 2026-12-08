// Run with playwright-cli after opening the development server.
async page => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.reload()
  const button = page.getByRole('button', { name: 'Show more', exact: true })
  if (await button.count() !== 1) throw new Error('Missing expandable rotation description')
  if (await button.getAttribute('aria-expanded') !== 'false') throw new Error('Details must start collapsed')
  const firstSentence = 'Working in SAP’s Knowledge Graph Platform department on improving the semantic search capabilities of an AI agent using the Enterprise Knowledge Graph (EKG).'
  const preview = await page.locator('.rotation-preview').innerText()
  if (preview.length > 121 || !preview.endsWith('…') || !firstSentence.startsWith(preview.slice(0, -1))) throw new Error('Preview must be a truncated excerpt of the original first sentence')
  const frameHeight = await page.locator('.experience-card').evaluate(el => el.offsetHeight)
  await button.click()
  // Detail lines must arrive one after another, not all in the same frame.
  const staggered = await page.evaluate(() => new Promise(resolve => {
    const check = () => {
      const items = [...document.querySelectorAll('.rotation-more [data-animate-text]')]
      if (items.length < 1) return requestAnimationFrame(check)
      // A single-line description has nothing to stagger.
      if (items.length === 1) return resolve(true)
      const opacities = items.map(el => +getComputedStyle(el).opacity)
      if (opacities[0] > .3) resolve(opacities[opacities.length - 1] < opacities[0])
      else requestAnimationFrame(check)
    }
    check()
  }))
  if (!staggered) throw new Error('Expanded lines must reveal individually')
  await page.waitForFunction(() => document.querySelectorAll('.past-station').length === 0)
  await page.waitForFunction(() => !!document.querySelector('.rotation-more') && !document.querySelector('.rotation-preview'))
  if (await page.getByRole('button', { name: 'Show less', exact: true }).getAttribute('aria-expanded') !== 'true') throw new Error('Missing expanded state')
  const details = await page.locator('.rotation-more').innerText()
  for (const text of [firstSentence, 'embedding-based retrieval', 'BM25']) {
    if (!details.includes(text)) throw new Error(`Missing supplied detail: ${text}`)
  }
  if (!await page.locator('.rotation-more').evaluate(el => !!(el.compareDocumentPosition(document.querySelector('.details-toggle')) & Node.DOCUMENT_POSITION_FOLLOWING))) throw new Error('Show less must follow the full description')
  const expandedHeight = await page.locator('.experience-card').evaluate(el => el.offsetHeight)
  if (frameHeight !== expandedHeight) throw new Error('Desktop frame jumps when opening details')
  if (await page.locator('.experience-card').evaluate(el => el.scrollHeight > el.clientHeight + 1)) throw new Error('Expanded content escapes the glass card')
  await page.getByRole('button', { name: 'Show less', exact: true }).click()
  await page.waitForFunction(() => document.querySelectorAll('.past-station').length === 1)
  await page.waitForFunction(() => [...document.querySelectorAll('.past-station,.past-station [data-animate-text]')].every(el => +getComputedStyle(el).opacity >= .999))
  if (await page.locator('.rotation-more').count()) throw new Error('Details remain after collapse')
  if (await page.locator('.timeline > li').count() !== 2) throw new Error('Other stations did not return')
  await page.locator('.rotation-title').first().click()
  await page.waitForFunction(() => !!document.querySelector('.rotation-more') && document.querySelectorAll('.past-station').length === 0)
  await page.locator('.rotation-more').click()
  await page.waitForFunction(() => !document.querySelector('.rotation-more') && document.querySelectorAll('.past-station').length === 1)
  for (const [width, height] of [[1440, 900], [1280, 720], [1024, 620], [1200, 620]]) {
    await page.setViewportSize({ width, height })
    await page.getByRole('button', { name: 'Show more', exact: true }).click()
    await page.waitForFunction(() => !!document.querySelector('.rotation-more') && !document.querySelector('.rotation-preview'))
    if (await page.locator('.experience-card').evaluate(el => el.scrollHeight > el.clientHeight + 1)) {
      throw new Error(`Expanded content escapes frame at ${width} × ${height}`)
    }
    if (await page.locator('.skill-list').count()) throw new Error('Skills are not shown')
    if (await page.locator('.rotation-more .entry-description').first().evaluate(el => parseFloat(getComputedStyle(el).fontSize)) < 14) throw new Error('Description text is too small')
    if (await page.evaluate(() => document.documentElement.scrollHeight > innerHeight)) throw new Error('Expanded page scrolls')
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth || (el => el.scrollWidth > el.clientWidth)(document.querySelector('.experience-scroll')))) throw new Error(`Horizontal scrolling at ${width} × ${height}`)
    await page.getByRole('button', { name: 'Show less', exact: true }).click()
    await page.waitForFunction(() => document.querySelectorAll('.past-station').length === 1 && [...document.querySelectorAll('.past-station,.past-station [data-animate-text]')].every(el => +getComputedStyle(el).opacity >= .999))
  }
  const scrollArea = page.locator('.experience-scroll')
  await scrollArea.evaluate(el => {
    const spacer = document.createElement('div')
    spacer.id = 'future-career-check'
    spacer.style.height = '1400px'
    el.append(spacer)
  })
  await scrollArea.focus()
  await page.keyboard.press('End')
  await page.waitForFunction(() => document.querySelector('.experience-scroll').scrollTop > 0)
  if (await page.evaluate(() => scrollY !== 0 || document.documentElement.scrollHeight > innerHeight)) throw new Error('Only the Experience area should scroll')
  await page.locator('#future-career-check').evaluate(el => el.remove())
  if (await page.locator('.evaluation-result').count()) throw new Error('No sentence should receive invented special formatting')
  return 'PASS: expand/collapse, achievements, stable frame and restored history'
}
