const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('app/static/js/playground.js', 'utf8');

function runtime({ reduced = false, fine = true, saved = null, storageFails = false, gallery = false } = {}) {
  const listeners = new Map(), mediaListeners = new Map(), callbacks = new Map(), timers = new Map(), animations = [];
  const savedValues = new Map(saved ? [['portfolio-motion', saved]] : []);
  let nextFrame = 1, nextTimer = 1, intersection;
  const node = tag => ({
    tag, children: [], attrs: {}, listeners: {}, hidden: false, disabled: false,
    textContent: '', style: { setProperty() {} },
    setAttribute(key, value) { this.attrs[key] = value; },
    addEventListener(name, fn) {
      const previous = this.listeners[name];
      this.listeners[name] = previous ? event => { previous(event); fn(event); } : fn;
    },
    append(...items) { this.children.push(...items); items.forEach(item => { item.parent = this; }); },
    remove() { this.parent.children.splice(this.parent.children.indexOf(this), 1); },
    replaceChildren() { this.children = []; },
    get firstElementChild() { return this.children[0]; },
    focus() {}, scrollTop: 0, scrollHeight: 0,
  });
  const toggle = node('button'), label = node('span'), icon = node('span');
  toggle.querySelector = selector => selector.includes('label') ? label : icon;
  const form = node('form'), input = node('input'), log = node('div'), grid = node('div');
  const selectors = {
    '[data-terminal-form]': form, '#terminal-command': input,
    '[data-terminal-log]': log, '.running-grid': grid,
  };
  let deck, cards, picks, filters, previous, next, position, empty, section, autoplay;
  if (gallery) {
    cards = ['web', 'automation', 'web'].map(category => ({
      ...node('article'), dataset: { playCategory: category },
      querySelector(selector) { return selector === 'details[open]' ? this.expanded ? {} : null : { animate(frames, options) {
        const animation = { frames, options, cancelled: false, cancel() { this.cancelled = true; } };
        animations.push(animation);
        return animation;
      } }; },
      getBoundingClientRect() {
        return { left: cards.filter(card => !card.hidden).indexOf(this) * 424 - deck.scrollLeft, width: 400 };
      },
    }));
    picks = cards.map((_, index) => ({ ...node('button'), dataset: { deckPick: String(index) } }));
    filters = ['all', 'web', 'automation', 'saas'].map(category => ({ ...node('button'), dataset: { playFilter: category } }));
    previous = node('button'); next = node('button'); position = node('span'); empty = node('p');
    autoplay = node('button');
    autoplay.querySelector = () => node('span');
    const sectionSelectors = { '[data-deck-prev]': previous, '[data-deck-next]': next, '[data-deck-position]': position, '[data-deck-empty]': empty, '[data-deck-autoplay]': autoplay };
    section = {
      ...node('section'), dataset: {}, contains: target => target === autoplay,
      classList: { add() {} },
      querySelector: key => sectionSelectors[key],
      querySelectorAll: key => key === '[data-deck-pick]' ? picks : key === '[data-play-filter]' ? filters : [],
    };
    deck = {
      ...node('div'), scrollLeft: 0, clientWidth: 400,
      get scrollWidth() { return Math.max(0, cards.filter(card => !card.hidden).length * 424 - 24); },
      closest: () => section, querySelectorAll: () => cards,
      getBoundingClientRect: () => ({ left: 0 }),
      scrollTo({ left }) { this.scrollLeft = Math.max(0, Math.min(left, this.scrollWidth - this.clientWidth)); this.listeners.scroll?.(); },
      scrollBy({ left }) { this.scrollTo({ left: this.scrollLeft + left }); },
    };
    selectors['[data-project-deck]'] = deck;
  }
  const document = {
    documentElement: { dataset: {} }, hidden: false,
    querySelector: key => selectors[key] || null,
    querySelectorAll: key => key === '[data-motion-toggle]' ? [toggle] : [],
    addEventListener(name, fn) { if (!listeners.has(name)) listeners.set(name, []); listeners.get(name).push(fn); },
    createElement: node,
    createTextNode: text => ({ tag: '#text', textContent: text }),
  };
  const motion = { matches: reduced, addEventListener(name, fn) {
    if (!mediaListeners.has('motion')) mediaListeners.set('motion', []);
    mediaListeners.get('motion').push(fn);
  } };
  const pointer = { matches: fine };
  class IntersectionObserver {
    constructor(callback) { intersection = callback; }
    observe() { intersection([{ isIntersecting: true, intersectionRatio: 1 }]); }
  }
  const context = {
    document, innerWidth: 1000, innerHeight: 800,
    window: { IntersectionObserver, addEventListener() {} }, IntersectionObserver,
    setTimeout(fn, delay) { const id = nextTimer++; timers.set(id, { fn, delay }); return id; },
    clearTimeout(id) { timers.delete(id); },
    matchMedia: key => key.includes('reduced') ? motion : pointer,
    localStorage: {
      getItem(key) { if (storageFails) throw Error('Storage blocked'); return savedValues.get(key); },
      setItem(key, value) { if (storageFails) throw Error('Storage blocked'); savedValues.set(key, value); },
    },
    requestAnimationFrame(fn) { const id = nextFrame++; callbacks.set(id, fn); return id; },
    cancelAnimationFrame(id) { callbacks.delete(id); },
  };
  vm.runInNewContext(source, context);
  return {
    document, motion, toggle, label, savedValues, callbacks, log, deck, cards, picks, filters, previous, next, position, empty, section, autoplay, timers, animations,
    event(name, event) { for (const fn of listeners.get(name) || []) fn(event); },
    reduce(value) { motion.matches = value; mediaListeners.get('motion').forEach(fn => fn()); },
    view(value) { intersection([{ isIntersecting: value, intersectionRatio: value ? 1 : 0 }]); },
    tick() { assert.equal(timers.size, 1); const [id, timer] = timers.entries().next().value; timers.delete(id); timer.fn(); },
    command(value) { input.value = value; form.listeners.submit({ preventDefault() {} }); assert.equal(input.value, ''); },
  };
}

