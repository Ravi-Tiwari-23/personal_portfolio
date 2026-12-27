(() => {
  if (window.location.pathname.startsWith('/admin')) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const setTheme = (theme, persist = true) => {
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f7f3ed' : '#101019');
    document.dispatchEvent(new Event('portfolio:theme'));
    document.querySelectorAll('[data-theme-toggle]').forEach(button => {
      const light = theme === 'light';
      button.setAttribute('aria-label', `Switch to ${light ? 'dark' : 'light'} theme`);
      button.setAttribute('aria-pressed', String(light));
      button.querySelector('[data-theme-label]').textContent = `${light ? 'Light' : 'Dark'} mode active`;
    });
    if (persist) { try { localStorage.setItem('portfolio-theme', theme); } catch { /* Optional preference storage. */ } }
  };
  setTheme(root.dataset.theme, false);
  document.querySelectorAll('[data-theme-toggle]').forEach(button => button.addEventListener('click', () => setTheme(root.dataset.theme === 'light' ? 'dark' : 'light')));

  // The page is readable before JS, and animation is an optional enhancement.
  const reveals = document.querySelectorAll('[data-reveal], .about-content, .section-number, .skills-intro, .skill-row-v2, .exposure-item, .project-panel, .project-intro, .certificate-intro');
  let revealObserver;
  if (!motion.matches && 'IntersectionObserver' in window) {
    revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('revealed'); revealObserver.unobserve(entry.target); }
    }), { threshold: 0.06 });
    reveals.forEach(item => { item.classList.add('notebook-reveal'); revealObserver.observe(item); });
  }
  motion.addEventListener('change', () => {
    if (motion.matches) { revealObserver?.disconnect(); reveals.forEach(item => item.classList.add('revealed')); }
  });

  const menuButton = document.querySelector('.menu-toggle');
  const menu = document.querySelector('.mobile-menu');
  const header = document.querySelector('.site-header');
  const setMenu = open => {
    menuButton?.setAttribute('aria-expanded', String(open));
    menuButton?.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    if (menuButton) menuButton.querySelector('span').textContent = open ? 'Close' : 'Menu';
    menu?.setAttribute('aria-hidden', String(!open));
    if (menu) menu.inert = !open;
    menu?.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
    if (open) menu?.querySelector('a')?.focus();
  };
  menuButton?.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  menu?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', event => {
    if (menuButton?.getAttribute('aria-expanded') !== 'true') return;
    if (event.key === 'Escape') { setMenu(false); menuButton.focus(); }
    if (event.key === 'Tab') {
      const focusable = [...header.querySelectorAll('a,button'), ...menu.querySelectorAll('a')].filter(el => el.getClientRects().length);
      const first = focusable[0], last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });
  matchMedia('(min-width: 1151px)').addEventListener('change', event => { if (event.matches) setMenu(false); });

  document.querySelector('.back-to-top')?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: motion.matches || root.dataset.motion === 'paused' ? 'instant' : 'smooth' }));
  document.querySelectorAll('.flash button').forEach(button => button.addEventListener('click', () => button.parentElement.remove()));
  document.querySelectorAll('[data-image-fallback]').forEach(image => {
    const fallback = () => image.closest('.image-frame, .project-visual, .case-visual')?.classList.add('image-load-failed');
    image.addEventListener('error', fallback);
    if (image.complete && !image.naturalWidth) fallback();
  });
  const filters = document.querySelectorAll('[data-filter]');
  const inquiryTypes = document.querySelectorAll('[data-inquiry-subject]');
  const subject = document.querySelector('#subject');
  const syncInquiryTypes = () => inquiryTypes.forEach(button => button.setAttribute('aria-pressed', String(subject?.value === button.dataset.inquirySubject)));
  inquiryTypes.forEach(button => button.addEventListener('click', () => {
    if (!subject) return;
    subject.value = button.dataset.inquirySubject;
    syncInquiryTypes();
  }));
  subject?.addEventListener('input', syncInquiryTypes);
  filters.forEach(filter => filter.addEventListener('click', () => {
    filters.forEach(item => { item.classList.toggle('active', item === filter); item.setAttribute('aria-pressed', String(item === filter)); });
    document.querySelectorAll('.project-row[data-category]').forEach(project => project.classList.toggle('hidden', filter.dataset.filter !== 'all' && project.dataset.category !== filter.dataset.filter));
  }));
  const time = document.querySelector('#local-time');
  const updateTime = () => { if (time) time.textContent = `IST — ${new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date())}`; };
  updateTime();
  if (time) setInterval(updateTime, 30000);
  const progress = document.querySelector('.reading-progress');
  let pending = false;
  const updateScroll = () => {
    const max = root.scrollHeight - innerHeight;
    if (progress) progress.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    header?.classList.toggle('is-scrolled', scrollY > 24);
    pending = false;
  };
  window.addEventListener('scroll', () => { if (!pending) { pending = true; requestAnimationFrame(updateScroll); } }, { passive: true });
  updateScroll();
  const sectionLinks = [...document.querySelectorAll('.desktop-nav a[href*="#"]')];
  if (location.pathname === '/' && 'IntersectionObserver' in window) {
    const activeSections = new IntersectionObserver(entries => {
      entries.filter(entry => entry.isIntersecting).forEach(entry => {
        sectionLinks.forEach(link => {
          if (link.hash === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-12% 0px -65% 0px' });
    sectionLinks.forEach(link => { const section = document.querySelector(link.hash); if (section) activeSections.observe(section); });
  }

  const run = document.querySelector('[data-run-code]');
  const output = document.querySelector('[data-build-output]');
  if (output) output.setAttribute('aria-live', 'polite');
  run?.addEventListener('click', () => {
    run.disabled = true;
    output.textContent = 'Turning curiosity into code…';
    document.querySelector('[data-notebook]')?.classList.add('is-building');
    setTimeout(() => {
      output.textContent = '✓ Idea built. Next step: make it better.';
      run.disabled = false;
      document.querySelector('[data-notebook]')?.classList.remove('is-building');
    }, motion.matches ? 0 : 1100);
  });
})();
