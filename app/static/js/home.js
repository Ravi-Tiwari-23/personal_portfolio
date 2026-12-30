document.querySelectorAll('[data-loading-media]').forEach(frame => {
  const image = frame.querySelector('img');
  const finish = () => { frame.dataset.mediaState = image.naturalWidth ? 'ready' : 'failed'; };
  if (image.complete) {
    finish();
    return;
  }
  image.addEventListener('load', finish, { once: true });
  image.addEventListener('error', finish, { once: true });
});

// Project travelling ripples onto the lake. Distant crests bunch up at the horizon.
function animateValley(hero, reel) {
  const lake = hero.querySelector('.lake');
  const sky = hero.querySelector('.flight');
  const water = lake.getContext('2d');
  const flock = sky.getContext('2d');
  if (!water || !flock) return;
  const light = matchMedia('(max-width: 780px)').matches || navigator.hardwareConcurrency <= 4;
  const size = () => {
    for (const canvas of [sky, lake]) {
      const scale = Math.min(devicePixelRatio, (light ? 920 : 1800) / canvas.clientWidth);
      canvas.width = Math.round(canvas.clientWidth * scale);
      canvas.height = Math.round(canvas.clientHeight * scale);
    }
  };
  new ResizeObserver(size).observe(hero.querySelector('.camera'));

  function waves(t) {
    const {width:w, height:h} = lake;
    water.clearRect(0, 0, w, h);
    const rows = light ? 62 : 100;
    for (let i = 0; i < rows; i++) {
      const r = (i / rows + t * .056) % 1;
      const depth = r * r;
      const y = h * depth;
      const spread = .018 + depth * .073;
      const offset = Math.sin(i * 35 + t * 1.9) * spread * .42;
      const fade = Math.min(1, r * 10, (1 - r) * 12);
      const weight = .48 + depth * h * .005;
      water.fillStyle = '#031622';
      water.globalAlpha = .36 * fade;
      water.fillRect(w * (.5 + .49 * Math.sin(i * 2 + t * .36) - spread), y, w * spread * 2, weight);
      for (let j = -4; j <= 4; j++) {
        const swell = Math.sin(t * 4 + i * 33 + j * 2.25);
        const x = offset + spread * j * .31;
        const sparkle = Math.max(0, 1 - Math.abs(x / spread)) * (.55 + .45 * swell);
        water.globalAlpha = fade * (.22 + .75 * sparkle);
        water.fillStyle = sparkle > .57 ? '#fff7b1' : sparkle > .17 ? '#ffac3c' : '#471f15';
        water.fillRect(w * (.503 + x - spread * .14), y + weight * swell, w * spread * (.26 + swell * .15), weight);
      }
    }
  }

  // Birds at several distances bank and alternate short wing beats with gliding.
  function birds(t) {
    const {width:w, height:h} = sky;
    flock.clearRect(0, 0, w, h);
    flock.fillStyle = '#12191c';
    for (let i = 0; i < 13; i++) {
      const near = i < 4;
      const phase = i * 2.81;
      const x = ((near ? .41 + i * .067 + t * .084 : .06 + i * .115 + t * .046) % 1.24) - .12;
      const y = (near ? .533 : .59) + .037 * Math.sin(phase + t * .6) + .016 * Math.sin(10 * x);
      const radius = Math.min(w, h * 2) * (near ? .016 : .008) * (1 + .32 * Math.cos(phase));
      const beat = Math.sin(t * (near ? 7 : 10) + phase) * Math.max(0, Math.sin(t * 1.48 + phase));
      const tip = -.2 + beat * .68;
      flock.save();
      flock.translate(x * w, y * h);
      flock.rotate(.21 * Math.sin(t * .9 + phase));
      flock.scale(radius, radius);
      flock.globalAlpha = near ? .94 : .74;
      flock.beginPath();
      flock.moveTo(-1, tip);
      flock.quadraticCurveTo(-.53, tip * .8 - .24, 0, -.06);
      flock.quadraticCurveTo(.48, tip * .77 - .26, 1, tip);
      flock.quadraticCurveTo(.41, tip * .69 - .05, .07, .09);
      flock.lineTo(-.09, .08);
      flock.quadraticCurveTo(-.51, tip * .65 - .06, -1, tip);
      flock.fill();
      flock.restore();
    }
  }

  let frame, last = 0, seconds = 0;
  const draw = now => {
    frame = requestAnimationFrame(draw);
    if (now - last < (light ? 32 : 15)) return;
    seconds += Math.min(.06, (now - last) / 1000);
    last = now;
    waves(seconds);
    birds(seconds);
  };
  function sync() {
    cancelAnimationFrame(frame);
    if (hero.classList.contains('hero-in-view') && !reel.open && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
  }
  new MutationObserver(sync).observe(hero, {attributes:true, attributeFilter:['class']});
  new MutationObserver(sync).observe(reel, {attributes:true, attributeFilter:['open']});
  document.addEventListener('visibilitychange', sync);
  sync();
}

function projectReel(dialog) {
  const trigger = document.querySelector('[data-reel-open]');
  const slides = [...document.querySelectorAll('[data-v5-slide]')].filter(card => card.querySelector('img'));
  const local = card => card.querySelector('.v5-slide-image > .capture-label');
  slides.sort((a, b) => Number(!!local(a)) - Number(!!local(b)));
  if (!slides.length || !dialog.showModal) return;
  const image = dialog.querySelector('img');
  const link = dialog.querySelector('.reel-link');
  const play = dialog.querySelector('[data-play]');
  const bar = dialog.querySelector('.reel-progress');
  const motion = () => document.documentElement.dataset.motionProfile === 'full';
  let index, playing, progress, pan;
  function sync() {
    play.textContent = playing ? 'Pause' : 'Play';
    for (const effect of [progress, pan]) {
      if (!effect) continue;
      if (playing && !document.hidden) effect.play();
      else effect.pause();
    }
  }
  function cancel() {
    progress?.cancel();
    pan?.cancel();
  }
  function show(i) {
    cancel();
    index = (i + slides.length) % slides.length;
    const card = slides[index];
    const source = card.querySelector('img');
    image.src = source.src;
    image.alt = source.alt;
    link.href = card.querySelector('.project-visual-link').href;
    link.textContent = card.querySelector('[data-slide-title]').textContent + ' ↗';
    const label = local(card)?.textContent;
    dialog.querySelector('.reel-top b').textContent = (index + 1) + ' / ' + slides.length + (label ? ' · ' + label : '');
    const duration = 5200;
    progress = bar.animate([{transform:'scaleX(0)'}, {transform:'scaleX(1)'}], {duration, fill:'both'});
    progress.onfinish = () => { if (dialog.open && playing) show(index + 1); };
    pan = playing && motion() ? image.animate([
      {transform:'translateZ(-150px) rotateY(' + (index % 2 ? -13 : 13) + 'deg)', opacity:.3},
      {transform:'translateZ(0)', opacity:1, offset:.26},
      {transform:'translateZ(75px)', opacity:1}
    ], {duration, easing:'ease-out', fill:'both'}) : null;
    sync();
  }
  trigger.hidden = false;
  trigger.addEventListener('click', () => {
    playing = motion();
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
  dialog.addEventListener('close', cancel);
  document.addEventListener('visibilitychange', () => { if (dialog.open) sync(); });
  document.addEventListener('portfolio:motion', () => {
    if (dialog.open && !motion()) { playing = false; show(index); }
  });
}

const reel = document.querySelector('.work-reel');
if (reel) {
  projectReel(reel);
  animateValley(document.querySelector('.v5-hero'), reel);
}
