// Native scrolling keeps hash links, history, keyboard and touch gestures in sync.
(() => {
  const copyEmail = document.querySelector('[data-copy-email]');
  if (copyEmail && navigator.clipboard?.writeText) {
    const address = copyEmail.previousElementSibling;
    const status = copyEmail.nextElementSibling;
    let clearStatus;
    copyEmail.hidden = false;
    copyEmail.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(address.textContent);
        status.textContent = 'Email copied';
      } catch {
        window.getSelection()?.selectAllChildren(address);
        status.textContent = 'Select and copy the address';
      }
      clearTimeout(clearStatus);
      clearStatus = setTimeout(() => { status.textContent = ''; }, 2600);
    });
  }

  // Change the shared button palette between long holds, without a per-frame loop.
  const palettes = ['coral', 'iris', 'jade'];
  let paletteIndex = 0, paletteTimer;
  function syncPalette() {
    clearInterval(paletteTimer);
    if (document.documentElement.dataset.motionProfile !== 'full') {
      paletteIndex = 0;
      delete document.body.dataset.palette;
      return;
    }
    if (document.hidden) return;
    paletteTimer = setInterval(() => {
      paletteIndex = (paletteIndex + 1) % palettes.length;
      document.body.dataset.palette = palettes[paletteIndex];
    }, 6000);
  }
  // portfolio:motion also fires on visibility changes.
  document.addEventListener('portfolio:motion', syncPalette);
  window.addEventListener('pagehide', () => clearInterval(paletteTimer));
  window.addEventListener('pageshow', syncPalette);
  syncPalette();

  const hero = document.querySelector('.v5-hero');
  const desktop = matchMedia('(min-width: 901px) and (hover:hover) and (pointer:fine)');
  const economy = navigator.connection?.saveData || navigator.deviceMemory < 4 || navigator.hardwareConcurrency < 4;
  const enabled = () => !economy && desktop.matches && document.documentElement.dataset.motionProfile === 'full' && !document.hidden;
  let target, frame, observer;
  const reveals = new Set();

  function clear() {
    cancelAnimationFrame(frame);
    for (const key of ['--dx','--dy','--pitch','--yaw','--pointer-x','--pointer-y']) target?.style.removeProperty(key);
    target = null;
  }
  function move(e) {
    if (!enabled() || e.pointerType !== 'mouse' || e.buttons) return;
    const next = e.target.closest('.project-row,[data-layout=grid] .v5-slide,.v5-hero.hero-in-view');
    if (next !== target) clear();
    if (!next) return;
    target = next;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const bounds = next.getBoundingClientRect();
      const u = Math.min(1, Math.max(0, (e.clientX-bounds.left)/bounds.width));
      const v = Math.min(1, Math.max(0, (e.clientY-bounds.top)/bounds.height));
      if (next === hero) {
        next.style.setProperty('--dx', (u-.5)*30 + 'px');
        next.style.setProperty('--dy', (v-.5)*23 + 'px');
      } else {
        next.style.setProperty('--pitch', (.5-v)*6 + 'deg');
        next.style.setProperty('--yaw', (u-.5)*8 + 'deg');
        next.style.setProperty('--pointer-x', u*100 + '%');
        next.style.setProperty('--pointer-y', Math.min(100,v*185) + '%');
      }
    });
  }

  function reset() {
    clear();
    observer?.disconnect();
    for (const animation of reveals) animation.cancel();
    reveals.clear();
  }
  function sync() {
    reset();
    if (!enabled() || !('IntersectionObserver' in window) || !Element.prototype.animate) return;
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (entry.target.dataset.entered) continue;
        entry.target.dataset.entered = 'true';
        const animation = entry.target.animate([
          {clipPath:'inset(0 -6% 65%)', transform:'translateY(12px)'},
          {clipPath:'inset(-15%)', transform:'none'}
        ], {duration:460, easing:'cubic-bezier(.2,.76,.2,1)'});
        reveals.add(animation);
        animation.onfinish = () => reveals.delete(animation);
      }
    });
    document.querySelectorAll('.home-section h2,.case-section h2,.statement,.website-delivery h2').forEach(title => observer.observe(title));
  }

  document.addEventListener('pointermove', move, {passive:true});
  document.addEventListener('pointerdown', () => cancelAnimationFrame(frame), {passive:true});
  document.addEventListener('pointerleave', clear);
  document.addEventListener('pointercancel', clear);
  window.addEventListener('scroll', () => { if (target) clear(); }, {passive:true});
  window.addEventListener('pagehide', reset);
  window.addEventListener('pageshow', sync);
  document.addEventListener('portfolio:motion', sync);
  desktop.addEventListener('change', sync);
  sync();
})();
