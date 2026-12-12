'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const root = __dirname;
const output = path.join(root, 'evidence');
const playwright = process.env.PLAYWRIGHT_MODULE
  ? require(process.env.PLAYWRIGHT_MODULE)
  : require('playwright');
const checks = [];
const check = (name, detail) => checks.push({ name, passed: true, detail });
const server = http.createServer((request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  const file = path.join(root, pathname === '/' ? 'index.html' : pathname);
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    response.writeHead(404).end('Not found');
    return;
  }
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
  response.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
  fs.createReadStream(file).pipe(response);
});

(async () => {
  fs.mkdirSync(output, { recursive: true });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  let browser;
  const pageErrors = [];
  const unexpectedRequests = [];
  try {
    browser = await playwright.chromium.launch({
      headless: true,
      ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE } : {})
    });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    page.on('pageerror', error => pageErrors.push(error.message));
    page.on('request', request => {
      if (!request.url().startsWith(origin + '/')) unexpectedRequests.push(request.url());
    });
    await page.goto(origin, { waitUntil: 'networkidle' });

    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const measured = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }));
      assert(measured.content <= measured.viewport, `After overflows at ${width}px: ${measured.content}px`);
      check(`After fits ${width}px viewport`, measured);
    }
    await page.screenshot({ path: path.join(output, 'after-desktop.png'), fullPage: true });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#before-switch').click();
    const overflow = await page.evaluate(() => ({ viewport: innerWidth, content: document.documentElement.scrollWidth }));
    assert(overflow.content > overflow.viewport, 'Before should reproduce horizontal overflow');
    check('Before reproduces horizontal overflow on a phone', overflow);
    await page.screenshot({ path: path.join(output, 'before-mobile.png'), fullPage: true });

    await page.locator('.product-logo').focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.className), 'plan-link');
    check('Before Explore cannot be reached with Tab', 'Focus goes directly from the product logo to the plan link.');

    await page.locator('#email').fill('not-an-email');
    await page.locator('.submit-button').click();
    assert.match(await page.locator('#form-result').innerText(), /accepted without checking/);
    assert.equal(await page.locator('#name').getAttribute('aria-invalid'), null);
    check('Before accepts blank name and invalid email without validation', 'The result explicitly describes unchecked local acceptance.');

    await page.locator('#after-switch').click();
    await page.locator('.product-logo').focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'after-menu');
    await page.keyboard.press('Enter');
    assert.equal(await page.locator('#product-nav').isVisible(), true);
    assert.equal(await page.locator('#after-menu').getAttribute('aria-expanded'), 'true');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Plans');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#product-nav').isVisible(), false);
    assert.equal(await page.evaluate(() => document.activeElement.id), 'after-menu');
    check('After supports Tab, Enter, Escape, and focus restoration', 'Explore opens with Enter; Plans receives Tab focus; Escape closes and restores Explore focus.');

    await page.keyboard.press('Space');
    assert.equal(await page.locator('#product-nav').isVisible(), true);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Contact');
    await page.keyboard.press('Tab');
    assert.equal(await page.locator('#product-nav').isVisible(), false);
    assert.equal(await page.evaluate(() => document.activeElement.className), 'plan-link');
    check('After supports Space and closes when focus leaves the menu', 'No keyboard focus trap.');

    await page.locator('#after-menu').click();
    await page.locator('#demo-title').click();
    assert.equal(await page.locator('#product-nav').isVisible(), false);
    check('After closes menu on an outside click');

    await page.locator('.submit-button').click();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'name');
    assert.equal(await page.locator('#name-error').innerText(), 'Enter your name.');
    assert.equal(await page.locator('#email-error').innerText(), 'Enter your email address.');
    assert.equal(await page.locator('#name').getAttribute('aria-invalid'), 'true');
    assert.equal(await page.locator('#email').getAttribute('aria-invalid'), 'true');
    check('After validates empty required fields and focuses the first error');

    await page.locator('#name').fill('Alex Morgan');
    await page.locator('#email').fill('not-an-email');
    await page.locator('.submit-button').click();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'email');
    assert.match(await page.locator('#email-error').innerText(), /alex@example.com/);
    assert.equal(await page.locator('#name-error').isVisible(), false);
    check('After identifies malformed email and clears corrected name error');

    await page.locator('#email').fill('alex@example.com');
    await page.locator('.submit-button').click();
    assert.match(await page.locator('#form-result').innerText(), /pass the local checks/);
    assert.match(await page.locator('#form-result').innerText(), /nothing was sent or saved/);
    assert.equal(await page.locator('#email-error').isVisible(), false);
    check('After accepts valid input with an explicit local-only result');
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.locator('#name').inputValue(), '');
    assert.equal(await page.locator('#email').inputValue(), '');
    check('Page does not retain demo input after reload');
    await page.screenshot({ path: path.join(output, 'after-mobile.png'), fullPage: true });

    assert.deepEqual(unexpectedRequests, []);
    assert.deepEqual(pageErrors, []);
    check('No external HTTP requests or JavaScript page errors', { unexpectedRequests, pageErrors });
    const report = { verifiedAt: new Date().toISOString(), browser: await browser.version(), checks };
    fs.writeFileSync(path.join(output, 'verification.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify(report, null, 2));
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
