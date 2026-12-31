// Enhance the server-rendered index only as it approaches the viewport.
export function connect(stage) {
  const scene = stage.querySelector('.stack-space');
  const model = stage.querySelector('.stack-object');
  const plates = [...stage.querySelectorAll('.stack-slab')];
  const chapters = [...stage.querySelectorAll('[data-stack-category]')];
  const heading = stage.closest('#skills').querySelector('#skills-heading');
  const fine = matchMedia('(hover:hover) and (pointer:fine)');
  const desktop = matchMedia('(min-width:761px)');
  const clamp = value => Math.min(1, Math.max(0, value));
  const motion = () => document.documentElement.dataset.motionProfile === 'full' && !document.hidden;
  const effects = new Set();
  let visible = false, entered = false, frame;
  let all = stage.querySelector('[data-stack-filter=all]').getAttribute('aria-pressed') === 'true';

  function animate(element, frames, duration, delay = 0) {
    if (!element.animate) return;
    const effect = element.animate(frames, {duration, delay, fill:'backwards', easing:'cubic-bezier(.18,.78,.22,1)'});
    effects.add(effect);
    effect.onfinish = effect.oncancel = () => effects.delete(effect);
  }
  function reset() {
    effects.forEach(effect => effect.cancel());
    effects.clear();
  }
  function reveal(card) {
    animate(card.querySelector('h3'), [
      {clipPath:'inset(0 0 90% 0)', transform:'translateY(10px)'},
      {clipPath:'inset(-10%)', transform:'none'}
    ], 480);
    card.querySelectorAll('li').forEach((item, i) => {
      animate(item, [{opacity:0, transform:'translateY(9px)'}, {opacity:1, transform:'none'}], 360, 60 + Math.min(i, 10)*32);
    });
  }
  function changeLayer() {
    plates.forEach((plate, i) => {
      animate(plate, [{rotate:i === 1 ? '-24deg' : '18deg'}, {rotate:'0deg'}], 650, i*45);
    });
  }
  function update() {
    frame = 0;
    if (!visible || !motion()) return;
    const rect = scene.getBoundingClientRect();
    const fold = clamp((rect.top / innerHeight - .43) / .51);
    const scroll = clamp((innerHeight - rect.top) / (innerHeight + rect.height));
    // In the continuous view, the object follows the category currently being read.
    if (all) {
      const current = desktop.matches
        ? chapters.filter(card => card.getBoundingClientRect().top <= innerHeight * .5).pop()
        : null;
      const layer = current?.dataset.stackCategory || 'all';
      if (stage.dataset.layer !== layer) {
        stage.dataset.layer = layer;
        changeLayer();
      }
    }
    model.style.setProperty('--fold', fold.toFixed(3));
    model.style.setProperty('--turn', (fold * -30 + scroll * 10 - 4).toFixed(2) + 'deg');
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  function resetTilt() {
    model.style.removeProperty('--pitch');
    model.style.removeProperty('--yaw');
  }
  function sync() {
    const active = visible && motion();
    scene.classList.toggle('stack-live', active);
    if (!active) {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      resetTilt();
      if (!motion()) {
        reset();
        model.style.removeProperty('--fold');
        model.style.removeProperty('--turn');
        if (all) stage.dataset.layer = 'all';
      }
      return;
    }
    window.addEventListener('scroll', schedule, {passive:true});
    window.addEventListener('resize', schedule);
    if (!entered) {
      entered = true;
      animate(heading, [{transform:'translateY(16px)',opacity:.35}, {transform:'none',opacity:1}], 600);
    }
    schedule();
  }
  scene.addEventListener('pointermove', event => {
    if (!visible || !motion() || !fine.matches || event.pointerType !== 'mouse') return;
    const bounds = scene.getBoundingClientRect();
    model.style.setProperty('--yaw', ((event.clientX - bounds.left) / bounds.width - .5) * 38 + 'deg');
    model.style.setProperty('--pitch', ((event.clientY - bounds.top) / bounds.height - .5) * 22 + 'deg');
  }, {passive:true});
  scene.addEventListener('pointerleave', resetTilt);
  scene.addEventListener('pointercancel', resetTilt);
  stage.addEventListener('stack:change', event => {
    all = event.detail === 'all';
    reset();
    if (!motion()) return;
    if (visible) changeLayer();
    schedule();
  });
  // On phones the chapters enter later than the artwork, especially in All tools.
  const readers = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting && !entry.target.hidden && motion()) reveal(entry.target);
    }
  }, {rootMargin:'0px 0px -6% 0px'});
  chapters.forEach(card => readers.observe(card));
  document.addEventListener('portfolio:motion', sync);
  new IntersectionObserver(entries => {
    visible = entries[entries.length - 1].isIntersecting;
    sync();
  }).observe(scene);
}
