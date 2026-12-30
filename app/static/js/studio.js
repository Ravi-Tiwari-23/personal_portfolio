(() => {
  const root = document.documentElement;
  const hero = document.querySelector('.v5-hero');
  const desktop = matchMedia('(min-width: 901px) and (hover: hover) and (pointer: fine)');
  const economy = navigator.connection?.saveData || navigator.deviceMemory < 4 || navigator.hardwareConcurrency < 4;
  const enabled = () => !economy && desktop.matches && root.dataset.motionProfile === 'full';
  const active = () => enabled() && !document.hidden;
  let libraries, context, smooth, resize;
  const base = new URL('.', document.currentScript.src);

  function script(name) {
    return new Promise((resolve, reject) => {
      const element = document.createElement('script');
      element.src = new URL('vendor/' + name + '.min.js', base);
      element.onload = resolve;
      element.onerror = reject;
      document.head.append(element);
    });
  }
  async function storytelling() {
    if (!enabled()) {
      context?.revert();
      smooth?.destroy();
      resize?.disconnect();
      context = smooth = resize = null;
      return;
    }
    if (context || document.hidden) return;
    libraries ??= Promise.all([script('gsap').then(() => script('ScrollTrigger')), script('lenis')]);
    try { await libraries; } catch { return; }
    if (context || !active()) return;
    const { gsap, ScrollTrigger, Lenis } = window;
    gsap.registerPlugin(ScrollTrigger);
    // Keep keyboard, touch and nested menu scrolling native.
    smooth = new Lenis({
      autoRaf:true, lerp:.135,
      prevent:node => document.body.classList.contains('menu-open') || node.matches?.('textarea,select,iframe,[data-lenis-prevent]')
    });
    smooth.on('scroll', ScrollTrigger.update);
    context = gsap.context(() => {
      if (hero) {
        const timeline = gsap.timeline({
          scrollTrigger:{ trigger:hero, start:'top 72px', end:'bottom 72px', scrub:true },
          defaults:{ ease:'none' }
        });
        timeline.fromTo('.home-scene', { '--rise':'0%', '--zoom':1 }, { '--rise':'10%', '--zoom':1.2 }, 0)
          .to('.home-hero-content', { yPercent:-32, scale:1.15 }, 0);
        const process = document.querySelector('#process');
        gsap.fromTo('.profile-frame img', { scale:1.16, yPercent:-5 }, {
          scale:1.04, yPercent:1, ease:'none',
          scrollTrigger:{ trigger:'.profile-frame', start:'top bottom', end:'bottom top', scrub:true }
        });
        gsap.to('.process-orbit', {
          rotation:190, ease:'none',
          scrollTrigger:{ trigger:process, start:'top 70%', end:'bottom 25%', scrub:.45 }
        });
        process.querySelectorAll('li').forEach(step => {
          gsap.from(step, {
            x:25, opacity:.64, ease:'none',
            scrollTrigger:{ trigger:step, start:'top 87%', end:'top 54%', scrub:true }
          });
        });
      }
      // Animate masks only on entry. Never hide content pending a script or scroll event.
      document.querySelectorAll('.home-section h2,.v5-stack-heading h2,.case-section h2,.statement,.website-delivery h2').forEach(title => {
        ScrollTrigger.create({
          trigger:title, start:'top 96%', once:true,
          onEnter:() => gsap.fromTo(title, { clipPath:'inset(0 -8% 95% -8%)', y:22 },
            { clipPath:'inset(-20% -8%)', y:0, duration:.74, ease:'power3.out', clearProps:'clipPath,transform' })
        });
      });
    });
    // Changing views, unfolding notes or filtering tools changes later trigger positions.
    let height = 0;
    resize = new ResizeObserver(([entry]) => {
      if (height !== entry.contentRect.height) {
        height = entry.contentRect.height;
        ScrollTrigger.refresh();
      }
    });
    resize.observe(document.querySelector('main'));
  }

  const cursor = document.createElement('div');
  cursor.className = 'preview-cursor';
  cursor.hidden = true;
  cursor.setAttribute('aria-hidden', 'true');
  cursor.textContent = 'Open ↗';
  document.body.append(cursor);
  let frame = 0, event, lastCard;
  function resetCard() {
    for (const prop of ['--pitch','--yaw','--pointer-x','--pointer-y']) lastCard?.style.removeProperty(prop);
    lastCard = null;
    cursor.hidden = true;
  }
  function resetHero() {
    for (const prop of ['--dx','--dy']) hero?.style.removeProperty(prop);
  }
  function follow() {
    frame = 0;
    if (!active()) return;
    const { clientX:x, clientY:y } = event;
    const target = document.elementFromPoint(x, y);
    if (!target) return resetCard();
    const card = target.closest('.project-row,[data-layout=grid] .v5-slide');
    if (lastCard !== card) resetCard();
    if (card) {
      lastCard = card;
      const bounds = card.getBoundingClientRect();
      const u = (x - bounds.left)/bounds.width, v = (y - bounds.top)/bounds.height;
      card.style.setProperty('--pitch', (0.5-v)*6 + 'deg');
      card.style.setProperty('--yaw', (u-0.5)*8 + 'deg');
      card.style.setProperty('--pointer-x', u*100 + '%');
      card.style.setProperty('--pointer-y', Math.min(100,v*185) + '%');
      cursor.hidden = !target.closest('.project-visual-link');
      if (!cursor.hidden) cursor.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    }
    if (!hero?.contains(target)) return;
    const bounds = hero.getBoundingClientRect();
    hero.style.setProperty('--dx', (x/bounds.width-.5)*26 + 'px');
    hero.style.setProperty('--dy', ((y-bounds.top)/bounds.height-.5)*14 + 'px');
  }
  document.addEventListener('pointermove', e => {
    if (!active() || e.pointerType !== 'mouse') return;
    event = e;
    if (!frame) frame = requestAnimationFrame(follow);
  }, {passive:true});
  document.addEventListener('pointerleave', resetCard);
  window.addEventListener('scroll', () => {
    if (lastCard && !frame) frame = requestAnimationFrame(follow);
  }, {passive:true});
  hero?.addEventListener('pointerleave', resetHero);
  function sync() {
    if (!active()) { resetCard(); resetHero(); }
    storytelling();
  }
  desktop.addEventListener('change', sync);
  // Enhance in-page navigation only after the scroll engine is ready.
  document.addEventListener('click', e => {
    const link = e.target.closest('a[href*="#"]');
    if (!smooth || !active() || !link?.hash || link.origin !== location.origin ||
        link.pathname !== location.pathname || link.search !== location.search ||
        e.defaultPrevented || e.button || e.metaKey || e.altKey || e.ctrlKey || e.shiftKey) return;
    const section = document.getElementById(link.hash.slice(1));
    if (!section || link.classList.contains('skip-link')) return;
    e.preventDefault();
    // Measure in document coordinates before focus and hash changes. A wheel
    // animation can still have a different internal offset from the browser.
    const top = section.getBoundingClientRect().top + window.scrollY;
    const inset = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    section.setAttribute('tabindex','-1');
    section.focus({preventScroll:true});
    smooth.scrollTo(top - inset);
  });
  document.addEventListener('portfolio:motion', sync);
  if ('requestIdleCallback' in window) requestIdleCallback(sync, { timeout:1200 });
  else window.addEventListener('load', sync, {once:true});
})();
