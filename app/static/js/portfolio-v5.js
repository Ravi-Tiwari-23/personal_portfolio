(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const motionMode = document.querySelector('[data-motion-mode]');
  let preference = 'full';
  try {
    const saved = localStorage.getItem('portfolio-motion');
    if (['full', 'reduced', 'off'].includes(saved)) preference = saved;
    if (saved === 'paused') preference = 'off';
  } catch {}
  const mode = () => reduced.matches && preference === 'full' ? 'reduced' : preference;
  const canAnimate = () => mode() === 'full' && !document.hidden;
  function syncMotion() {
    root.dataset.motionProfile = mode();
    root.dataset.motion = mode() === 'full' ? 'running' : 'paused';
    root.classList.toggle('v5-hidden', document.hidden);
    if (motionMode) {
      motionMode.closest('[data-motion-toggle]').hidden = false;
      motionMode.value = mode();
      motionMode.querySelector('option[value=full]').disabled = reduced.matches;
    }
    document.dispatchEvent(new Event('portfolio:motion'));
  }
  motionMode?.addEventListener('change', () => {
    preference = motionMode.value;
    try { localStorage.setItem('portfolio-motion', preference); } catch {}
    syncMotion();
  });
  reduced.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  syncMotion();

  const desktopScene = matchMedia('(min-width: 901px) and (hover:hover) and (pointer:fine)');
  const sceneCanvas = document.querySelector('[data-cinema-scene]');
  let sceneLoaded = false;
  function loadDesktopScene() {
    if (sceneLoaded || !canAnimate() || !desktopScene.matches || !sceneCanvas?.dataset.renderer ||
        navigator.connection?.saveData || navigator.deviceMemory < 4 || navigator.hardwareConcurrency < 4) return;
    sceneLoaded = true;
    import(sceneCanvas.dataset.renderer).catch(() => { sceneLoaded = false; });
  }
  desktopScene.addEventListener('change', loadDesktopScene);
  document.addEventListener('portfolio:motion', loadDesktopScene);
  loadDesktopScene();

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
    let active = 0, timer, exitTimer, requestedPause = false, visible = true, start = null;
    let blockClickUntil = 0;
    const wrap = index => (index + slides.length) % slides.length;
    carousel.classList.toggle('v5-two-slides', slides.length === 2);
    const views = document.querySelector('[data-work-views]');
    const grid = () => carousel.dataset.layout === 'grid';
    const filters = document.querySelector('.v5-filters');
    const more = document.querySelector('[data-featured-more]');
    const status = document.querySelector('[data-featured-status]');
    let category = '', expanded = false;
    // Grid and slideshow reuse the same nodes. The deck always includes the full selection.
    function updateGrid(announce = false) {
      const inGrid = grid();
      if (filters) filters.hidden = !inGrid;
      if (more) {
        more.hidden = !inGrid || Boolean(category);
        more.textContent = expanded ? 'Show fewer featured projects' : 'Show more featured projects';
        more.setAttribute('aria-expanded', String(expanded));
      }
      let count = 0;
      slides.forEach((slide, index) => {
        slide.hidden = inGrid && (category ? slide.dataset.v5Category !== category : !expanded && index >= 4);
        if (!slide.hidden) count++;
      });
      if (status) status.textContent = announce && inGrid ? `${count} featured ${count === 1 ? 'project' : 'projects'} shown.` : '';
    }
    filters?.addEventListener('click', event => {
      const selected = event.target.closest('[data-v5-filter]');
      if (!selected) return;
      category = selected.dataset.v5Filter;
      filters.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
      updateGrid(true);
    });
    more?.addEventListener('click', () => { expanded = !expanded; updateGrid(true); });
    updateGrid();
    function draw(outgoing = -1, direction = 1) {
      slides.forEach((slide, index) => {
        slide.dataset.state = grid() || index === active ? 'active'
          : index === outgoing ? (direction > 0 ? 'exit' : 'exit-right')
          : index === wrap(active + 1) ? 'near'
          : index === wrap(active + 2) ? 'far' : 'hidden';
        slide.inert = !grid() && index !== active;
      });
      carousel.dataset.projectTone = slides[active].dataset.projectTone;
      dots.forEach((dot, index) => dot.setAttribute('aria-pressed', String(active === index)));
    }
    function rotating() {
      return !grid() && slides.length > 1 && canAnimate() && visible && !requestedPause &&
        !start && !slides[active].querySelector('details[open]');
    }
    function schedule() {
      clearTimeout(timer);
      if (!rotating()) return;
      timer = setTimeout(() => {
        if (!rotating()) return;
        // Switching layouts can move the deck out from under a stationary pointer.
        // Read the current state instead of depending on a matching leave event.
        if (carousel.matches(':focus-within') || (fine.matches && carousel.matches(':hover'))) {
          schedule();
          return;
        }
        move(active + 1, 1);
      }, 5000);
    }
    if (views) {
      views.hidden = false;
      views.querySelectorAll('button').forEach(button => button.addEventListener('click', () => {
        carousel.dataset.layout = button.dataset.view;
        updateGrid(true);
        views.querySelectorAll('button').forEach(option => option.setAttribute('aria-pressed', String(option === button)));
        controls.hidden = grid();
        if (grid()) carousel.removeAttribute('aria-roledescription');
        else carousel.setAttribute('aria-roledescription', 'carousel');
        clearTimeout(exitTimer);
        draw();
        schedule();
      }));
    }
    carousel.addEventListener('toggle', schedule, true);
    function move(index, direction, manual = false) {
      const previous = active;
      active = wrap(index);
      if (previous !== active) {
        // Keep focus in the carousel when a keyboard shortcut moves its focused card away.
        if (slides[previous].contains(document.activeElement)) dots[active]?.focus();
        clearTimeout(exitTimer);
        draw(previous, direction);
        exitTimer = setTimeout(draw, 620);
        if (manual && announcement) announcement.textContent = `${slides[active].querySelector('[data-slide-title]').textContent}, ${active + 1} of ${slides.length}`;
      }
      schedule();
    }
    carousel.querySelector('[data-v5-prev]')?.addEventListener('click', () => move(active - 1, -1, true));
    carousel.querySelector('[data-v5-next]')?.addEventListener('click', () => move(active + 1, 1, true));
    dots.forEach((dot, index) => dot.addEventListener('click', () => move(index, index < active ? -1 : 1, true)));
    function syncRotation() {
      if (rotate) {
        rotate.disabled = mode() !== 'full';
        rotate.textContent = requestedPause || rotate.disabled ? 'Resume' : 'Pause';
        rotate.setAttribute('aria-label', requestedPause || rotate.disabled ? 'Resume slideshow' : 'Pause slideshow');
        rotate.setAttribute('aria-pressed', String(requestedPause || rotate.disabled));
      }
      schedule();
    }
    rotate?.addEventListener('click', () => {
      requestedPause = !requestedPause;
      syncRotation();
    });
    carousel.addEventListener('mouseenter', schedule);
    carousel.addEventListener('mouseleave', schedule);
    carousel.addEventListener('focusin', schedule);
    carousel.addEventListener('focusout', schedule);
    carousel.addEventListener('keydown', event => {
      if (grid() || slides.length < 2 || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
      event.preventDefault();
      const direction = event.key === 'ArrowRight' ? 1 : -1;
      move(active + direction, direction, true);
    });
    const deck = carousel.querySelector('.v5-deck');
    const clearTilt = () => {
      deck.style.removeProperty('--card-tilt-x');
      deck.style.removeProperty('--card-tilt-y');
    };
    deck.addEventListener('pointermove', event => {
      if (event.buttons || grid() || !fine.matches || !canAnimate() || event.pointerType !== 'mouse') return;
      const bounds = deck.getBoundingClientRect();
      deck.style.setProperty('--card-tilt-x', `${(0.5 - (event.clientY - bounds.top) / bounds.height) * 8}deg`);
      deck.style.setProperty('--card-tilt-y', `${((event.clientX - bounds.left) / bounds.width - 0.5) * 10}deg`);
    }, { passive: true });
    deck.addEventListener('pointerleave', clearTilt);
    document.addEventListener('portfolio:motion', clearTilt);
    deck.addEventListener('pointerdown', event => {
      if (grid() || slides.length < 2 || event.pointerType === 'mouse' || !event.isPrimary) return;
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
    window.addEventListener('pagehide', () => {
      clearTimeout(timer);
      clearTimeout(exitTimer);
      start = null;
    });
    window.addEventListener('pageshow', () => {
      draw();
      schedule();
    });
    deck.addEventListener('click', event => {
      if (performance.now() < blockClickUntil) event.preventDefault();
    }, true);
    if ('IntersectionObserver' in window) {
      visible = false;
      // A grid resize can queue multiple crossings before the next paint.
      new IntersectionObserver(entries => {
        visible = entries[entries.length - 1].intersectionRatio >= .15;
        schedule();
      }, { threshold: .15 }).observe(carousel);
    }
    document.addEventListener('portfolio:motion', syncRotation);
    draw();
    syncRotation();
  }

  const hero = document.querySelector('.v5-hero');
  if (hero) {
    let visible = true;
    const syncHero = () => hero.classList.toggle('hero-in-view', visible && canAnimate());
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(entries => {
        visible = entries[entries.length - 1].intersectionRatio >= .15;
        syncHero();
      }, { threshold: .15 }).observe(hero);
    }
    document.addEventListener('portfolio:motion', syncHero);
    syncHero();
  }

  document.querySelectorAll('[data-magnetic]').forEach(button => {
    const section = button.closest('section');
    button.addEventListener('pointermove', event => {
      if (event.buttons || !canAnimate() || !fine.matches) return;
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

  document.querySelectorAll('.v5-service').forEach(card => {
    card.addEventListener('pointermove', event => {
      if (!canAnimate() || !fine.matches) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--service-spot-x', `${event.clientX - rect.left}px`);
      card.style.setProperty('--service-spot-y', `${event.clientY - rect.top}px`);
    }, { passive: true });
  });

  const stackFilters = document.querySelector('.v5-stack-filters');
  if (stackFilters) {
    const buttons = [...stackFilters.querySelectorAll('[data-stack-filter]')];
    const cards = [...document.querySelectorAll('[data-stack-category]')];
    const status = document.querySelector('[data-stack-results]');
    const stage = stackFilters.closest('.stack-console');
    const assembly = stage.querySelector('.stack-assembly');
    const model = stage.querySelector('.stack-stage');
    assembly.hidden = false;
    assembly.addEventListener('click', () => {
      const assembled = model.toggleAttribute('data-assembled');
      assembly.querySelector('span').textContent = assembled ? 'Separate layers' : 'Assemble layers';
    });
    function showStackCategory(button, notify = true) {
      const category = button.dataset.stackFilter;
      stage.dataset.layer = category;
      let shown = 0;
      buttons.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      cards.forEach(card => {
        card.hidden = category !== 'all' && card.dataset.stackCategory !== category;
        if (card.hidden) return;
        shown += 1;
      });
      if (!notify) return;
      const left = button.offsetLeft - (stackFilters.clientWidth - button.offsetWidth) / 2;
      stackFilters.scrollTo({left, behavior:canAnimate() ? 'smooth' : 'instant'});
      stage.dispatchEvent(new CustomEvent('stack:change', {detail:category}));
      status.textContent = category === 'all'
        ? `Showing all ${shown} stack categories.`
        : `Showing ${button.querySelector('[data-stack-label]').textContent.trim()}.`;
    }
    showStackCategory(buttons[0], false);
    stackFilters.hidden = false;
    function updateEdges() {
      const {scrollLeft, scrollWidth, clientWidth} = stackFilters;
      stackFilters.classList.toggle('fade-start', scrollLeft > 1);
      stackFilters.classList.toggle('fade-end', scrollLeft + clientWidth < scrollWidth - 1);
    }
    stackFilters.addEventListener('scroll', updateEdges, {passive:true});
    if ('ResizeObserver' in window) new ResizeObserver(updateEdges).observe(stackFilters);
    const scene = model.querySelector('.stack-space');
    let swipe;
    scene.addEventListener('pointerdown', event => {
      swipe = event.isPrimary && event.pointerType === 'touch' ? event : null;
    });
    scene.addEventListener('pointercancel', () => { swipe = null; });
    scene.addEventListener('pointerup', event => {
      if (swipe?.pointerId !== event.pointerId) return;
      const dx = event.clientX - swipe.clientX, dy = event.clientY - swipe.clientY;
      swipe = null;
      if (Math.abs(dx) < Math.max(44, Math.abs(dy) * 1.5)) return;
      const current = buttons.findIndex(button => button.getAttribute('aria-pressed') === 'true');
      showStackCategory(buttons[(current + (dx < 0 ? 1 : -1) + buttons.length) % buttons.length]);
    });
    stackFilters.addEventListener('click', event => {
      const button = event.target.closest('[data-stack-filter]');
      if (!button || button.getAttribute('aria-pressed') === 'true') return;
      showStackCategory(button);
    });
    stackFilters.addEventListener('keydown', event => {
      const i = buttons.indexOf(event.target);
      const next = {ArrowLeft:i-1, ArrowRight:i+1, Home:0, End:buttons.length-1}[event.key];
      if (i < 0 || next === undefined) return;
      event.preventDefault();
      const button = buttons[(next + buttons.length) % buttons.length];
      button.focus({preventScroll:true});
      showStackCategory(button);
    });
    // Keep the controls and data independent from the optional motion module.
    if ('IntersectionObserver' in window) {
      const approach = new IntersectionObserver(entries => {
        if (!entries.some(entry => entry.isIntersecting)) return;
        approach.disconnect();
        import('./stack-motion.js').then(module => module.connect(stage)).catch(() => {});
      }, { rootMargin:'500px 0px' });
      approach.observe(stage);
    }
  }

  const skillsDrawer = document.querySelector('[data-skills-module]');
  if (skillsDrawer) {
    let enhancementRequested = false;
    const enhanceSkills = () => {
      if (!skillsDrawer.open || enhancementRequested) return;
      enhancementRequested = true;
      import(skillsDrawer.dataset.skillsModule).catch(() => { enhancementRequested = false; });
    };
    skillsDrawer.addEventListener('toggle', enhanceSkills);
    enhanceSkills();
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
