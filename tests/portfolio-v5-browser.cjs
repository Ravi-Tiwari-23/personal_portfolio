const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createInterface } = require('node:readline');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

const origin = 'http://127.0.0.1:5025';
const output = path.resolve(process.env.PORTFOLIO_QA_OUTPUT || 'output/portfolio-cinematic');
fs.mkdirSync(output, { recursive: true });
const routes = ['/', '/projects', '/projects/printeze', '/about', '/resume', '/contact?service=business', '/services/web-development', '/missing-v5-page'];
const heroImage = '.home-scene img';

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
    for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
      for (const theme of ['dark', 'light']) {
        const savedContext = await browserContext({ viewport, reducedMotion: 'reduce' });
        const saved = await savedContext.newPage();
        await saved.addInitScript(value => {
          localStorage.setItem('portfolio-theme', value);
          new PerformanceObserver(entries => {
            if (entries.getEntriesByName('first-contentful-paint').length) {
              window.themeAtFirstPaint = document.documentElement.dataset.theme;
            }
          }).observe({ type: 'paint', buffered: true });
        }, theme);
        // The theme and image must be ready even while a deferred script is still downloading.
        let releaseNotebook;
        const notebookGate = new Promise(resolve => { releaseNotebook = resolve; });
        await saved.route('**/notebook.js', async route => { await notebookGate; await route.fallback(); });
        let releaseImage;
        const imageGate = new Promise(resolve => { releaseImage = resolve; });
        await saved.route('**/hero-processor-light-*.webp', async route => { await imageGate; await route.fallback(); });
        const requests = [];
        saved.on('request', request => {
          const filename = new URL(request.url()).pathname.split('/').pop();
          if (/^hero-processor-light-\d+\.(webp|avif)$/.test(filename)) requests.push(filename);
        });
        try {
          await saved.goto(origin, { waitUntil: 'commit' });
          await saved.waitForFunction(() => window.themeAtFirstPaint);
          assert.equal(await saved.evaluate(() => window.themeAtFirstPaint), theme);
          assert(await saved.locator('.home-scene .media-skeleton').isVisible());
          assert(await saved.getByRole('heading', { level: 1 }).isVisible());
          releaseImage();
          const image = saved.locator(heroImage);
          const filename = `hero-processor-light-${viewport.width === 390 ? '480' : '960'}.webp`;
          assert.equal(await image.evaluate(async img => { await img.decode(); return new URL(img.currentSrc).pathname.split('/').pop(); }), filename);
          assert(await image.evaluate(img => performance.getEntriesByName(img.currentSrc).some(entry => entry.initiatorType === 'link')));
          releaseNotebook();
          await saved.waitForLoadState('load');
          assert.deepEqual(requests, [filename]);
          assert.equal(await saved.locator('.home-scene').getAttribute('data-media-state'), 'ready');
          assert.equal(await saved.locator('.home-scene .media-skeleton').isVisible(), false);
        } finally {
          releaseImage();
          releaseNotebook();
          await savedContext.close();
        }
      }
    }

    for (const width of [320, 360, 390, 414, 768, 1024, 1101, 1280, 1440, 1920]) {
      const context = await browserContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' });
      const page = await context.newPage();
      const errors = [];
      const footersByTheme = new Map();
      page.on('pageerror', error => errors.push(error.message));
      for (const route of routes) {
        const response = await page.goto(origin + route);
        assert.equal(response.status(), route.startsWith('/missing') ? 404 : 200, route);
        if (width === 390) {
          const controls = await page.locator('a, button, summary').allTextContents();
          assert(!controls.some(text => /[←↑→↓↖↗↘↙]/.test(text)), route + ' has an arrow in a control');
        }
        for (const theme of ['light', 'dark']) {
          await page.locator('html').evaluate((root, value) => { root.dataset.theme = value; }, theme);
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, [width, theme, route].join(' '));
          if ([390, 1440].includes(width)) {
            const footer = page.getByRole('contentinfo');
            await footer.scrollIntoViewIfNeeded();
            assert.equal(await footer.getByRole('link', { name: 'Send a project brief' }).getAttribute('href'),
              '/contact?inquiry=website');
            assert.equal(await footer.evaluate(node => node.getAnimations({ subtree: true }).length), 0,
              'The footer must stay still with reduced motion');
            const signature = await footer.evaluate(node => {
              const grid = node.querySelector('.footer-grid');
              const style = getComputedStyle(node);
              return {
                links: [...node.querySelectorAll('a')].map(link => [link.textContent.trim(), link.getAttribute('href')]),
                background: style.background,
                columns: getComputedStyle(grid).gridTemplateColumns,
                height: Math.round(node.getBoundingClientRect().height),
              };
            });
            if (route === '/') {
              footersByTheme.set(theme, signature);
              await footer.screenshot({ path: path.join(output, `footer-${width}-${theme}.png`) });
            } else {
              assert.deepEqual(signature, footersByTheme.get(theme), `Footer differs on ${route}, ${width}px, ${theme}`);
            }
            await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
          }
          matrix.push({ width, theme, route });
          if (route === '/' && [390, 1440].includes(width)) {
            await page.locator('.site-header').screenshot({ path: path.join(output, `navbar-${width}-${theme}.png`) });
          }
          if (route === '/' && theme === 'dark' && [390, 1440].includes(width)) {
            await page.locator(heroImage).evaluate(image => image.decode());
            await page.screenshot({ path: path.join(output, `home-${width}.png`), fullPage: true, style: '.home-page main * { content-visibility:visible!important; }' });
            await page.screenshot({ path: path.join(output, `hero-${width}.png`) });
          }
        }
      }
      assert.deepEqual(errors, []);
      await context.close();
    }

    for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
      const mobile = viewport.width < 720;
      const view = await browserContext({ viewport, isMobile: mobile, hasTouch: mobile });
      const tab = await view.newPage();
      await tab.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', { value: {
          writeText: async text => { window.copiedEmail = text; }
        } });
      });
      await tab.goto(origin + '/about');
      const footer = tab.getByRole('contentinfo');
      await footer.evaluate(node => window.scrollBy({
        top: node.getBoundingClientRect().top - innerHeight + node.offsetHeight * .32, behavior: 'instant'
      }));
      await tab.waitForFunction(() => document.querySelector('[data-footer]').classList.contains('v5-in-view'));
      const noteOffset = () => new DOMMatrixReadOnly(getComputedStyle(document.querySelector('.letter-note')).transform).m42;
      if (await tab.evaluate(() => CSS.supports('animation-timeline:view()'))) {
        assert(await tab.evaluate(noteOffset) > 50, 'The note starts inside the envelope');
        assert(await footer.evaluate(node => node.getAnimations({ subtree: true })
          .some(a => a.animationName === 'mail-lift' && a.timeline instanceof ViewTimeline)));
      }
      await tab.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
      await tab.waitForFunction(() => document.querySelector('.letter-note').getAnimations()
        .some(a => a.effect.getComputedTiming().progress === 1));
      assert.equal(await tab.evaluate(noteOffset), 0, 'The note lifts out as the footer enters');
      const email = await footer.locator('.footer-email a').textContent();
      await footer.getByRole('button', { name: 'Copy email address' }).click();
      assert.equal(await tab.evaluate(() => window.copiedEmail), email);
      assert.equal(await footer.getByRole('status').textContent(), 'Email copied');
      await view.close();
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
    const heroTitle = page.getByRole('heading', { name: /Ravi.*Tiwari/i, level: 1 });
    await heroTitle.waitFor();
    const scene = page.locator('.camera');
    const primary = page.locator('.home-actions .home-button');
    const initialColor = await primary.evaluate(node => getComputedStyle(node).backgroundColor);
    const sceneStart = await scene.evaluate(node => getComputedStyle(node).transform);
    await page.waitForFunction(({ selector, start }) => getComputedStyle(document.querySelector(selector)).transform !== start, { selector: '.camera', start: sceneStart });
    assert.deepEqual(await scene.evaluate(node => node.getAnimations().map(animation => animation.animationName)), ['levitate']);
    assert.equal(await page.locator('.home-actions a[href="/resume/download"]').count(), 1);
    assert.match(await heroTitle.textContent(), /Ravi Kumar Tiwari/);
    for (const selector of ['.signal-field']) {
      const start = await page.locator(selector).evaluate(canvas => canvas.toDataURL());
      await page.waitForFunction(({selector, start}) => document.querySelector(selector).toDataURL() !== start, {selector, start});
    }
    await page.locator('[data-reel-open]').click();
    const reel = page.locator('.work-reel');
    await reel.locator('[data-play]').click();
    assert.equal(await reel.locator('[data-play]').textContent(), 'Play');
    const firstShot = await reel.locator('img').getAttribute('src');
    await reel.locator('[data-next]').click();
    await reel.locator('.reel-frame:not([aria-busy]) img').waitFor();
    assert.notEqual(await reel.locator('img').getAttribute('src'), firstShot);
    await page.keyboard.press('ArrowLeft');
    await reel.locator('.reel-frame:not([aria-busy]) img').waitFor();
    assert.equal(await reel.locator('img').getAttribute('src'), firstShot);
    await page.keyboard.press('Escape');
    assert(!await reel.isVisible());
    await page.mouse.move(412, 252);
    await page.mouse.wheel(0, 220);
    await page.waitForFunction(() => window.scrollY > 80);
    await page.locator('.desktop-nav a[data-home-section=projects]').click();
    await page.waitForFunction(() => {
      const inset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
      return Math.abs(document.querySelector('#projects').getBoundingClientRect().top - inset) < 3;
    });
    assert(await page.locator('#projects').evaluate(node => node.getBoundingClientRect().top >= document.querySelector('.site-header').getBoundingClientRect().bottom));
    const gridCards = page.locator('[data-layout=grid] [data-v5-slide]');
    const catalogue = page.locator('.catalogue-button');
    assert.equal(await catalogue.getAttribute('href'), '/projects');
    assert(await catalogue.evaluate(node => getComputedStyle(node).borderTopStyle === 'solid'));
    await page.waitForFunction(color =>
      getComputedStyle(document.querySelector('.home-actions .home-button')).backgroundColor !== color, initialColor);
    const more = page.locator('[data-featured-more]');
    const featuredCategories = await gridCards.evaluateAll(cards => cards.map(card => card.dataset.v5Category));
    assert(featuredCategories.length > 4);
    assert.equal(await gridCards.filter({ visible: true }).count(), 4);
    await more.click();
    assert.equal(await more.getAttribute('aria-expanded'), 'true');
    assert(await gridCards.evaluateAll(cards => cards.every(card => !card.inert && card.offsetWidth)));
    await more.click();
    assert.equal(await gridCards.filter({ visible: true }).count(), 4);
    const filter = page.locator('[data-v5-filter]').last();
    const categoryName = await filter.getAttribute('data-v5-filter');
    const matches = featuredCategories.filter(name => name === categoryName);
    await filter.click();
    assert(await more.isHidden());
    assert.deepEqual(await gridCards.filter({ visible: true }).evaluateAll(cards => cards.map(card => card.dataset.v5Category)), matches);
    assert.match(await page.locator('[data-featured-status]').innerText(), new RegExp('^' + matches.length + ' featured'));
    await page.locator('[data-view=slides]').click();
    assert(await filter.isHidden());
    assert.equal(await page.locator('#featured-grid [data-v5-slide][hidden]').count(), 0);
    await page.locator('[data-view=grid]').click();
    assert.equal(await filter.getAttribute('aria-pressed'), 'true');
    assert.equal(await gridCards.filter({ visible: true }).count(), matches.length);
    await page.locator('[data-v5-filter=""]').click();
    const preview = gridCards.first().locator('.study-preview');
    await preview.locator('summary').click();
    assert(await preview.locator('p').first().isVisible());
    await preview.locator('summary').click();
    assert.equal(await preview.evaluate(node => node.open), false);
    await page.getByRole('button', { name: 'Slideshow', exact: true }).click();
    await page.locator('.v5-carousel-controls').scrollIntoViewIfNeeded();
    await page.mouse.move(1, 1);
    await page.waitForFunction(() => !document.querySelector('.v5-hero').classList.contains('hero-in-view'));
    await page.waitForFunction(() => {
      const carousel = document.querySelector('[data-v5-carousel]');
      return !carousel.matches(':hover,:focus-within') && carousel.getBoundingClientRect().top < innerHeight;
    });
    // Simulate a layout change where a matching leave event was never delivered.
    await page.locator('[data-v5-carousel]').dispatchEvent('mouseenter');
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
    await page.locator('.home-service-card').first().scrollIntoViewIfNeeded();
    await page.locator('.home-service-card.v5-revealed').first().waitFor();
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
    const mobileScene = phone.locator(heroImage);
    await mobileScene.evaluate(image => image.decode());
    assert.match(await mobileScene.evaluate(image => image.currentSrc), /hero-processor-light-480\.webp$/);
    assert(!mobileRequests.some(url => /vendor\/|embers\.js/.test(url)));
    assert(!mobileRequests.some(url => url.endsWith('/cinematic-scene.js')));
    const mobileSceneStart = await phone.locator(".camera").evaluate(node => getComputedStyle(node).transform);
    await phone.waitForFunction(({ selector, start }) => getComputedStyle(document.querySelector(selector)).transform !== start, { selector: '.camera', start: mobileSceneStart });
    const pulse = await phone.locator('.orbit').evaluate(node => getComputedStyle(node, '::after').transform);
    assert.notEqual(pulse, 'none');
    await phone.waitForFunction(start => getComputedStyle(document.querySelector('.orbit'), '::after').transform !== start, pulse);
    // The first card is near the fold. Hidden screenshots must wait until needed.
    assert.deepEqual(mobileRequests.filter(url => url.includes('/images/projects/')).map(url => url.split('/').pop()), ['printeze.webp']);
    const firstSlide = phone.locator('[data-v5-slide][data-state=active]').first();
    const firstProject = firstSlide.locator('[data-slide-title]');
    assert.match(await firstSlide.getByRole('link', { name: /Read the case study/ }).getAttribute('href'), /^\/projects\/[^/]+$/);
    const heroBounds = await phone.locator('.v5-hero').boundingBox();
    assert(heroBounds.height < 1000, 'Mobile intro stays compact with room for the controls.');
    for (const action of await phone.locator('.home-actions a').all()) {
      const rect = await action.boundingBox();
      assert(rect.width > 0 && rect.x >= 0 && rect.x + rect.width <= 390 && rect.y + rect.height <= 844);
    }
    const heroWork = phone.locator('.home-actions .home-button');
    const heroResume = phone.locator('.home-actions .resume-action');
    const heroReel = phone.locator('[data-reel-open]');
    const focused = locator => locator.evaluate(node => node === document.activeElement);
    await heroWork.focus();
    await phone.keyboard.press('Shift+Tab');
    assert(await focused(heroReel));
    await phone.keyboard.press('Tab');
    assert(await focused(heroWork));
    await phone.keyboard.press('Tab');
    assert(await focused(heroResume));

    // Hold two shots independently to exercise both a slow transition and a stale response.
    const mobileReel = phone.locator('.work-reel');
    const shot = mobileReel.locator('.reel-frame:not([aria-busy]) img');
    const busy = mobileReel.locator('.reel-frame[aria-busy]');
    const readShot = () => mobileReel.evaluate(dialog => ({
      image: new URL(dialog.querySelector('img').currentSrc).pathname,
      link: dialog.querySelector('.reel-link').pathname,
      title: dialog.querySelector('.reel-link').textContent,
      counter: dialog.querySelector('.reel-top b').textContent,
    }));
    let releaseVilla, releaseBook;
    const villaGate = new Promise(resolve => { releaseVilla = resolve; });
    const bookGate = new Promise(resolve => { releaseBook = resolve; });
    await phone.route('**/genvilla-in.webp', async route => { await villaGate; await route.fallback(); });
    await phone.route('**/bookloom.webp', async route => { await bookGate; await route.fallback(); });
    try {
      await heroReel.click();
      await shot.waitFor();
      const initial = await readShot();
      await mobileReel.locator('[data-next]').click();
      await busy.waitFor();
      assert.deepEqual(await readShot(), initial);
      assert.equal(await mobileReel.locator('.reel-progress').evaluate(el => el.getAnimations().length), 0);
      releaseVilla();
      await shot.waitFor();
      const villa = await readShot();
      assert.match(villa.image, /genvilla-in\.webp$/);
      assert.equal(villa.link, '/projects/genvilla-in');
      assert.match(villa.title, /GenVilla/);
      assert.match(villa.counter, /^2 \/ /);
      assert.equal(await mobileReel.locator('.reel-progress').evaluate(el => el.getAnimations().length), 1);
      await mobileReel.locator('[data-next]').click();
      await busy.waitFor();
      assert.deepEqual(await readShot(), villa);
      await phone.keyboard.press('ArrowRight');
      await shot.waitFor();
      const skipped = await readShot();
      assert.match(skipped.image, /campustrack\.webp$/);
      const late = phone.waitForResponse('**/bookloom.webp');
      releaseBook();
      await (await late).finished();
      await phone.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      assert.deepEqual(await readShot(), skipped);
      await phone.keyboard.press('Escape');
    } finally {
      releaseVilla();
      releaseBook();
    }
    await phone.getByRole('link', { name: 'Explore my work' }).click();
    await phone.waitForFunction(() => document.querySelector('#projects').getBoundingClientRect().top < 110);
    assert((await firstProject.boundingBox()).y < 844, 'The first project should be visible at the work anchor.');
    const mobileHeader = phone.locator('.site-header');
    const menuButton = mobileHeader.locator('.menu-toggle');
    assert(await mobileHeader.getByRole('link', { name: 'Ravi Tiwari' }).isVisible());
    assert(await mobileHeader.getByRole('link', { name: 'Résumé' }).isVisible());
    await menuButton.press('Enter');
    const menu = phone.getByRole('navigation', { name: 'Mobile navigation' });
    assert(await menu.getByRole('link', { name: 'Start a project' }).isVisible());
    assert(await menu.getByRole('link', { name: 'Home', exact: true }).evaluate(link => link === document.activeElement));
    assert(await menu.locator('.mobile-menu-contact').isVisible());
    if (process.env.PORTFOLIO_QA_AXE) {
      await phone.evaluate(fs.readFileSync(process.env.PORTFOLIO_QA_AXE, 'utf8'));
      for (const theme of ['dark', 'light']) {
        await phone.locator('html').evaluate((root, value) => { root.dataset.theme = value; }, theme);
        const violations = await phone.evaluate(async () => {
          const result = await axe.run({ runOnly: { type: 'rule', values: ['region'] } });
          return result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(node => node.target) }));
        });
        assert.deepEqual(violations, [], `Open menu landmarks in ${theme} theme`);
      }
      await phone.locator('html').evaluate(root => { root.dataset.theme = 'dark'; });
    }
    await phone.keyboard.press('Escape');
    assert.equal(await menuButton.getAttribute('aria-expanded'), 'false');
    assert(await menuButton.evaluate(button => button === document.activeElement));
    await phone.getByRole('button', { name: 'Slideshow', exact: true }).click();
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
    await deck.locator('[data-state=active] .v5-slide-image img').first().evaluate(image => image.decode());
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
    await phone.getByRole('textbox', { name: 'Email address', exact: true }).fill('v5-browser@example.com');
    let contactPosts = 0;
    phone.on('request', request => { if (request.method() === 'POST') contactPosts += 1; });
    const [submission] = await Promise.all([
      phone.waitForResponse(response => response.request().method() === 'POST'),
      phone.locator('.contact-form').evaluate(form => { form.requestSubmit(); form.requestSubmit(); }),
    ]);
    assert.equal(submission.status(), 302, submission.status() === 302 ? '' : (await submission.text()).match(/<div class="form-errors"[^>]*>(.*?)<\/div>|<h1>(.*?)<\/h1>/s)?.[0]);
    await phone.getByText('Message shipped. No bugs attached.').waitFor();
    assert.equal(contactPosts, 1);
    await mobile.close();

    const reducedContext = await browserContext({ reducedMotion: 'reduce' });
    const reduced = await reducedContext.newPage();
    await reduced.goto(origin);
    assert.equal(await reduced.locator('[data-v5-rotation]').isDisabled(), true);
    assert.equal(await reduced.locator('.site-header [data-motion-mode]').count(), 0);
    const footerMotion = reduced.getByRole('contentinfo').getByLabel('Motion mode');
    assert.equal(await footerMotion.inputValue(), 'reduced');
    assert.equal(await reduced.locator('body').getAttribute('data-palette'), null);
    await reduced.locator('[data-reel-open]').click();
    const still = reduced.locator('.work-reel');
    assert.equal(await still.locator('[data-play]').textContent(), 'Play');
    await still.locator('[data-next]').click();
    await still.locator('.reel-frame:not([aria-busy]) img').waitFor();
    assert.equal(await still.locator('img').evaluate(img => img.getAnimations().length), 0);
    const originalSize = reduced.viewportSize();
    for (const [width, height] of [[320, 568], [568, 320], [667, 375], [844, 390]]) {
      await reduced.setViewportSize({ width, height });
      const fits = await still.evaluate(async dialog => {
        const image = dialog.querySelector('img');
        await image.decode();
        const rect = selector => dialog.querySelector(selector).getBoundingClientRect();
        const photo = image.getBoundingClientRect();
        const bottom = rect('.reel-bottom');
        return photo.height > 0 && rect('.reel-top').bottom <= photo.top &&
          photo.bottom <= bottom.top && bottom.bottom <= innerHeight && bottom.right <= innerWidth;
      });
      assert(fits, 'Reel must leave space for controls at ' + width + 'x' + height);
    }
    await reduced.setViewportSize(originalSize);
    await still.locator('[data-close]').click();
    assert.equal(await footerMotion.locator('option[value=full]').evaluate(option => option.disabled), true);
    assert.equal(await reduced.locator('.camera').evaluate(node => getComputedStyle(node).animationName), 'none');
    assert.equal(await reduced.locator('.orbit').evaluate(node => getComputedStyle(node, '::after').animationName), 'none');
    await reduced.waitForFunction(() => !document.querySelector('.v5-hero').classList.contains('hero-in-view'));
    await footerMotion.selectOption('off');
    await reduced.reload();
    assert.equal(await footerMotion.inputValue(), 'off');
    assert.equal(await reduced.locator('body').getAttribute('data-palette'), null);
    assert.equal(await reduced.locator('.camera').evaluate(node => getComputedStyle(node).animationName), 'none');
    const reducedScene = reduced.locator(heroImage);
    const originalScene = await reducedScene.evaluate(async image => { await image.decode(); return image.currentSrc; });
    const sceneBounds = await reducedScene.boundingBox();
    await reduced.getByRole('button', { name: 'Switch to light theme' }).click();
    assert.deepEqual(await reducedScene.boundingBox(), sceneBounds);
    assert.equal(await reducedScene.evaluate(image => image.currentSrc), originalScene);
    await reduced.reload();
    assert.equal(await reduced.locator('html').getAttribute('data-theme'), 'light');
    await reduced.getByRole('button', { name: 'Switch to dark theme' }).click();
    assert.equal(await reduced.locator('html').getAttribute('data-theme'), 'dark');
    await reducedContext.close();
    const stackContext = await browserContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const experience = await stackContext.newPage();
    await experience.goto(origin);
    assert.equal(await experience.evaluate(() =>
      performance.getEntriesByType('resource').some(entry => entry.name.endsWith('/stack-motion.js'))), false);
    await experience.locator('#skills').evaluate(section => section.scrollIntoView({ behavior: 'instant' }));
    await experience.locator('.stack-live').waitFor();
    assert.equal(await experience.locator('.stack-camera').evaluate(node => getComputedStyle(node).animationName), 'stack-hover');
    const lid = experience.locator('.stack-lid');
    const depth = () => lid.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).m43);
    await experience.getByRole('button', { name: 'Assemble layers' }).click();
    await experience.waitForFunction(() => new DOMMatrix(getComputedStyle(document.querySelector('.stack-lid')).transform).m43 < 20);
    const assembled = await depth();
    await experience.getByRole('button', { name: 'Separate layers' }).click();
    await experience.waitForFunction(z => new DOMMatrix(getComputedStyle(document.querySelector('.stack-lid')).transform).m43 > z * 2, assembled);
    const filters = experience.locator('[data-stack-filter]');
    await filters.first().press('ArrowRight');
    assert.equal(await filters.nth(1).getAttribute('aria-pressed'), 'true');
    assert.equal(await experience.locator('[data-stack-category]:visible').getAttribute('data-stack-category'),
      await filters.nth(1).getAttribute('data-stack-filter'));
    await filters.nth(1).press('End');
    assert.equal(await filters.last().getAttribute('aria-pressed'), 'true');
    await experience.emulateMedia({ reducedMotion: 'reduce' });
    await experience.locator('.stack-live').waitFor({ state: 'detached' });
    assert.equal(await experience.locator('.stack-camera').evaluate(node => getComputedStyle(node).animationName), 'none');
    await stackContext.close();
    const sweepContext = await browserContext({ reducedMotion: 'reduce' });
    const sweep = await sweepContext.newPage();
    await sweep.goto(origin);
    const services = await sweep.locator('#services .home-service-link').evaluateAll(links =>
      links.map(link => new URL(link.href).searchParams.get('service')));
    assert.deepEqual(services, ['business', 'portfolio', 'ecommerce', 'redesign', 'custom_web_app', 'api_automation', 'hosting']);
    for (const service of services) {
      await sweep.goto(origin);
      await sweep.locator(`#services .home-service-link[href*="service=${service}"]`).click();
      assert.equal(await sweep.getByLabel('Project type').inputValue(), service);
    }
    await sweep.goto(origin + '/#skills');
    const stack = sweep.locator('#skills');
    const categoryButtons = stack.locator('[data-stack-filter]');
    const categoryHeights = () => categoryButtons.evaluateAll(buttons => buttons.map(button => button.offsetHeight));
    await stack.getByRole('button', { name: 'All tools' }).waitFor();
    const initialHeights = await categoryHeights();
    assert.equal(new Set(initialHeights).size, 1);
    await stack.getByRole('button', { name: 'Document automation', exact: true }).click();
    assert.equal(await stack.locator('.v5-stack-card:visible').count(), 1);
    await stack.locator('.v5-stack-card:visible .v5-stack-examples summary').press('Enter');
    assert.equal(await stack.locator('.v5-stack-examples[open]').count(), 1);
    assert.deepEqual(await categoryHeights(), initialHeights);
    await stack.getByRole('button', { name: 'All tools' }).click();
    assert(await stack.locator('.v5-stack-card:visible').count() > 1);
    await sweep.locator('#faq summary').first().click();
    assert(await sweep.locator('#faq details').first().evaluate(details => details.open));
    const skillsDrawer = sweep.locator('.v5-stack-more');
    assert.equal(await sweep.evaluate(() => performance.getEntriesByType('resource').some(entry => entry.name.endsWith('/js/skills.js'))), false);
    await skillsDrawer.locator('summary').click();
    await skillsDrawer.locator('.skills-enhanced').waitFor();
    const skill = skillsDrawer.locator('.skill-toggle').first();
    await skill.press('Enter');
    assert.equal(await skill.getAttribute('aria-expanded'), 'true');
    await sweep.goto(origin + '/about');
    await sweep.getByRole('link', { name: /Technical skill notes/ }).click();
    await sweep.locator('#skills-detail').waitFor();
    await sweep.goBack();
    await sweep.getByText('Developer playground', { exact:true }).click();
    for (let hits = 1; hits <= 3; hits++) {
      await sweep.locator('[data-bug-target]').click();
      assert.equal(await sweep.locator('[data-bug-count]').textContent(), String(hits));
    }
    await sweep.locator('[data-reset-bugs]').click();
    assert.equal(await sweep.locator('[data-bug-count]').textContent(), '0');
    await sweep.locator('#terminal-tab').click();
    for (const button of await sweep.locator('[data-terminal-command]').all()) await button.click();
    await sweep.locator('#terminal-command').fill('about');
    await sweep.locator('[data-terminal-form] button').click();
    await sweep.locator('[data-terminal-log] a[href="/projects"]').click();
    await sweep.waitForURL('**/projects');
    await sweepContext.close();

    for (const mode of ['full', 'reduced', 'off']) {
      const galleryContext = await browserContext({ viewport: { width: 1363, height: 936 } });
      await galleryContext.addInitScript(value => localStorage.setItem('portfolio-motion', value), mode);
      const gallery = await galleryContext.newPage();
      await gallery.goto(origin + '/projects');
      const filters = gallery.locator('.filters');
      const category = filters.getByRole('button', { name: 'Geospatial analytics', exact: true });
      const caseLink = gallery.getByRole('link', { name: 'View case study for Falcon Eye', exact: true });
      for (const keyboard of [false, true]) {
        if (keyboard) await category.press('Enter');
        else await category.click();
        await gallery.waitForURL(url => url.searchParams.get('category') === 'Geospatial analytics');
        assert.equal(await category.getAttribute('aria-pressed'), 'true');
        assert.equal(await gallery.locator('.catalogue-count').textContent(), '1 project');
        if (keyboard) await caseLink.press('Enter');
        else await caseLink.click();
        await gallery.waitForURL('**/projects/falcon-eye');
        assert.equal(await gallery.locator('.desktop-nav').getByRole('link', { name: 'Work' }).getAttribute('aria-current'), 'location');
        await gallery.goBack();
        assert.equal(await gallery.locator('.catalogue-count').textContent(), '1 project');
        await gallery.reload();
        assert.equal(await category.getAttribute('aria-pressed'), 'true');
        await filters.getByRole('button', { name: 'All', exact: true }).click();
        await gallery.waitForURL(url => !url.searchParams.get('category'));
        assert.match(await gallery.locator('.catalogue-count').textContent(), /^\d+ projects$/);
      }
      await gallery.goto(origin + '/projects?category=missing-test-category');
      assert.equal(await gallery.locator('.catalogue-count').textContent(), 'No projects');
      await gallery.goto(origin + '/#projects');
      await gallery.waitForFunction(() => document.querySelector('.desktop-nav a[data-home-section=projects]')?.getAttribute('aria-current') === 'location');
      await gallery.locator('.desktop-nav').getByRole('link', { name: 'Résumé' }).click();
      await gallery.waitForURL('**/resume');
      assert.equal(await gallery.locator('main .project-panel').count(), 0);
      assert.equal(await gallery.locator('main h1').count(), 1);
      await gallery.locator('.desktop-nav').getByRole('link', { name: 'About' }).click();
      await gallery.waitForURL('**/about');
      await gallery.locator('.desktop-nav').getByRole('link', { name: 'Contact' }).click();
      await gallery.waitForURL('**/contact');
      assert.equal(await gallery.getByLabel('Email', { exact: true }).getAttribute('type'), 'email');
      await gallery.goBack();
      await gallery.waitForURL('**/about');
      assert.equal(await gallery.locator('.desktop-nav').getByRole('link', { name: 'About' }).getAttribute('aria-current'), 'page');
      await galleryContext.close();
    }

    const catalogContext = await browserContext({ reducedMotion: 'reduce' });
    const catalog = await catalogContext.newPage();
    await catalog.goto(origin + '/projects');
    const categories = await catalog.locator('.filters button:not([data-filter=all])').evaluateAll(buttons => buttons.map(button => button.value));
    const cases = await catalog.locator('.catalogue-project-title a').evaluateAll(links => links.map(link => link.href));
    for (const category of categories) {
      await catalog.getByRole('button', { name: category, exact: true }).click();
      await catalog.waitForURL(url => url.searchParams.get('category') === category);
      const cards = catalog.locator('#project-list .project-row');
      assert((await cards.count()) > 0);
      assert((await cards.evaluateAll(rows => rows.map(row => row.dataset.category))).every(value => value === category.toLowerCase()));
    }
    for (const destination of cases) {
      assert.equal((await catalog.goto(destination)).status(), 200);
      assert.equal(await catalog.locator('.case-nav a').count(), 2);
      const disclosure = catalog.locator('.case-study details').first();
      if (await disclosure.count()) {
        const open = await disclosure.evaluate(node => node.open);
        await disclosure.locator('summary').click();
        assert.equal(await disclosure.evaluate(node => node.open), !open);
      }
    }
    await catalogContext.close();

    const noScriptContext = await browserContext({ javaScriptEnabled: false, viewport: { width: 320, height: 844 } });
    const noScript = await noScriptContext.newPage();
    await noScript.goto(origin);
    assert.equal(await noScript.locator('.stack-assembly').isVisible(), false);
    assert.equal(await noScript.locator('.v5-stack-filters').isVisible(), false);
    assert(await noScript.locator('[data-stack-category]:visible').count() > 1);
    const staticNav = noScript.getByRole('navigation', { name: 'Primary navigation' });
    for (const name of ['Work', 'Services', 'About', 'Résumé', 'Contact']) {
      assert(await staticNav.getByRole('link', { name, exact: true }).isVisible());
    }
    assert.equal(await noScript.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.equal(await noScript.locator(heroImage).evaluate(async image => { await image.decode(); return image.naturalWidth > 0; }), true);
    assert(await noScript.getByRole('link', { name: 'Project catalogue' }).isVisible());
    assert(await noScript.locator('[data-v5-slide]').last().isVisible());
    const lastArtwork = noScript.locator('[data-v5-slide]').last().locator('.v5-slide-image img').first();
    await lastArtwork.scrollIntoViewIfNeeded();
    await lastArtwork.evaluate(image => image.decode());
    for (const width of [320, 1440]) {
      await noScript.setViewportSize({ width, height: 844 });
      const fit = await noScript.locator('.v5-slide-image img.site-capture').evaluateAll(images =>
        images.map(image => {
          const frame = image.closest('.v5-slide-image');
          return getComputedStyle(image).objectFit === 'contain' &&
            Math.abs(image.offsetWidth - frame.clientWidth * .92) <= 1 &&
            Math.abs(image.offsetHeight - frame.clientHeight * .90) <= 1;
        }));
      assert(fit.length > 1 && fit.every(Boolean), 'All screenshots should fit without cropping at ' + width);
    }
    await noScript.setViewportSize({ width: 320, height: 844 });
    await noScript.goto(origin + '/contact?service=business');
    assert.equal(await noScript.getByLabel('Project type').inputValue(), 'business');
    for (const label of ['Project requirements', 'Full name', 'Email address']) {
      assert(await noScript.getByRole('textbox', { name: label, exact: true }).isVisible());
    }
    assert(await noScript.locator('[data-copy-email]').isHidden());
    assert(await noScript.locator('.footer-email a[href^="mailto:"]').isVisible());
    await noScript.goto(origin + '/resume');
    assert.equal(await noScript.locator('.resume-document img').isVisible(), true);
    await noScript.getByRole('contentinfo').getByRole('link', { name: 'Back to top' }).click();
    await noScript.waitForFunction(() => location.hash === '#page-top' && window.scrollY === 0);
    await noScript.getByRole('navigation', { name: 'Footer navigation' }).getByRole('link', { name: 'Certificates' }).click();
    await noScript.waitForURL(origin + '/#certificates');
    await noScriptContext.close();

    for (const javaScriptEnabled of [true, false]) {
      const mobileFilterContext = await browserContext({ javaScriptEnabled, viewport: { width: 390, height: 844 } });
      const mobileFilter = await mobileFilterContext.newPage();
      const picker = mobileFilter.locator('.catalogue-filter-compact');
      const summary = picker.locator('summary');
      const count = mobileFilter.locator('.catalogue-count');
      const assertCategory = async (label, total) => {
        assert.equal(await summary.locator('strong').textContent(), label);
        assert.equal(await picker.locator('a[aria-current=page]').textContent(), label);
        assert.equal(await count.textContent(), total);
      };
      const choose = async label => {
        if (await picker.getAttribute('open') === null) await summary.press('Enter');
        await picker.getByRole('link', { name: label, exact: true }).press('Enter');
        await mobileFilter.waitForURL(url => url.searchParams.get('category') === label);
      };
      await mobileFilter.goto(origin + '/projects');
      const allProjects = await count.textContent();
      await assertCategory('All projects', allProjects);
      await choose('Geospatial analytics');
      await assertCategory('Geospatial analytics', '1 project');
      await choose('E-commerce');
      await assertCategory('E-commerce', '1 project');
      await mobileFilter.goBack({ waitUntil: 'commit' });
      await assertCategory('Geospatial analytics', '1 project');
      await mobileFilter.goBack({ waitUntil: 'commit' });
      await assertCategory('All projects', allProjects);
      await mobileFilter.goForward({ waitUntil: 'commit' });
      await assertCategory('Geospatial analytics', '1 project');
      await mobileFilter.getByRole('link', { name: 'View case study for Falcon Eye', exact: true }).press('Enter');
      await mobileFilter.waitForURL('**/projects/falcon-eye');
      await mobileFilterContext.close();
    }

    const narrowDesktop = await browserContext({ viewport: { width: 1140, height: 840 } });
    const narrowPage = await narrowDesktop.newPage();
    await narrowPage.goto(origin + '/');
    const contactLink = await narrowPage.locator('.desktop-nav').getByRole('link', { name: 'Contact' }).boundingBox();
    const projectButton = await narrowPage.locator('.site-header').getByRole('link', { name: 'Start a project' }).boundingBox();
    assert(contactLink.x + contactLink.width <= projectButton.x, 'Desktop navigation and the project CTA must have separate click targets.');
    await narrowPage.locator('.desktop-nav').getByRole('link', { name: 'Contact' }).click();
    await narrowPage.waitForURL('**/contact');
    await narrowDesktop.close();
    const accessibility = {};
    if (process.env.PORTFOLIO_QA_AXE) {
      const auditContext = await browserContext({ reducedMotion: 'reduce' });
      const auditPage = await auditContext.newPage();
      for (const route of [...routes, '/contact']) {
        await auditPage.goto(origin + route);
        await auditPage.evaluate(fs.readFileSync(process.env.PORTFOLIO_QA_AXE, 'utf8'));
        for (const theme of ['light', 'dark']) {
          await auditPage.locator('html').evaluate((root, value) => { root.dataset.theme = value; }, theme);
          accessibility[route + ' ' + theme] = await auditPage.evaluate(async () => {
          const { violations, passes } = await axe.run();
          return { passes: passes.length, violations: violations.map(({ id, impact, nodes }) => ({
            id, impact, nodes: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
          })) };
        });
      }
      }
      await auditContext.close();
    }
    fs.writeFileSync(path.join(output, 'browser.json'), JSON.stringify({ matrix, metrics, accessibility, verified: ['autoplay', 'carousel arrows', 'keyboard', 'pause', 'resume', 'touch swipe', 'responsive hero artwork', 'image loading skeleton', 'processor float and signal field', 'service links and reveal', 'Escape navigation', 'wizard validation and back', 'CSRF-protected inquiry', 'reduced motion', 'no JavaScript'] }, null, 2));
    const failures = Object.entries(accessibility).filter(([, audit]) => audit.violations.length);
    assert.deepEqual(failures, [], 'Accessibility failures: ' + JSON.stringify(failures));
    console.log(`${matrix.length} route, theme and viewport checks plus interactive browser checks passed.`);
  } finally {
    await browser.close();
    transport?.stdin.end();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
