function loadArtwork(frame) {
  const template = frame.querySelector('[data-card-art]');
  if (template) template.replaceWith(template.content);
  const image = frame.querySelector('img');
  const finish = () => { frame.dataset.mediaState = image.naturalWidth ? 'ready' : 'failed'; };
  if (image.complete) {
    finish();
    return;
  }
  image.addEventListener('load', finish, { once: true });
  image.addEventListener('error', finish, { once: true });
}

// Native lazy loading can fetch a whole deck on a slow connection. Keep the
// first preview native and mount the remaining artwork just ahead of scrolling.
const nearCard = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    nearCard.unobserve(entry.target);
    loadArtwork(entry.target);
  }
}, { rootMargin: '320px 0px' });
document.querySelectorAll('[data-loading-media]').forEach(frame => {
  if (nearCard && frame.querySelector('[data-card-art]')) nearCard.observe(frame);
  else loadArtwork(frame);
});

// A projected wire surface. The processor and its orbit also work without canvas.
function signalField(hero, dialog) {
  const canvas = hero.querySelector('.signal-field');
  const capable = matchMedia('(min-width:901px) and (hover:hover) and (pointer:fine)');
  if (navigator.connection?.saveData || navigator.deviceMemory < 4 || navigator.hardwareConcurrency < 4) return;
  let ctx, frame, width, height, light, last = 0, time = 0;
  function resize() {
    if (!ctx) return;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio, 1.5, 1500 / width);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale,0,0,scale,0,0);
    light = ctx.createLinearGradient(0,0,width,0);
    const paper = document.documentElement.dataset.theme === 'light';
    light.addColorStop(0,'transparent');
    light.addColorStop(.18,paper ? '#af432277' : '#ff9467aa');
    light.addColorStop(.48,paper ? '#a8583e' : '#ffccaa');
    light.addColorStop(.8,paper ? '#5f4acbbb' : '#bfacff');
    light.addColorStop(1,'transparent');
  }
  function render(now) {
    frame = requestAnimationFrame(render);
    if (now-last < 32) return;
    time += Math.min(.06,(now-last)/1000);
    last = now;
    ctx.clearRect(0,0,width,height);
    ctx.strokeStyle = light;
    ctx.lineWidth = .8;
    for (let row = 0; row < 36; row++) {
      const z = row / 35;
      const phase = time * .82 + z * 3;
      const pulse = .5 + .5 * Math.cos(phase * 2.6);
      ctx.globalAlpha = (.19 + .56 * pulse ** 7) * Math.sin(z * Math.PI);
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const x = i / 100;
        const altitude = Math.sin(8*x - phase) * .091 + Math.cos(15*x + phase) * .042;
        const y = .69 - x * .36 + (z - .5) * .28 + altitude;
        ctx.lineTo(width*x, height*y);
      }
      ctx.stroke();
    }
  }
  function stop() {
    cancelAnimationFrame(frame);
    if (ctx) ctx.clearRect(0,0,width,height);
  }
  function sync() {
    stop();
    if (document.hidden || dialog.open || !capable.matches || !hero.classList.contains('hero-in-view')) return;
    ctx ||= canvas.getContext('2d');
    if (!ctx) return;
    resize();
    last = performance.now();
    frame = requestAnimationFrame(render);
  }
  const observer = new MutationObserver(sync);
  observer.observe(hero, {attributes:true, attributeFilter:['class']});
  observer.observe(dialog, {attributes:true, attributeFilter:['open']});
  capable.addEventListener('change', sync);
  document.addEventListener('portfolio:theme', resize);
  window.addEventListener('resize', resize, {passive:true});
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', sync);
  canvas.addEventListener('contextlost', stop);
  canvas.addEventListener('contextrestored', sync);
  sync();
}

