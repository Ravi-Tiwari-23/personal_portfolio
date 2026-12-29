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
        const requests = [];
        saved.on('request', request => {
          const filename = new URL(request.url()).pathname.split('/').pop();
          if (/^hero-processor.*\.webp$/.test(filename)) requests.push(filename);
        });
        try {
          await saved.goto(origin, { waitUntil: 'commit' });
          await saved.waitForFunction(() => window.themeAtFirstPaint);
          assert.equal(await saved.evaluate(() => window.themeAtFirstPaint), theme);
          const image = saved.locator('.hero-processor');
          const filename = `hero-processor${theme === 'light' ? '-light' : ''}-${viewport.width === 390 ? '480' : '960'}.webp`;
          assert.equal(await image.evaluate(async img => { await img.decode(); return new URL(img.currentSrc).pathname.split('/').pop(); }), filename);
          assert(await image.evaluate(img => performance.getEntriesByName(img.currentSrc).some(entry => entry.initiatorType === 'link')));
          releaseNotebook();
          await saved.waitForLoadState('load');
          assert.deepEqual(requests, [filename]);
        } finally {
          releaseNotebook();
          await savedContext.close();
        }
      }
    }

    for (const width of [320, 360, 390, 414, 768, 1024, 1101, 1280, 1440]) {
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
          if (route === '/' && [390, 1440].includes(width)) {
            await page.locator('.site-header').screenshot({ path: path.join(output, `navbar-${width}-${theme}.png`) });
          }
          if (route === '/' && theme === 'dark' && [390, 1440].includes(width)) {
            await page.locator('.hero-processor').evaluate(image => image.decode());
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
      window.heroWords = [];
      new MutationObserver(() => {
        const word = document.querySelector('[data-hero-word][data-state=current]')?.textContent;
        if (word && window.heroWords.at(-1) !== word) window.heroWords.push(word);
      }).observe(document, { childList: true, subtree: true, attributeFilter: ['data-state'] });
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
    const heroTitle = page.getByRole('heading', { name: 'I build websites, web apps, and automations.' });
    await heroTitle.waitFor();
    const currentWord = page.locator('[data-hero-word][data-state=current]');
    const heroActions = await page.locator('.hero-actions').boundingBox();
    const orbit = page.locator('.hero-orbit');
    const orbitStart = await orbit.evaluate(node => getComputedStyle(node, '::after').transform);
    await page.waitForFunction(start => getComputedStyle(document.querySelector('.hero-orbit'), '::after').transform !== start, orbitStart);
    assert.deepEqual(await page.locator('.hero-field').evaluate(node => node.getAnimations({ subtree: true }).map(animation => animation.animationName)), ['hero-orbit-flow']);
    await page.waitForFunction(() => window.heroWords.length >= 4);
    await page.waitForTimeout(1700);
    assert.deepEqual(await page.evaluate(() => window.heroWords), ['websites.', 'web apps.', 'automations.', 'websites.']);
    assert.equal(await currentWord.textContent(), 'websites.');
    assert.equal((await page.locator('.hero-actions').boundingBox()).y, heroActions.y);
    await page.mouse.move(2, 2);
    await page.evaluate(() => window.scrollTo({ top: document.querySelector('#projects').offsetTop - 75, behavior: 'smooth' }));
    await page.locator('.v5-carousel-controls').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => !document.querySelector('.v5-hero').classList.contains('hero-in-view'));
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
    const processor = phone.locator('.hero-processor');
    await processor.evaluate(image => image.decode());
    assert.match(await processor.evaluate(image => image.currentSrc), /hero-processor-480\.webp$/);
    assert(!mobileRequests.some(url => url.endsWith('/cinematic-scene.js')));
    const mobileWord = await phone.locator('[data-hero-word][data-state=current]').textContent();
    await phone.waitForFunction(old => document.querySelector('[data-hero-word][data-state=current]').textContent !== old, mobileWord);
    const mobileOrbitStart = await phone.locator('.hero-orbit').evaluate(node => getComputedStyle(node, '::after').transform);
    await phone.waitForFunction(start => getComputedStyle(document.querySelector('.hero-orbit'), '::after').transform !== start, mobileOrbitStart);
    const firstProject = phone.locator('#featured-grid .project-card-title a').first();
    assert.match(await firstProject.getAttribute('href'), /^\/projects\/[^/]+$/);
    const projectBounds = await firstProject.boundingBox();
    assert(projectBounds.y + projectBounds.height <= 844, 'The first real featured project title should fit in the first mobile screen.');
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
    assert.equal(await footerMotion.locator('option[value=full]').evaluate(option => option.disabled), true);
    assert.equal(await reduced.locator('.hero-orbit').evaluate(node => getComputedStyle(node, '::after').animationName), 'none');
    await reduced.waitForFunction(() => !document.querySelector('.v5-hero').classList.contains('hero-in-view'));
    assert.equal(await reduced.locator('[data-hero-word][data-state=current]').textContent(), 'websites.');
    await footerMotion.selectOption('off');
    await reduced.reload();
    assert.equal(await footerMotion.inputValue(), 'off');
    assert.equal(await reduced.locator('.hero-orbit').evaluate(node => getComputedStyle(node, '::after').animationName), 'none');
    assert.equal(await reduced.locator('[data-hero-word][data-state=current]').textContent(), 'websites.');
    const reducedProcessor = reduced.locator('.hero-processor');
    const originalProcessor = await reducedProcessor.evaluate(async image => { await image.decode(); return image.currentSrc; });
    const processorBounds = await reducedProcessor.boundingBox();
    await reduced.getByRole('button', { name: 'Switch to light theme' }).click();
    await reduced.waitForFunction(() => document.querySelector('.hero-processor').currentSrc.includes('hero-processor-light-'));
    await reducedProcessor.evaluate(image => image.decode());
    assert.deepEqual(await reducedProcessor.boundingBox(), processorBounds);
    await reduced.reload();
    await reduced.waitForFunction(() => document.querySelector('.hero-processor').currentSrc.includes('hero-processor-light-'));
    await reduced.getByRole('button', { name: 'Switch to dark theme' }).click();
    await reduced.waitForFunction(src => document.querySelector('.hero-processor').currentSrc === src, originalProcessor);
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
    const skillsDrawer = stack.locator('.v5-stack-more');
    assert.equal(await sweep.evaluate(() => performance.getEntriesByType('resource').some(entry => entry.name.endsWith('/js/skills.js'))), false);
    await skillsDrawer.locator('summary').click();
    await skillsDrawer.locator('.skills-enhanced').waitFor();
    const skill = skillsDrawer.locator('.skill-toggle').first();
    await skill.press('Enter');
    assert.equal(await skill.getAttribute('aria-expanded'), 'true');
    await sweep.locator('#faq summary').first().click();
    assert(await sweep.locator('#faq details').first().evaluate(details => details.open));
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
    const staticNav = noScript.getByRole('navigation', { name: 'Primary navigation' });
    for (const name of ['Work', 'Services', 'About', 'Résumé', 'Contact']) {
      assert(await staticNav.getByRole('link', { name, exact: true }).isVisible());
    }
    assert.equal(await noScript.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.equal(await noScript.locator('[data-hero-word][data-state=current]').textContent(), 'websites.');
    assert.equal(await noScript.locator('.hero-processor').evaluate(async image => { await image.decode(); return image.naturalWidth > 0; }), true);
    await noScript.goto(origin + '/contact?service=business');
    assert.equal(await noScript.getByLabel('Project type').inputValue(), 'business');
    for (const label of ['Project requirements', 'Full name', 'Email address']) assert.equal(await noScript.getByLabel(label).isVisible(), true);
    await noScript.goto(origin + '/resume');
    assert.equal(await noScript.locator('.resume-document img').isVisible(), true);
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
      for (const route of ['/', '/projects', '/about', '/resume', '/contact?service=business', '/services/web-development']) {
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
    fs.writeFileSync(path.join(output, 'browser.json'), JSON.stringify({ matrix, metrics, accessibility, verified: ['autoplay', 'carousel arrows', 'keyboard', 'pause', 'resume', 'touch swipe', 'hero artwork', 'word transformation', 'hero background and motion preferences', 'service animation', 'Escape navigation', 'wizard validation and back', 'CSRF-protected inquiry', 'reduced motion', 'no JavaScript'] }, null, 2));
    console.log(`${matrix.length} route, theme and viewport checks plus interactive browser checks passed.`);
  } finally {
    await browser.close();
    transport?.stdin.end();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
