// Run against the API-driven local preview:
// playwright-cli run-code --filename=tests/api-career-check.js
async page => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.reload()
  await page.waitForFunction(() => [...document.querySelectorAll('[data-animate-text]')].some(el => +getComputedStyle(el).opacity >= .999))
  const titles = await page.locator('.timeline > li h3').allInnerTexts()
  if (titles[0] !== 'SAP') throw new Error(`Current employer must lead: ${titles}`)
  if (await page.locator('.timeline > li').count() < 2) throw new Error('Expected several stations from the API data')
  const roles = await page.locator('.timeline > li:first-child .rotation-title').allInnerTexts()
  if (roles.length < 2) throw new Error('Roles at the same employer must be grouped')
  const toggles = page.getByRole('button', { name: 'Show more', exact: true })
  const count = await toggles.count()
  for (let index = 0; index < count; index++) {
    const button = page.getByRole('button', { name: 'Show more', exact: true }).nth(index)
    const role = button.locator('xpath=ancestor::div[contains(@class,"rotation")][1]')
    await role.locator('.rotation-preview, .rotation-title').first().click()
    await page.waitForFunction(() => document.querySelectorAll('[aria-expanded="true"]').length === 1 && document.querySelectorAll('.timeline > li').length === 1)
    for (const field of await page.locator('.rotation-more [data-animate-text]').all()) {
      await field.scrollIntoViewIfNeeded()
      await page.waitForFunction(el => +getComputedStyle(el).opacity >= .999, await field.elementHandle())
    }
    if (await page.evaluate(() => [document.documentElement, ...document.querySelectorAll('.experience-card, .experience-scroll')].some(el => el.scrollWidth > el.clientWidth))) throw new Error('Horizontal scrolling with expanded details')
    await page.getByRole('button', { name: 'Show less', exact: true }).click()
    await page.waitForFunction(n => document.querySelectorAll('.timeline > li').length === n && !document.querySelector('[aria-expanded="true"]'), titles.length)
    for (const station of await page.locator('.timeline > li').all()) {
      await station.scrollIntoViewIfNeeded()
      await page.waitForFunction(el => +getComputedStyle(el).opacity >= .999 && [...el.querySelectorAll('[data-animate-text]')].filter(field => { const box = field.getBoundingClientRect(); return box.top >= 0 && box.bottom <= innerHeight }).every(field => +getComputedStyle(field).opacity >= .999), await station.elementHandle())
    }
  }
  if (await page.locator('.skill-list').count()) throw new Error('Skills are not shown')
  return `PASS: ${titles.length} stations, ${roles.length} grouped roles, ${count} expandable roles`
}