function projectReel(dialog) {
  const trigger = document.querySelector('[data-reel-open]');
  // Read the original image and source label even before a grid card has mounted.
  const artwork = card => card.querySelector('[data-card-art]')?.content || card.querySelector('.v5-slide-image');
  const slides = [...document.querySelectorAll('[data-v5-slide]')].filter(card => artwork(card).querySelector('img'));
  const local = card => artwork(card).querySelector('.capture-label:not(.home-project-fallback *)');
  slides.sort((a, b) => Number(!!local(a)) - Number(!!local(b)));
  if (!slides.length || !dialog.showModal || !dialog.animate) return;
  const actions = document.querySelector('.home-actions');
  const display = trigger.parentElement;
  // In the stacked hero, the reel sits above the main links. Keep the native
  // tab order in sync when switching between stacked and side-by-side layouts.
  const stackedHero = matchMedia('(max-width:720px) and (orientation:portrait), (max-width:720px) and (height > 450px)');
  function syncTriggerOrder() {
    const stacked = stackedHero.matches;
    if (stacked ? trigger.nextElementSibling === actions : trigger.parentElement === display) return;
    const wasFocused = document.activeElement === trigger;
    if (stacked) actions.before(trigger);
    else display.append(trigger);
    if (wasFocused) trigger.focus({ preventScroll: true });
  }
  stackedHero.addEventListener('change', syncTriggerOrder);
  syncTriggerOrder();
  const frame = dialog.querySelector('.reel-frame');
  const counter = dialog.querySelector('.reel-top b');
  const link = dialog.querySelector('.reel-link');
  const play = dialog.querySelector('[data-play]');
  const bar = dialog.querySelector('.reel-progress');
  const motion = () => document.documentElement.dataset.motionProfile === 'full';
  let index, playing, progress, pan, upcoming;
  let request = 0;
  function sync() {
    play.textContent = playing ? 'Pause' : 'Play';
    for (const effect of [progress, pan]) {
      if (!effect) continue;
      if (playing && !document.hidden) effect.play();
      else effect.pause();
    }
  }
  function cancel() {
    if (progress) progress.onfinish = null;
    progress?.cancel();
    pan?.cancel();
    progress = pan = null;
  }
  async function prepare(card) {
    const media = artwork(card);
    // Try the CMS artwork, then the local capture if the upload is unavailable.
    for (const source of media.querySelectorAll('img')) {
      const image = new Image();
      image.alt = source.alt;
      image.src = source.getAttribute('src');
      try {
        await image.decode();
        return image;
      } catch { /* Try the next source. */ }
    }
    return null;
  }
  async function show(i) {
    const id = ++request;
    cancel();
    index = (i + slides.length) % slides.length;
    const card = slides[index];
    frame.setAttribute('aria-busy', 'true');
    const image = await (upcoming?.card === card ? upcoming.image : prepare(card));
    // Rapid navigation or closing the dialog supersedes an in-flight decode.
    if (id !== request || !dialog.open) return;

    frame.replaceChildren(image || 'Preview unavailable');
    frame.removeAttribute('aria-busy');
    link.href = card.querySelector('.project-visual-link').href;
    link.textContent = card.querySelector('[data-slide-title]').textContent;
    link.hidden = false;
    const label = local(card)?.textContent;
    counter.textContent = (index + 1) + ' / ' + slides.length + (label ? ' · ' + label : '');
    const next = slides[(index + 1) % slides.length];
    upcoming = next !== card && !navigator.connection?.saveData ? {card:next, image:prepare(next)} : null;
    const duration = 5200;
    progress = bar.animate([{transform:'scaleX(0)'}, {transform:'scaleX(1)'}], {duration, fill:'both'});
    progress.onfinish = () => { if (dialog.open && playing) show(index + 1); };
    pan = image && playing && motion() ? image.animate([
      {transform:'translateZ(-150px) rotateY(' + (index % 2 ? -13 : 13) + 'deg)', opacity:.3},
      {transform:'translateZ(0)', opacity:1, offset:.26},
      {transform:'translateZ(75px)', opacity:1}
    ], {duration, easing:'ease-out', fill:'both'}) : null;
    sync();
  }
  trigger.hidden = false;
  trigger.addEventListener('click', () => {
    playing = motion();
    frame.replaceChildren();
    counter.textContent = '';
    link.hidden = true;
    sync();
    dialog.showModal();
    show(0);
  });
  dialog.querySelector('[data-close]').onclick = () => dialog.close();
  dialog.querySelector('[data-next]').onclick = () => show(index + 1);
  dialog.querySelector('[data-prev]').onclick = () => show(index - 1);
  play.onclick = () => { playing = !playing; sync(); };
  dialog.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') show(index + 1);
    if (e.key === 'ArrowLeft') show(index - 1);
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    request++;
    upcoming = null;
    cancel();
  });
  window.addEventListener('pagehide', () => { if (dialog.open) dialog.close(); });
  document.addEventListener('visibilitychange', () => { if (dialog.open) sync(); });
  document.addEventListener('portfolio:motion', () => {
    if (dialog.open && !motion()) { playing = false; show(index); }
  });
}

const reel = document.querySelector('.work-reel');
if (reel) {
  projectReel(reel);
  signalField(document.querySelector('.v5-hero'), reel);
}