test('motion preference persists and hidden tabs pause without losing user choice', () => {
  const app = runtime();
  assert.equal(app.document.documentElement.dataset.motion, 'running');
  assert.equal(app.toggle.hidden, false);
  app.toggle.listeners.click();
  assert.equal(app.document.documentElement.dataset.motion, 'paused');
  assert.equal(app.toggle.attrs['aria-pressed'], 'true');
  assert.equal(app.savedValues.get('portfolio-motion'), 'paused');
  assert.equal(runtime({ saved: 'paused' }).document.documentElement.dataset.motion, 'paused');
  app.document.hidden = true; app.event('visibilitychange');
  app.document.hidden = false; app.event('visibilitychange');
  assert.equal(app.document.documentElement.dataset.motion, 'paused');
  app.toggle.listeners.click();
  assert.equal(app.document.documentElement.dataset.motion, 'running');
  app.document.hidden = true; app.event('visibilitychange');
  assert.equal(app.document.documentElement.dataset.motion, 'paused');
  app.document.hidden = false; app.event('visibilitychange');
  assert.equal(app.document.documentElement.dataset.motion, 'running');
});

test('project selectors, navigation and filters keep the current project in sync', () => {
  const app = runtime({ gallery: true });
  assert.equal(app.position.textContent, '1 / 3');
  assert.equal(app.previous.disabled, true);
  app.picks[2].listeners.click();
  assert.equal(app.position.textContent, '3 / 3');
  assert.equal(app.picks[2].attrs['aria-pressed'], 'true');
  assert.equal(app.next.disabled, true);
  app.previous.listeners.click();
  assert.equal(app.position.textContent, '2 / 3');
  app.filters[2].listeners.click();
  assert.equal(app.position.textContent, '1 / 1');
  assert.equal(app.picks[0].hidden, true);
  assert.equal(app.picks[1].attrs['aria-pressed'], 'true');
  assert.equal(app.previous.disabled, true);
  assert.equal(app.next.disabled, true);
  app.filters[3].listeners.click();
  assert.equal(app.position.textContent, '0 / 0');
  assert.equal(app.empty.hidden, false);
  app.filters[0].listeners.click();
  assert.equal(app.empty.hidden, true);
  assert.equal(app.position.textContent, '1 / 3');
  app.deck.listeners.keydown({ target: app.deck, key: 'ArrowRight', preventDefault() {} });
  assert.equal(app.position.textContent, '2 / 3');
});

