(() => {
  const canvas = document.querySelector('[data-cinema-scene]');
  const context = canvas?.getContext('2d', { alpha: true });
  if (!context) return;

  const root = document.documentElement;
  const anchor = document.querySelector('[data-core-anchor]');
  const desktop = matchMedia('(min-width: 901px) and (hover:hover) and (pointer:fine)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine)');
  const scenes = [
    ['services', [184, 125, 241]],
    ['projects', [122, 148, 248]],
    ['about', [233, 159, 112]],
    ['skills', [103, 191, 187]],
    ['process', [149, 156, 245]],
    ['contact', [229, 148, 112]],
  ].map(([id, light]) => ({ element: document.getElementById(id), light }))
    .filter(scene => scene.element);
  const defaultLight = [152, 144, 252];

  // Faces are local 3D geometry. Each frame projects these vertices through
  // the camera and draws the visible surfaces from back to front.
  const solids = [];
  const traces = [];
  const hoops = [];
  const plane = (x, y, z) => [x, y, z];

  function box(x, y, z, w, h, d, kind) {
    const xa = x - w / 2, xb = x + w / 2;
    const ya = y - h / 2, yb = y + h / 2;
    const za = z - d / 2, zb = z + d / 2;
    const vertices = [
      [xa, ya, za], [xb, ya, za], [xb, ya, zb], [xa, ya, zb],
      [xa, yb, za], [xb, yb, za], [xb, yb, zb], [xa, yb, zb],
    ];
    for (const [indices, surface] of [
      [[4, 5, 6, 7], 'top'], [[0, 1, 5, 4], 'shade'],
      [[1, 2, 6, 5], 'shade'], [[2, 3, 7, 6], 'edge'], [[3, 0, 4, 7], 'edge'],
    ]) {
      solids.push({ vertices: indices.map(index => vertices[index]), kind, surface });
    }
  }

  box(0, -.6, 0, 3.3, .21, 3.12, 'board');
  box(0, -.37, 0, 2.75, .13, 2.52, 'board');
  box(0, -.22, 0, 1.48, .21, 1.4, 'glass');
  box(0, .055, 0, 1.16, .28, 1.08, 'core');
  box(0, .35, 0, .82, .11, .78, 'core');
  for (const direction of [-1, 1]) {
    for (let i = -4; i <= 4; i += 1) {
      const x = i * .144;
      box(x, -.22, direction * .82, .052, .055, .25, 'metal');
      box(direction * .82, -.22, x, .25, .055, .052, 'metal');
    }
    for (let i = -2; i <= 2; i += 1) {
      box(direction * 1.14, -.235, i * .31, .19, .13, .18, 'glass');
      box(i * .31, -.235, direction * 1.05, .13, .12, .13, 'metal');
    }
  }
  for (let side = 0; side < 4; side += 1) {
    const angle = side * Math.PI / 2;
    const sin = Math.sin(angle), cos = Math.cos(angle);
    for (let index = 0; index < 7; index += 1) {
      const offset = (index - 3) * .27;
      const shift = offset + (index - 3) * .14;
      const length = 2.6 + (index % 3) * .48;
      const path = [[offset,.78],[offset,1.38],[shift,1.96],[shift,length]]
        .map(([x,z]) => plane(x * cos - z * sin, -.48, x * sin + z * cos));
      traces.push({ path, phase: side * .17 + index * .13, warm: (side + index) % 4 === 0 });
    }
  }
  for (const radius of [2.08, 2.54, 3.04, 3.56]) {
    const lanes = Array.from({length: 64}, (_, index) => {
      const angle = index * Math.PI / 32;
      return plane(Math.cos(angle) * radius, -.73, Math.sin(angle) * radius);
    });
    hoops.push(lanes);
  }

  const palettes = {
    board: ['#303253','#101121','#1b2042'],
    glass: ['#67608c','#1e2143','#414874'],
    core: ['#9c83aa','#42274c','#67537d'],
    metal: ['#f5b890','#8f554d','#bd7868'],
  };
  const clamp = (number, min, max) => Math.max(min, Math.min(max, number));
  const rgba = (color, alpha) => `rgba(${color.map(Math.round).join(',')},${alpha})`;
  let width = 0, height = 0, dpr = 1, frame = 0, last = 0, scrollDirty = true;
  let targetX = 0, targetY = 0, currentX = 0, currentY = 0;
  let position = 0, light = defaultLight, targetLight = defaultLight;
  let anchorX = 0, anchorY = 0, anchorSize = 0;
  let phaseTime = 0;
  const profile = () => root.dataset.motionProfile || 'off';

  function measure() {
    if (!anchor) return;
    const area = anchor.getBoundingClientRect();
    anchorX = area.left + area.width / 2;
    anchorY = area.top + area.height / 2 + scrollY;
    anchorSize = Math.min(area.width, area.height);
  }

  function fit() {
    if (!desktop.matches) {
      canvas.width = canvas.height = 0;
      return;
    }
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    dpr = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    measure();
    scrollDirty = true;
    schedule();
  }

  function path(points, closed = false) {
    context.beginPath();
    context.moveTo(points[0].x, points[0].y);
    for (const point of points.slice(1)) context.lineTo(point.x, point.y);
    if (closed) context.closePath();
  }

  function glow(x, y, radius, color, opacity) {
    const gradient = context.createRadialGradient(x,y,0,x,y,radius);
    gradient.addColorStop(0,rgba(color,opacity));
    gradient.addColorStop(.42,rgba(color,opacity * .35));
    gradient.addColorStop(1,rgba(color,0));
    context.fillStyle = gradient;
    context.fillRect(x-radius,y-radius,radius*2,radius*2);
  }

  function updateScene() {
    if (!scrollDirty) return;
    scrollDirty = false;
    const active = scenes.findLast(({element}) => element.getBoundingClientRect().top < height * .6);
    targetLight = active?.light || defaultLight;
    if (profile() !== 'full') {
      position = 0;
      light = targetLight;
    } else {
      position = clamp(scrollY / (height * .85), 0, 1);
    }
  }

  function drawPacket(points, trace, time) {
    const progress = ((time * .56 + trace.phase) % 1) * (points.length - 1);
    const start = points[Math.floor(progress)], end = points[Math.ceil(progress)];
    const fraction = progress % 1;
    const x = start.x + (end.x - start.x) * fraction;
    const y = start.y + (end.y - start.y) * fraction;
    const color = trace.warm ? [255,181,136] : light;
    if (trace.warm) glow(x,y,9,color,.72);
    context.fillStyle = rgba(color,.98);
    context.fillRect(x-1,y-1,2.8,2.8);
  }

  function render(now) {
    frame = 0;
    if (document.hidden || !desktop.matches || !width || !height) return;
    const full = profile() === 'full';
    const heroIsVisible = anchor && anchorY - scrollY > -anchorSize * .4 && anchorY - scrollY < height + anchorSize * .4;
    const liveCamera = full && heroIsVisible;
    const frameInterval = 28;
    if (liveCamera && last && now - last < frameInterval) {
      schedule();
      return;
    }
    if (liveCamera && last) phaseTime += Math.min(85, now - last);
    last = now;
    updateScene();
    const time = liveCamera ? phaseTime / 1000 : 0;
    currentX = liveCamera ? currentX + (targetX - currentX) * .09 : 0;
    currentY = liveCamera ? currentY + (targetY - currentY) * .09 : 0;
    light = liveCamera ? light.map((channel,i) => channel + (targetLight[i] - channel) * .055) : targetLight;
    const lightTheme = root.dataset.theme === 'light';
    const heroWeight = anchor ? 1 - position : 0;
    const useCore = anchor && (full ? heroWeight > .07 && heroIsVisible : heroIsVisible);
    const x = useCore ? anchorX + currentX * 34 + position * width * .1 : width * .89;
    const y = useCore ? anchorY - scrollY + currentY * 26 : height * .46;
    const scale = useCore ? Math.max(58, anchorSize * .238) : Math.min(width,height) * .175;
    const opacity = useCore ? Math.max(.24,heroWeight) : (lightTheme ? .13 : .31);
    context.clearRect(0,0,width,height);
    glow(x,y,scale * 3.15,light,opacity * (lightTheme ? .29 : .33));
    glow(x+scale*.45,y-scale*.48,scale*2,[244,161,116],opacity*(lightTheme ? .16 : .17));
    const yaw = -.55 + currentX * .18 + Math.sin(time * .32) * .08 + position * .68;
    const pitch = .47 + currentY * .09;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    function project([vx,vy,vz]) {
      const rx = vx * cy - vz * sy;
      const rz = vx * sy + vz * cy;
      const ry = vy * cp - rz * sp;
      const depth = vy * sp + rz * cp;
      const perspective = 6.5 / (6.5 - depth);
      return { x: x + rx * scale * perspective, y: y - ry * scale * perspective, depth };
    }
    context.globalAlpha = opacity;
    context.lineWidth = .88;
    for (const [index, lane] of hoops.entries()) {
      if (!useCore && index % 2) continue;
      path(lane.map(project),true);
      context.strokeStyle = rgba(light,.26);
      context.stroke();
    }

    for (const trace of traces) {
      const points = trace.path.map(project);
      path(points);
      context.strokeStyle = trace.warm ? 'rgba(245,177,134,.42)' : rgba(light,.35);
      context.stroke();
      const endpoint = points.at(-1);
      context.fillStyle = context.strokeStyle;
      context.fillRect(endpoint.x-1.5,endpoint.y-1.5,3,3);
      if (liveCamera) drawPacket(points, trace, time);
    }

    if (useCore) {
      const faces = solids.map(face => {
        const points = face.vertices.map(project);
        return { ...face, points, depth: points.reduce((sum,p) => sum + p.depth,0) / points.length };
      }).sort((a,b) => a.depth - b.depth);
      for (const face of faces) {
        const colors = palettes[face.kind];
        const surface = {top:0,shade:1,edge:2}[face.surface];
        path(face.points,true);
        if (surface === 0) {
          const gradient = context.createLinearGradient(x-scale,y-scale,x+scale,y+scale);
          gradient.addColorStop(0,colors[0]); gradient.addColorStop(1,colors[2]);
          context.fillStyle = gradient;
        } else context.fillStyle = colors[surface];
        context.fill();
        context.lineWidth = face.kind === 'core' ? 1.25 : .65;
        context.strokeStyle = face.kind === 'core' ? 'rgba(255,197,160,.84)' : rgba(light,.46);
        context.stroke();
      }
      const center = project([0,.44,0]);
      const coreLight = [255,177,133];
      glow(center.x,center.y,scale*.72,coreLight,.64);
      path([[-.25,.44,-.25],[.25,.44,-.25],[.25,.44,.25],[-.25,.44,.25]].map(project),true);
      context.strokeStyle = rgba(coreLight,.9);
      context.lineWidth = 1.6;
      context.stroke();
      glow(center.x,center.y,scale*.17,[255,239,207],.88);
    }
    context.globalAlpha = 1;
    root.classList.add('cinema-rendered');
    if (liveCamera) schedule();
  }

  function schedule() {
    if (!frame && !document.hidden && desktop.matches && profile() === 'full') frame = requestAnimationFrame(render);
  }
  function sync() {
    if (frame) cancelAnimationFrame(frame);
    last = 0;
    frame = 0;
    scrollDirty = true;
    if (!desktop.matches || profile() !== 'full') context.clearRect(0,0,canvas.width,canvas.height);
    schedule();
  }

  window.addEventListener('resize',fit,{passive:true});
  desktop.addEventListener('change',fit);
  window.addEventListener('scroll',() => { scrollDirty = true; schedule(); },{passive:true});
  window.addEventListener('pointermove',event => {
    if (!pointer.matches || profile() !== 'full') return;
    targetX = event.clientX / width * 2 - 1;
    targetY = event.clientY / height * 2 - 1;
  },{passive:true});
  document.documentElement.addEventListener('pointerleave',() => { targetX = targetY = 0; });
  document.addEventListener('portfolio:motion',sync);
  document.addEventListener('portfolio:theme',sync);
  document.addEventListener('visibilitychange',sync);
  document.fonts?.ready.then(() => { measure(); schedule(); });
  fit();
})();
