(() => {
  if (window.location.pathname.startsWith('/admin')) return;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const setTheme = (theme, persist = true) => {
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f6f2ed' : '#0b0c10');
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
  const reveals = document.querySelectorAll('.about-content, .section-number, .skills-intro, .exposure-item, .project-intro, .certificate-intro');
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
    menuButton?.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (menuButton) menuButton.querySelector('span').textContent = open ? 'Close' : 'Menu';
    menu?.setAttribute('aria-hidden', String(!open));
    if (menu) menu.inert = !open;
    menu?.classList.toggle('open', open);
    document.body.classList.toggle('menu-open', open);
    if (open) menu?.querySelector('a')?.focus();
  };
  menuButton?.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
  menu?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    setMenu(false);
    if (link.pathname !== location.pathname || !link.hash) return;
    const destination = document.getElementById(link.hash.slice(1));
    destination?.setAttribute('tabindex', '-1');
    destination?.focus({ preventScroll: true });
  }));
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
  matchMedia('(min-width: 1101px)').addEventListener('change', event => { if (event.matches) setMenu(false); });

  document.querySelector('.back-to-top')?.addEventListener('click', event => {
    event.preventDefault();
    header?.querySelector('.brand')?.focus({preventScroll:true});
    window.scrollTo({ top: 0, behavior: motion.matches || root.dataset.motion === 'paused' ? 'instant' : 'smooth' });
  });
  document.querySelectorAll('.flash button').forEach(button => button.addEventListener('click', () => button.parentElement.remove()));
  document.querySelectorAll('[data-image-fallback]').forEach(image => {
    const fallback = () => image.closest('.image-frame, .project-visual, .case-visual')?.classList.add('image-load-failed');
    image.addEventListener('error', fallback);
    if (image.complete && !image.naturalWidth) fallback();
  });
  const inquiryTypes = document.querySelectorAll('[data-inquiry-subject]');
  const subject = document.querySelector('#subject');
  const syncInquiryTypes = () => inquiryTypes.forEach(button => button.setAttribute('aria-pressed', String(subject?.value === button.dataset.inquirySubject)));
  inquiryTypes.forEach(button => button.addEventListener('click', () => {
    if (!subject) return;
    subject.value = button.dataset.inquirySubject;
    syncInquiryTypes();
  }));
  subject?.addEventListener('input', syncInquiryTypes);
  const time = document.querySelector('#local-time');
  const updateTime = () => { if (time) time.textContent = `IST — ${new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date())}`; };
  updateTime();
  if (time) setInterval(updateTime, 30000);
  const progress = document.querySelector('.reading-progress');
  const onHomepage = document.body.classList.contains('home-page');
  const sectionLinks = onHomepage ? [...document.querySelectorAll('[data-home-section]')] : [];
  const sections = onHomepage ? document.querySelectorAll('main section[id]') : [];
  let scrollFrame = 0;
  let currentSection;
  const updateScroll = () => {
    scrollFrame = 0;
    const position = scrollY;
    const distance = position > 0 ? root.scrollHeight - innerHeight : 0;
    let current;
    if (sections.length && position > 0) {
      const offset = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
      const headerEdge = Math.max(header?.getBoundingClientRect().bottom ?? 0, offset) + 8;
      for (const section of sections) {
        if (section.getBoundingClientRect().top > headerEdge) break;
        current = section.id;
      }
    }
    if (progress) progress.style.transform = `scaleX(${distance > 0 ? position / distance : 0})`;
    header?.classList.toggle('is-scrolled', position > 24);
    if (current !== currentSection) {
      currentSection = current;
      sectionLinks.forEach(link => {
        if (link.dataset.homeSection === current) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    }
  };
  const scheduleScroll = () => {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateScroll);
  };
  window.addEventListener('scroll', scheduleScroll, { passive: true });
  window.addEventListener('hashchange', scheduleScroll);
  window.addEventListener('pageshow', scheduleScroll);

  const contact = document.querySelector('.contact-form');
  if (contact) {
    const submitButton = contact.querySelector('button[type=submit]');
    const status = contact.querySelector('[data-submit-status]');
    let submitting = false;
    const resetSubmission = () => {
      submitting = false;
      submitButton.removeAttribute('aria-disabled');
      status.textContent = '';
    };
    window.addEventListener('submit', event => {
      if (event.target !== contact || event.defaultPrevented) return;
      if (submitting) { event.preventDefault(); return; }
      // The wizard handles validation on the form before the event reaches window.
      submitting = true;
      submitButton.setAttribute('aria-disabled', 'true');
      status.textContent = 'Sending your inquiry…';
    });
    window.addEventListener('pageshow', resetSubmission);
    contact.querySelector('.form-errors')?.focus();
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
