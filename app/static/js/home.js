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
function signalField(hero) {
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
    if (document.hidden || !capable.matches || !hero.classList.contains('hero-in-view')) return;
    ctx ||= canvas.getContext('2d');
    if (!ctx) return;
    resize();
    last = performance.now();
    frame = requestAnimationFrame(render);
  }
  const observer = new MutationObserver(sync);
  observer.observe(hero, {attributes:true, attributeFilter:['class']});
  capable.addEventListener('change', sync);
  document.addEventListener('portfolio:theme', resize);
  window.addEventListener('resize', resize, {passive:true});
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', sync);
  canvas.addEventListener('contextlost', stop);
  canvas.addEventListener('contextrestored', sync);
  sync();
}

const hero = document.querySelector('.v5-hero');
if (hero) signalField(hero);
