(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  let paused = false;
  try { paused = localStorage.getItem('portfolio-motion') === 'paused'; } catch {}
  const canAnimate = () => !paused && !reduced.matches && !document.hidden;
  const motionControls = [...document.querySelectorAll('[data-motion-toggle]')];
  function syncMotion() {
    root.dataset.motion = paused || reduced.matches ? 'paused' : 'running';
    root.classList.toggle('v5-hidden', document.hidden);
    motionControls.forEach(button => {
      button.hidden = false;
      button.disabled = reduced.matches;
      button.setAttribute('aria-pressed', String(root.dataset.motion === 'running'));
      button.title = reduced.matches ? 'Motion disabled by your system preference' : '';
      button.querySelector('[data-motion-icon]').textContent = root.dataset.motion === 'paused' ? 'Off' : 'On';
    });
    document.dispatchEvent(new Event('portfolio:motion'));
  }
  motionControls.forEach(button => button.addEventListener('click', () => {
    paused = !paused;
    try { localStorage.setItem('portfolio-motion', paused ? 'paused' : 'running'); } catch {}
    syncMotion();
  }));
  reduced.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  syncMotion();

  if ('IntersectionObserver' in window) {
    root.classList.add('v5-enhanced');
    const ambientObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      entry.target.classList.toggle('v5-in-view', entry.isIntersecting);
    }));
    document.querySelectorAll('[data-ambient]').forEach(item => ambientObserver.observe(item));
    const revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      if (canAnimate()) entry.target.classList.add('v5-revealed');
      revealObserver.unobserve(entry.target);
    }), { threshold: .1 });
    document.querySelectorAll('[data-v5-reveal]').forEach(item => revealObserver.observe(item));
  }

  const carousel = document.querySelector('[data-v5-carousel]');
  if (carousel) {
    const slides = [...carousel.querySelectorAll('[data-v5-slide]')];
    const dots = [...carousel.querySelectorAll('[data-v5-dot]')];
    const controls = carousel.querySelector('.v5-carousel-controls');
    const rotate = carousel.querySelector('[data-v5-rotation]');
    const announcement = carousel.querySelector('[data-v5-announcement]');
    let active = 0, timer, exitTimer, requestedPause = false, hovered = false, visible = true, start = null;
    let blockClickUntil = 0;
    const wrap = index => (index + slides.length) % slides.length;
    carousel.classList.toggle('v5-two-slides', slides.length === 2);
    if (controls) controls.hidden = false;
    function draw(outgoing = -1, direction = 1) {
      slides.forEach((slide, index) => {
        slide.dataset.state = index === active ? 'active'
          : index === outgoing ? (direction > 0 ? 'exit' : 'exit-right')
          : index === wrap(active + 1) ? 'near'
          : index === wrap(active + 2) ? 'far' : 'hidden';
        slide.inert = index !== active;
      });
      dots.forEach((dot, index) => dot.setAttribute('aria-pressed', String(active === index)));
    }
    function schedule() {
      clearTimeout(timer);
      if (slides.length > 1 && canAnimate() && !requestedPause && !hovered && visible && !start && !carousel.matches(':focus-within')) {
        timer = setTimeout(() => move(active + 1, 1), 5000);
      }
    }
    function move(index, direction, manual = false) {
      const previous = active;
      active = wrap(index);
      if (previous !== active) {
        // Keep focus in the carousel when a keyboard shortcut moves its focused card away.
        if (slides[previous].contains(document.activeElement)) dots[active]?.focus();
        clearTimeout(exitTimer);
        draw(previous, direction);
        exitTimer = setTimeout(draw, 620);
        if (manual) announcement.textContent = `${slides[active].querySelector('h2').textContent}, ${active + 1} of ${slides.length}`;
      }
      schedule();
    }
    carousel.querySelector('[data-v5-prev]')?.addEventListener('click', () => move(active - 1, -1, true));
    carousel.querySelector('[data-v5-next]')?.addEventListener('click', () => move(active + 1, 1, true));
    dots.forEach((dot, index) => dot.addEventListener('click', () => move(index, index < active ? -1 : 1, true)));
    function syncRotation() {
      if (rotate) {
        rotate.disabled = paused || reduced.matches;
        rotate.textContent = requestedPause || rotate.disabled ? '▶' : 'Ⅱ';
        rotate.setAttribute('aria-label', requestedPause || rotate.disabled ? 'Resume slideshow' : 'Pause slideshow');
        rotate.setAttribute('aria-pressed', String(requestedPause || rotate.disabled));
      }
      schedule();
    }
    rotate?.addEventListener('click', () => {
      requestedPause = !requestedPause;
      syncRotation();
    });
    carousel.addEventListener('mouseenter', () => { hovered = fine.matches; schedule(); });
    carousel.addEventListener('mouseleave', () => { hovered = false; schedule(); });
    carousel.addEventListener('focusin', schedule);
    carousel.addEventListener('focusout', () => setTimeout(schedule, 0));
    carousel.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      const direction = event.key === 'ArrowRight' ? 1 : -1;
      move(active + direction, direction, true);
    });
    const deck = carousel.querySelector('.v5-deck');
    deck.addEventListener('pointerdown', event => {
      if (slides.length < 2 || event.pointerType === 'mouse' || !event.isPrimary) return;
      start = { x: event.clientX, y: event.clientY, id: event.pointerId };
      schedule();
    });
    window.addEventListener('pointerup', event => {
      if (!start || event.pointerId !== start.id) return;
      const dx = event.clientX - start.x, dy = event.clientY - start.y;
      start = null;
      if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        const direction = dx < 0 ? 1 : -1;
        blockClickUntil = performance.now() + 400;
        move(active + direction, direction, true);
      } else schedule();
    });
    window.addEventListener('pointercancel', () => { start = null; schedule(); });
    deck.addEventListener('click', event => {
      if (performance.now() < blockClickUntil) event.preventDefault();
    }, true);
    if ('IntersectionObserver' in window) {
      visible = false;
      new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; schedule(); }, { threshold: .15 }).observe(carousel);
    }
    document.addEventListener('portfolio:motion', syncRotation);
    draw();
    syncRotation();
  }

  const hero = document.querySelector('.v5-hero');
  const joke = document.querySelector('[data-v5-joke]');
  if (hero && joke) {
    const jokes = ['Bugs fear me. Mostly.', 'Works on my machine. And yours.', 'Coffee in. Code out.', 'Less meetings. More commits.', 'My keyboard has seen things.'];
    const circuit = hero.querySelector('.v5-circuit');
    let frame = 0, offsetX = 0, offsetY = 0, jokeIndex = 0, jokeTimer, heroVisible = true;
    const queueParallax = (x, y) => {
      offsetX = x;
      offsetY = y;
      if (!frame) frame = requestAnimationFrame(() => {
        circuit.style.setProperty('--circuit-x', offsetX + 'px');
        circuit.style.setProperty('--circuit-y', offsetY + 'px');
        frame = 0;
      });
    };
    hero.addEventListener('pointermove', event => {
      if (!fine.matches || !canAnimate()) return;
      const bounds = hero.getBoundingClientRect();
      queueParallax((event.clientX - bounds.left - bounds.width / 2) / bounds.width * 16,
                    (event.clientY - bounds.top - bounds.height / 2) / bounds.height * 12);
    }, { passive: true });
    hero.addEventListener('pointerleave', () => queueParallax(0, 0));
    function scheduleJokes() {
      clearInterval(jokeTimer);
      if (heroVisible && canAnimate()) jokeTimer = setInterval(() => {
        jokeIndex = (jokeIndex + 1) % jokes.length;
        joke.textContent = jokes[jokeIndex];
      }, 6000);
      else queueParallax(0, 0);
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; scheduleJokes(); }).observe(hero);
    }
    document.addEventListener('portfolio:motion', scheduleJokes);
    scheduleJokes();
  }

  document.querySelectorAll('[data-magnetic]').forEach(button => {
    const section = button.closest('section');
    button.addEventListener('pointermove', event => {
      if (!canAnimate() || !fine.matches) return;
      const box = button.getBoundingClientRect();
      button.style.translate = `${(event.clientX - box.left - box.width / 2) * .045}px ${(event.clientY - box.top - box.height / 2) * .12}px`;
    }, { passive: true });
    const reset = () => { button.style.translate = ''; };
    button.addEventListener('pointerleave', reset);
    document.addEventListener('portfolio:motion', reset);
    const signal = () => {
      if (!canAnimate()) return;
      section?.classList.add('v5-signal-response');
    };
    button.addEventListener('pointerenter', signal);
    button.addEventListener('focus', signal);
    button.addEventListener('pointerleave', () => section?.classList.remove('v5-signal-response'));
    button.addEventListener('blur', () => section?.classList.remove('v5-signal-response'));
  });

  const filters = document.querySelector('.v5-filters');
  if (filters) {
    filters.hidden = false;
    const buttons = [...filters.querySelectorAll('button')];
    const projects = [...document.querySelectorAll('[data-v5-category]')];
    buttons.forEach(button => button.addEventListener('click', () => {
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      projects.forEach(project => {
        project.hidden = Boolean(button.dataset.v5Filter && project.dataset.v5Category !== button.dataset.v5Filter);
        if (!project.hidden && canAnimate()) {
          project.animate([{ opacity: .35, translate: '0 6px' }, { opacity: 1, translate: 'none' }], 260);
        }
      });
    }));
  }

  const stackFilters = document.querySelector('.v5-stack-filters');
  if (stackFilters) {
    const buttons = [...stackFilters.querySelectorAll('[data-stack-filter]')];
    const cards = [...document.querySelectorAll('[data-stack-category]')];
    const status = document.querySelector('[data-stack-results]');
    stackFilters.hidden = false;
    stackFilters.addEventListener('click', event => {
      const button = event.target.closest('[data-stack-filter]');
      if (!button || button.getAttribute('aria-pressed') === 'true') return;
      const category = button.dataset.stackFilter;
      let shown = 0;
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      cards.forEach(card => {
        card.hidden = category !== 'all' && card.dataset.stackCategory !== category;
        if (card.hidden) return;
        shown += 1;
        if (canAnimate()) card.animate([{ opacity: .45 }, { opacity: 1 }], 230);
      });
      status.textContent = category === 'all'
        ? `Showing all ${shown} stack categories.`
        : `Showing ${button.textContent.trim()}.`;
    });
  }

  const form = document.querySelector('[data-v5-wizard]');
  if (form) {
    const steps = [...form.querySelectorAll('[data-v5-step]')];
    const actions = form.querySelector('.v5-wizard-controls');
    const progress = form.querySelector('.v5-wizard-progress');
    const submit = form.querySelector('[type=submit]');
    const back = actions.querySelector('[data-v5-back]');
    const next = actions.querySelector('[data-v5-continue]');
    let current = 0;
    function show(index, focus = false) {
      current = index;
      steps.forEach((step, position) => { step.hidden = position !== index; });
      progress.textContent = `Step ${index + 1} of ${steps.length}`;
      back.hidden = index === 0;
      next.hidden = index === steps.length - 1;
      submit.hidden = !next.hidden;
      if (focus) steps[index].querySelector('legend').focus();
    }
    function validate(step) {
      return [...step.querySelectorAll('input,select,textarea')].every(field => field.reportValidity());
    }
    actions.hidden = false;
    progress.hidden = false;
    const invalidStep = steps.findIndex(step => step.querySelector('[aria-invalid=true]'));
    show(Math.max(0, invalidStep));
    back.addEventListener('click', () => show(current - 1, true));
    next.addEventListener('click', () => { if (validate(steps[current])) show(current + 1, true); });
    form.querySelectorAll('.form-errors a').forEach(link => link.addEventListener('click', event => {
      const target = document.getElementById(link.hash.slice(1));
      const index = steps.indexOf(target?.closest('[data-v5-step]'));
      if (index < 0) return;
      event.preventDefault();
      show(index);
      target.focus();
    }));
    form.addEventListener('submit', event => {
      if (current < steps.length - 1) {
        event.preventDefault();
        next.click();
        return;
      }
      const invalid = steps.findIndex(step => [...step.querySelectorAll('input,select,textarea')].some(field => !field.validity.valid));
      if (invalid >= 0) {
        event.preventDefault();
        show(invalid);
        validate(steps[invalid]);
      }
    });
  }
})();