test('slideshow advances in order, pops in and wraps, with only the current card interactive', () => {
  const app = runtime({ gallery: true });
  assert.equal(app.timers.size, 1);
  assert.equal([...app.timers.values()][0].delay, 6500);
  assert.equal(app.position.attrs['aria-live'], 'off');
  app.tick();
  assert.equal(app.position.textContent, '2 / 3');
  assert.equal(app.cards[0].inert, true);
  assert.equal(app.cards[1].inert, false);
  assert.equal(app.animations.at(-1).options.duration, 650);
  app.tick(); app.tick();
  assert.equal(app.position.textContent, '1 / 3');
  assert.equal(app.timers.size, 1);
});

test('slideshow pauses during reading, touch, hidden tabs and offscreen slides', () => {
  const app = runtime({ gallery: true });
  app.deck.listeners.pointerenter();
  assert.equal(app.timers.size, 0);
  app.deck.listeners.pointerleave();
  assert.equal(app.timers.size, 1);
  app.section.listeners.focusin();
  assert.equal(app.timers.size, 0);
  app.section.listeners.focusout({ relatedTarget: null });
  assert.equal(app.timers.size, 1);
  app.deck.listeners.pointerdown();
  assert.equal(app.timers.size, 0);
  app.event('pointerup');
  assert.equal(app.timers.size, 1);
  app.cards[0].expanded = true; app.deck.listeners.toggle();
  assert.equal(app.timers.size, 0);
  app.cards[0].expanded = false; app.deck.listeners.toggle();
  assert.equal(app.timers.size, 1);
  app.document.hidden = true; app.event('visibilitychange');
  assert.equal(app.timers.size, 0);
  app.document.hidden = false; app.event('visibilitychange');
  app.tick();
  assert.equal(app.position.textContent, '2 / 3');
  assert.equal(app.timers.size, 1);
  app.view(false);
  assert.equal(app.timers.size, 0);
});

test('slideshow respects motion preferences and single/empty category filters', () => {
  const app = runtime({ gallery: true, reduced: true });
  assert.equal(app.timers.size, 0);
  assert.equal(app.animations.length, 0);
  app.reduce(false);
  assert.equal(app.timers.size, 1);
  app.tick();
  app.reduce(true);
  assert.equal(app.timers.size, 0);
  assert.equal(app.animations.at(-1).cancelled, true);
  app.reduce(false);
  app.toggle.listeners.click();
  assert.equal(app.timers.size, 0);
  app.toggle.listeners.click();
  assert.equal(app.timers.size, 1);
  app.filters[2].listeners.click();
  assert.equal(app.timers.size, 0);
  app.filters[3].listeners.click();
  assert.equal(app.timers.size, 0);
  app.filters[0].listeners.click();
  assert.equal(app.timers.size, 1);
  app.tick();
  assert.equal(app.position.textContent, '2 / 3');
});

test('reduced motion takes precedence and blocked preference storage is harmless', () => {
  const app = runtime({ reduced: true, storageFails: true });
  assert.equal(app.document.documentElement.dataset.motion, 'paused');
  assert.equal(app.toggle.disabled, true);
  app.event('pointermove', { clientX: 500, clientY: 400 });
  assert.equal(app.callbacks.size, 0);
  app.reduce(false);
  assert.equal(app.toggle.disabled, false);
  assert.equal(app.document.documentElement.dataset.motion, 'running');
});

test('pointer frames are bounded, cancelled while hidden, and absent on touch', () => {
  const app = runtime();
  for (let i = 0; i < 100; i++) app.event('pointermove', { clientX: i, clientY: i });
  assert.equal(app.callbacks.size, 1);
  app.document.hidden = true; app.event('visibilitychange');
  assert.equal(app.callbacks.size, 0);
  const touch = runtime({ fine: false });
  touch.event('pointermove', { clientX: 500, clientY: 400 });
  assert.equal(touch.callbacks.size, 0);
});

test('terminal input stays text-only and history is bounded', () => {
  const app = runtime();
  const attack = '<img src=x onerror=alert(1)>';
  app.command(attack);
  assert.equal(app.log.children[0].children[1].tag, '#text');
  assert.equal(app.log.children[0].children[1].textContent, attack);
  assert.ok(app.log.children[1].textContent.includes(attack));
  app.command('coffee');
  assert.ok(app.log.children.at(-1).textContent.includes('Error 418'));
  app.command('projects');
  assert.equal(app.log.children.at(-1).children.at(-1).href, '#projects');
  for (let i = 0; i < 30; i++) app.command('help');
  assert.equal(app.log.children.length, 12);
  app.command('clear');
  assert.equal(app.log.children.length, 0);
});
