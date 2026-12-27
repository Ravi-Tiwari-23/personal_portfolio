const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createInterface } = require('node:readline');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const origin = 'http://127.0.0.1:5025';
const output = path.resolve(process.env.PORTFOLIO_QA_OUTPUT || 'output/portfolio-cinematic');
fs.mkdirSync(output, { recursive: true });
const routes = ['/', '/projects', '/projects/printeze', '/about', '/contact?service=business', '/services/web-development', '/missing-v5-page'];

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
  const transport = process.env.PORTFOLIO_QA_PYTHON && spawn(process.env.PORTFOLIO_QA_PYTHON,
    ['tests/portfolio_v5_preview.py', '--bridge'], { stdio: ['pipe', 'pipe', 'inherit'] });
  const pending = new Map();
  let serial = 0;
  if (transport) {
    createInterface({ input: transport.stdout }).on('line', line => {
      const message = JSON.parse(line);
      pending.get(message.id)?.(message);
      pending.delete(message.id);
    });
    transport.on('exit', () => pending.forEach(resolve => resolve({ status: 502, body: '' })));
  }
  async function browserContext(options) {
    const context = await browser.newContext(options);
    if (transport) {
      await context.route('**/*', async route => {
        const request = route.request();
        if (new URL(request.url()).origin !== origin) return route.abort();
        const headers = await request.allHeaders();
        const id = ++serial;
        const message = await new Promise(resolve => {
          pending.set(id, resolve);
          transport.stdin.write(JSON.stringify({
            id, url: request.url(), method: request.method(), headers,
            body: request.postDataBuffer()?.toString('base64') || '',
          }) + '\n');
        });
        return route.fulfill({ status: message.status, headers: message.headers, body: Buffer.from(message.body, 'base64') });
      });
    }
    return context;
  }
  const matrix = [];
  try {
    for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
      const context = await browserContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      for (const route of routes) {
        const response = await page.goto(origin + route);
        assert.equal(response.status(), route.startsWith('/missing') ? 404 : 200, route);
        for (const theme of ['light', 'dark']) {
          await page.locator('html').evaluate((root, value) => { root.dataset.theme = value; }, theme);
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, [width, theme, route].join(' '));
          matrix.push({ width, theme, route });
          if (route === '/' && theme === 'dark' && [390, 1440].includes(width)) {
            if (width >= 720) await page.waitForFunction(() => document.documentElement.classList.contains('cinema-rendered'));
            else await page.waitForFunction(async () => {
              const asset = new Image();
              asset.src = getComputedStyle(document.querySelector('.cinema-mobile-core')).backgroundImage.slice(5, -2);
              await asset.decode();
              return asset.naturalWidth > 0;
            });
            await page.screenshot({ path: path.join(output, `home-${width}.png`), fullPage: true, style: '.home-page main * { content-visibility:visible!important; }' });
            await page.screenshot({ path: path.join(output, `hero-${width}.png`) });
          }
        }
      }
      assert.deepEqual(errors, []);
      await context.close();
    }

    const context = await browserContext({ viewport: { width: 1180, height: 760 }, recordVideo: { dir: output, size: { width: 1180, height: 760 } } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
      window.v5Metrics = { lcp: null, cls: 0, longestEvent: null };
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) window.v5Metrics.lcp = entry.startTime;
      }).observe({ type: 'largest-contentful-paint', buffered: true });
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) if (!entry.hadRecentInput) window.v5Metrics.cls += entry.value;
      }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (entry.interactionId) window.v5Metrics.longestEvent = Math.max(window.v5Metrics.longestEvent || 0, entry.duration);
        }
      }).observe({ type: 'event', durationThreshold: 16, buffered: true });
    });
    await page.goto(origin);
    const title = () => page.locator('[data-v5-slide][data-state=active] [data-slide-title]').textContent();
    const scene = page.locator('[data-cinema-scene]');
    await page.waitForFunction(() => document.documentElement.classList.contains('cinema-rendered'));
    const firstScene = await scene.evaluate(canvas => canvas.toDataURL());
    await page.mouse.move(965, 250, { steps: 12 });
    await page.waitForTimeout(800);
    assert.notEqual(await scene.evaluate(canvas => canvas.toDataURL()), firstScene);
    const circuit = page.locator('.v5-hero .v5-packets path').first();
    const position = () => circuit.evaluate(node => getComputedStyle(node).strokeDashoffset);
    const signalStart = await position();
    await page.waitForTimeout(200);
    assert.notEqual(await position(), signalStart);
    await page.mouse.move(2, 2);
    await page.evaluate(() => window.scrollTo({ top: document.querySelector('#projects').offsetTop - 75, behavior: 'smooth' }));
    await page.locator('.v5-carousel-controls').scrollIntoViewIfNeeded();
    const first = await title();
    await page.waitForFunction(first => document.querySelector('[data-v5-slide][data-state=active] [data-slide-title]')?.textContent !== first, first);
    await page.getByRole('button', { name: 'Pause slideshow' }).click();
    const pausedTitle = await title();
    await page.mouse.move(1, 1);
    await page.waitForTimeout(5200);
    assert.equal(await title(), pausedTitle);
    await page.getByRole('button', { name: 'Next featured project' }).click();
    assert.notEqual(await title(), pausedTitle);
    const afterArrow = await title();
    await page.keyboard.press('ArrowLeft');
    assert.notEqual(await title(), afterArrow);
    await page.getByRole('button', { name: 'Resume slideshow' }).click();
    await page.keyboard.press('Tab');
    await page.mouse.move(1, 1);
    const resumed = await title();
    await page.waitForFunction(previous => document.querySelector('[data-v5-slide][data-state=active] [data-slide-title]')?.textContent !== previous, resumed);
    await page.evaluate(() => window.scrollTo({ top: document.querySelector('#services').offsetTop - 90, behavior: 'smooth' }));
    await page.waitForTimeout(1700);
    const movingArt = page.locator('#services .v5-art-main').first();
    assert.equal(await movingArt.evaluate(node => getComputedStyle(node).animationPlayState), 'running');
    await page.evaluate(() => window.scrollTo({ top: document.querySelector('#process').offsetTop - 90, behavior: 'smooth' }));
    await page.waitForTimeout(1600);
    assert.deepEqual(errors, []);
    const metrics = await page.evaluate(() => window.v5Metrics);
    const video = page.video();
    await context.close();
    await video.saveAs(path.join(output, 'motion-demo.webm'));

    const mobile = await browserContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const phone = await mobile.newPage();
    const mobileRequests = [];
    phone.on('request', request => mobileRequests.push(request.url()));
    await phone.goto(origin);
    await phone.locator('.cinema-hero-object').scrollIntoViewIfNeeded();
    assert(mobileRequests.some(url => url.endsWith('/circuit-core-mobile.webp')));
    assert(!mobileRequests.some(url => url.endsWith('/cinematic-scene.js')));
    const mobileSignal = phone.locator('.cinema-mobile-trace i').first();
    const mobileOffset = await mobileSignal.evaluate(signal => getComputedStyle(signal).transform);
    await phone.waitForFunction(offset => getComputedStyle(document.querySelector('.cinema-mobile-trace i')).transform !== offset, mobileOffset);
    const mobileCore = phone.locator('.cinema-mobile-core');
    const mobileFrame = await mobileCore.evaluate(core => getComputedStyle(core).transform);
    await phone.evaluate(() => window.scrollBy({ top: 120, behavior: 'instant' }));
    await phone.waitForFunction(frame => getComputedStyle(document.querySelector('.cinema-mobile-core')).transform !== frame, mobileFrame);
    await phone.locator('.menu-toggle').click();
    await phone.keyboard.press('Escape');
    assert.equal(await phone.locator('.menu-toggle').getAttribute('aria-expanded'), 'false');
    const deck = phone.locator('.v5-deck');
    await deck.scrollIntoViewIfNeeded();
    const box = await deck.boundingBox();
    const session = await mobile.newCDPSession(phone);
    const x = Math.round(box.x + box.width * .72), y = Math.round(box.y + box.height * .45);
    const before = await deck.locator('[data-state=active] [data-slide-title]').textContent();
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 100, y }] });
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    assert.notEqual(await deck.locator('[data-state=active] [data-slide-title]').textContent(), before);
    await phone.getByRole('link', { name: /Business websites/ }).click();
    assert.equal(await phone.getByLabel('Project type').inputValue(), 'business');
    await phone.getByRole('button', { name: 'Continue' }).click();
    await phone.getByRole('button', { name: 'Continue' }).click();
    assert.equal(await phone.getByLabel('Project requirements').evaluate(node => node.validity.valid), false);
    await phone.getByLabel('Project requirements').fill('A responsive website for a local business.');
    await phone.getByRole('button', { name: 'Continue' }).click();
    await phone.getByRole('button', { name: 'Back', exact: true }).click();
    assert.equal(await phone.getByLabel('Project requirements').inputValue(), 'A responsive website for a local business.');
    await phone.getByRole('button', { name: 'Continue' }).click();
    await phone.getByLabel('Full name').fill('V5 Browser QA');
    await phone.getByLabel('Email address').fill('v5-browser@example.com');
    const [submission] = await Promise.all([
      phone.waitForResponse(response => response.request().method() === 'POST'),
      phone.getByRole('button', { name: 'Send project inquiry' }).click(),
    ]);
    assert.equal(submission.status(), 302, submission.status() === 302 ? '' : (await submission.text()).match(/<div class="form-errors"[^>]*>(.*?)<\/div>|<h1>(.*?)<\/h1>/s)?.[0]);
    await phone.getByText('Message shipped. No bugs attached.').waitFor();
    await mobile.close();

    const reducedContext = await browserContext({ reducedMotion: 'reduce' });
    const reduced = await reducedContext.newPage();
    await reduced.goto(origin);
    assert.equal(await reduced.locator('[data-v5-rotation]').isDisabled(), true);
    assert.equal(await reduced.getByLabel('Motion mode').inputValue(), 'reduced');
    assert.equal(await reduced.getByLabel('Motion mode').locator('option[value=full]').evaluate(option => option.disabled), true);
    assert.equal(await reduced.locator('.v5-hero .v5-packets path').first().evaluate(node => getComputedStyle(node).animationName), 'none');
    await reduced.getByLabel('Motion mode').selectOption('off');
    await reduced.reload();
    assert.equal(await reduced.getByLabel('Motion mode').inputValue(), 'off');
    await reduced.waitForFunction(() => document.documentElement.classList.contains('cinema-rendered'));
    const still = await reduced.locator('[data-cinema-scene]').evaluate(canvas => canvas.toDataURL());
    await reduced.waitForTimeout(250);
    assert.equal(await reduced.locator('[data-cinema-scene]').evaluate(canvas => canvas.toDataURL()), still);
    await reducedContext.close();
    const sweepContext = await browserContext({ reducedMotion: 'reduce' });
    const sweep = await sweepContext.newPage();
    await sweep.goto(origin);
    const services = await sweep.locator('#services .v5-service').evaluateAll(links =>
      links.map(link => new URL(link.href).searchParams.get('service')));
    assert.deepEqual(services, ['business', 'portfolio', 'ecommerce', 'redesign', 'custom_web_app', 'api_automation', 'hosting']);
    for (const service of services) {
      await sweep.goto(origin);
      await sweep.locator(`#services .v5-service[href*="service=${service}"]`).click();
      assert.equal(await sweep.getByLabel('Project type').inputValue(), service);
    }
    await sweep.goto(origin + '/#skills');
    const stack = sweep.locator('#skills');
    await stack.getByRole('button', { name: 'Document automation', exact: true }).click();
    assert.equal(await stack.locator('.v5-stack-card:visible').count(), 1);
    await stack.getByRole('button', { name: 'All tools' }).click();
    assert(await stack.locator('.v5-stack-card:visible').count() > 1);
    await sweep.locator('#faq summary').first().click();
    assert(await sweep.locator('#faq details').first().evaluate(details => details.open));
    await sweepContext.close();
    const noScriptContext = await browserContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    const noScript = await noScriptContext.newPage();
    await noScript.goto(origin + '/contact?service=business');
    assert.equal(await noScript.getByLabel('Project type').inputValue(), 'business');
    for (const label of ['Project requirements', 'Full name', 'Email address']) assert.equal(await noScript.getByLabel(label).isVisible(), true);
    await noScriptContext.close();
    const accessibility = {};
    if (process.env.PORTFOLIO_QA_AXE) {
      const auditContext = await browserContext({ reducedMotion: 'reduce' });
      const auditPage = await auditContext.newPage();
      for (const route of ['/', '/projects', '/about', '/contact?service=business', '/services/web-development']) {
        await auditPage.goto(origin + route);
        await auditPage.evaluate(fs.readFileSync(process.env.PORTFOLIO_QA_AXE, 'utf8'));
        accessibility[route] = await auditPage.evaluate(async () => {
          const { violations, passes } = await axe.run();
          return { passes: passes.length, violations: violations.map(({ id, impact, nodes }) => ({
            id, impact, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
          })) };
        });
      }
      await auditContext.close();
    }
    fs.writeFileSync(path.join(output, 'browser.json'), JSON.stringify({ matrix, metrics, accessibility, verified: ['autoplay', 'carousel arrows', 'keyboard', 'pause', 'resume', 'touch swipe', 'circuits', 'service animation', 'Escape navigation', 'wizard validation and back', 'CSRF-protected inquiry', 'reduced motion', 'no JavaScript'] }, null, 2));
    console.log(`${matrix.length} route, theme and viewport checks plus interactive browser checks passed.`);
  } finally {
    await browser.close();
    transport?.stdin.end();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
