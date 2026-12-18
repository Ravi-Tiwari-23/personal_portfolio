(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const motionPaused = () => document.documentElement.dataset.motion !== 'running';
  const behavior = () => reduced.matches || motionPaused() ? 'instant' : 'smooth';
  const motionButtons = [...document.querySelectorAll('[data-motion-toggle]')];
  let userPaused = false;
  try { userPaused = localStorage.getItem('portfolio-motion') === 'paused'; } catch { /* Optional preference storage. */ }
  const syncMotion = () => {
    const paused = userPaused || reduced.matches;
    document.documentElement.dataset.motion = paused || document.hidden ? 'paused' : 'running';
    motionButtons.forEach(button => {
      button.hidden = false;
      button.disabled = reduced.matches;
      button.setAttribute('aria-pressed', String(paused));
      button.setAttribute('aria-label', reduced.matches ? 'Reduced motion enabled by your device' : paused ? 'Enable background animation' : 'Pause background animation');
      button.querySelector('[data-motion-label]').textContent = reduced.matches ? 'Reduced motion' : 'Background animation';
      button.querySelector('[data-motion-icon]').textContent = paused ? 'Off' : 'On';
    });
  };
  if (!document.querySelector('[data-motion-owner="v5"]')) {
    motionButtons.forEach(button => button.addEventListener('click', () => {
      userPaused = !userPaused;
      try { localStorage.setItem('portfolio-motion', userPaused ? 'paused' : 'running'); } catch { /* Storage is not essential. */ }
      syncMotion();
    }));
    reduced.addEventListener('change', syncMotion);
    document.addEventListener('visibilitychange', syncMotion);
    syncMotion();
  }
  const shuffle = document.querySelector('[data-shuffle-pitch]');
  const pitch = document.querySelector('[data-pitch-line]');
  const pitches = ['My favorite exercise? Running migrations.', 'My code has trust issues. That’s why I test it.', 'I turn coffee into endpoints.'];
  let pitchIndex = 0;
  shuffle?.addEventListener('click', () => { pitchIndex = (pitchIndex + 1) % pitches.length; pitch.textContent = pitches[pitchIndex]; });

  // Native radios provide keyboard navigation and an honest no-JS fallback.
  document.querySelectorAll('[data-service-picker]').forEach(picker => {
    const choices = [...picker.querySelectorAll('[data-service-choice]')];
    const update = () => picker.querySelectorAll('[data-service-result]').forEach(panel => {
      panel.hidden = panel.dataset.serviceResult !== choices.find(choice => choice.checked)?.value;
    });
    choices.forEach(choice => choice.addEventListener('change', update));
    update();
  });
  document.querySelectorAll('[data-process-player]').forEach(player => {
    const steps = [...player.querySelectorAll('[data-process-step]')];
    const select = selected => {
      steps.forEach(step => step.setAttribute('aria-pressed', String(step === selected)));
      player.querySelectorAll('[data-process-note]').forEach(note => { note.hidden = note.dataset.processNote !== selected.dataset.processStep; });
    };
    steps.forEach(step => step.addEventListener('click', () => select(step)));
    if (steps[0]) select(steps[0]);
  });

  const lab = document.querySelector('[data-dev-lab]');
  const tabs = [...document.querySelectorAll('[data-lab-tab]')];
  const selectTab = tab => {
    tabs.forEach(item => {
      const selected = item === tab;
      item.setAttribute('aria-selected', String(selected));
      item.tabIndex = selected ? 0 : -1;
      document.getElementById(item.dataset.labTab).hidden = !selected;
    });
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length];
      if (event.key === 'ArrowLeft') next = tabs[(index - 1 + tabs.length) % tabs.length];
      if (event.key === 'Home') next = tabs[0];
      if (event.key === 'End') next = tabs[tabs.length - 1];
      if (next) { event.preventDefault(); selectTab(next); next.focus(); }
    });
  });
  const bug = document.querySelector('[data-bug-target]');
  const win = document.querySelector('[data-bug-win]');
  const reset = document.querySelector('[data-reset-bugs]');
  const bugMessage = document.querySelector('[data-bug-message]');
  const bugCount = document.querySelector('[data-bug-count]');
  let hits = 0;
  const positions = [[48, 47], [73, 30], [28, 66]];
  const messages = ['No actual production servers were harmed.', 'One down. The bug has requested a meeting.', 'Two down. It’s blaming the cache.', 'Release saved. You may now put “debugging” on your CV.'];
  const setBugState = () => {
    if (!bug) return;
    bugCount.textContent = String(hits);
    bugMessage.textContent = messages[hits];
    const done = hits === 3;
    bug.hidden = done;
    win.hidden = !done;
    lab.classList.toggle('lab-won', done);
    if (!done) {
      const [x, y] = positions[hits];
      bug.style.left = `${x}%`;
      bug.style.top = `${y}%`;
      bug.querySelector('span').textContent = hits === 0 ? 'catch me' : hits === 1 ? 'wasn’t me' : 'fine. one more.';
    }
  };
  bug?.addEventListener('click', () => { hits = Math.min(hits + 1, 3); setBugState(); if (hits === 3) reset.focus(); });
  reset?.addEventListener('click', () => { hits = 0; setBugState(); bug.focus(); });
  setBugState();

  // A bounded command toy, with text-only output and no arbitrary execution.
  const form = document.querySelector('[data-terminal-form]');
  const input = document.querySelector('#terminal-command');
  const log = document.querySelector('[data-terminal-log]');
  const responses = {
    help: 'Commands: about, stack, projects, contact, coffee, sudo, clear. No leetcode. You’re safe.',
    about: 'Ravi. Full-stack developer. Builds useful web apps, backends and automation tools. Collects browser tabs.',
    stack: 'Python · Django · React · Next.js · Node.js · PostgreSQL · MongoDB. Tools, not personality traits.',
    coffee: 'Error 418: I’m a teapot. Please request coffee manually.',
    sudo: 'Nice try. This portfolio has trust issues and zero root access.',
    hello: 'Hey! Have a look around. The buttons are friendly.',
  };
  const runCommand = raw => {
    const command = raw.trim().toLowerCase();
    if (!command || !log) return;
    if (command === 'clear') { log.replaceChildren(); return; }
    const entered = document.createElement('p');
    const prompt = document.createElement('span');
    prompt.textContent = 'ravi@portfolio:~$ ';
    entered.append(prompt, document.createTextNode(raw.trim().slice(0,80)));
    const answer = document.createElement('p');
    if (command === 'projects' || command === 'contact') {
      answer.append(command === 'projects' ? 'The things I built are right this way: ' : 'An excellent command. Let’s make something: ');
      const link = document.createElement('a');
      link.href = command === 'projects' ? '#projects' : '/contact';
      link.textContent = command === 'projects' ? 'Explore projects ↗' : 'Start a conversation ↗';
      answer.append(link);
    } else answer.textContent = responses[command] || `“${raw.trim().slice(0,60)}” is not on the menu. Try help. Inventing commands is, however, very developer of you.`;
    log.append(entered, answer);
    while (log.children.length > 12) log.firstElementChild.remove();
    log.scrollTop = log.scrollHeight;
  };
  form?.addEventListener('submit', event => { event.preventDefault(); runCommand(input.value); input.value = ''; });
  document.querySelectorAll('[data-terminal-command]').forEach(button => button.addEventListener('click', () => { runCommand(button.dataset.terminalCommand); input.focus(); }));

  const deck = document.querySelector('[data-project-deck]');
  if (deck) {
    const section = deck.closest('section');
    const cards = [...deck.querySelectorAll('.project-panel')];
    const filters = [...section.querySelectorAll('[data-play-filter]')];
    const previous = section.querySelector('[data-deck-prev]');
    const next = section.querySelector('[data-deck-next]');
    const position = section.querySelector('[data-deck-position]');
    const picks = [...section.querySelectorAll('[data-deck-pick]')];
    const empty = section.querySelector('[data-deck-empty]');
    const interval = 6500;
    let timer = 0, activeCard = null, entrance = null;
    let inView = false, hovered = false, focused = false, touching = false;
    section.classList.add('deck-ready');
    section.querySelectorAll('[data-deck-controls]').forEach(control => { control.hidden = false; });
    const visibleCards = () => cards.filter(card => !card.hidden);
    const popIn = card => {
      entrance?.cancel();
      if (!card || !inView || reduced.matches || motionPaused()) return;
      entrance = card.querySelector('.project-card-body')?.animate?.([
        { opacity: .5, transform: 'translateY(24px) scale(.94)' },
        { opacity: 1, transform: 'translateY(-3px) scale(1.015)', offset: .7 },
        { opacity: 1, transform: 'translateY(0) scale(1)' },
      ], { duration: 650, easing: 'cubic-bezier(.2,.75,.25,1)' });
    };
    const centerOffset = card => {
      const rect = card.getBoundingClientRect();
      return rect.left - deck.getBoundingClientRect().left + (rect.width - deck.clientWidth) / 2;
    };
    const goTo = (card, wrap = false) => {
      if (!card) return;
      const left = centerOffset(card) + deck.scrollLeft;
      // Wrapping straight to the first card avoids racing backwards past every project.
      deck.scrollTo({ left, behavior: wrap ? 'instant' : behavior() });
    };
    const syncAutoplay = () => {
      clearTimeout(timer);
      const allowed = !reduced.matches && !motionPaused();
      const multiple = visibleCards().length > 1;
      const reading = Boolean(activeCard?.querySelector('details[open]'));
      const playing = allowed && multiple && inView && !hovered && !focused && !touching && !reading && !document.hidden;
      section.dataset.deckState = playing ? 'playing' : 'paused';
      if (position) position.setAttribute('aria-live', playing ? 'off' : 'polite');

      if (!allowed) entrance?.cancel();
      if (playing) timer = setTimeout(() => {
        const visible = visibleCards();
        const index = visible.indexOf(activeCard);
        const nextIndex = (index + 1) % visible.length;
        goTo(visible[nextIndex], nextIndex === 0);
        syncAutoplay();
      }, interval);
    };
    const updateDeck = () => {
      const visible = visibleCards();
      let index = 0, distance = Infinity;
      visible.forEach((card, i) => { const delta = Math.abs(centerOffset(card)); if (delta < distance) { distance = delta; index = i; } });
      if (position) position.textContent = `${visible.length ? index + 1 : 0} / ${visible.length}`;
      if (previous) previous.disabled = deck.scrollLeft <= 2;
      if (next) next.disabled = deck.scrollLeft >= deck.scrollWidth - deck.clientWidth - 2;
      picks.forEach(pick => {
        const card = cards[Number(pick.dataset.deckPick)];
        pick.hidden = !card || card.hidden;
        pick.setAttribute('aria-pressed', String(card === visible[index]));
      });
      const current = visible[index] || null;
      cards.forEach(card => { card.inert = card !== current; });
      if (current !== activeCard) {
        activeCard = current;
        popIn(current);
      }
      section.dataset.singleProject = String(visible.length < 2);
      if (empty) empty.hidden = visible.length > 0;
    };
    const move = direction => {
      const visible = visibleCards();
      goTo(visible[visible.indexOf(activeCard) + direction]);
    };
    previous?.addEventListener('click', () => { move(-1); syncAutoplay(); });
    next?.addEventListener('click', () => { move(1); syncAutoplay(); });
    picks.forEach(pick => pick.addEventListener('click', () => {
      const card = cards[Number(pick.dataset.deckPick)];
      if (!card || card.hidden) return;
      goTo(card);
      syncAutoplay();
    }));
    deck.addEventListener('keydown', event => {
      if (event.target !== deck) return;
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); move(event.key === 'ArrowRight' ? 1 : -1); syncAutoplay(); }
    });
    filters.forEach(filter => filter.addEventListener('click', () => {
      filters.forEach(button => button.setAttribute('aria-pressed', String(button === filter)));
      cards.forEach(card => { card.hidden = filter.dataset.playFilter !== 'all' && card.dataset.playCategory !== filter.dataset.playFilter; });
      deck.scrollTo({ left: 0, behavior: 'instant' });
      updateDeck();
      syncAutoplay();
    }));
    deck.addEventListener('pointerenter', () => { hovered = finePointer.matches; syncAutoplay(); });
    deck.addEventListener('pointerleave', () => { hovered = false; syncAutoplay(); });
    section.addEventListener('focusin', () => { focused = true; syncAutoplay(); });
    section.addEventListener('focusout', event => { focused = section.contains(event.relatedTarget); syncAutoplay(); });
    deck.addEventListener('pointerdown', () => { touching = true; syncAutoplay(); });
    document.addEventListener('pointerup', () => { if (touching) { touching = false; syncAutoplay(); } });
    document.addEventListener('pointercancel', () => { touching = false; syncAutoplay(); });
    deck.addEventListener('toggle', syncAutoplay, true);
    document.addEventListener('visibilitychange', syncAutoplay);
    reduced.addEventListener('change', syncAutoplay);
    motionButtons.forEach(button => button.addEventListener('click', syncAutoplay));
    deck.addEventListener('scroll', updateDeck, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(updateDeck).observe(deck);
    else window.addEventListener('resize', updateDeck, { passive: true });
    updateDeck();
    if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
      const visible = entries[0].isIntersecting && entries[0].intersectionRatio >= .25;
      if (visible && !inView) { inView = true; popIn(activeCard); }
      else inView = visible;
      syncAutoplay();
    }, { threshold: [0, .25] }).observe(deck);
    else { inView = true; syncAutoplay(); }
  }

  const revealItems = document.querySelectorAll('[data-v3-reveal]');
  if (revealItems.length && 'IntersectionObserver' in window) {
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        reveal.unobserve(entry.target);
        if (!motionPaused()) entry.target.classList.add('v3-arrived');
      }
    }, { threshold: .15 });
    revealItems.forEach(item => reveal.observe(item));
  }

  // A small pointer response gives the lab depth without hijacking the cursor.
  lab?.addEventListener('pointermove', event => {
    if (reduced.matches || motionPaused() || !finePointer.matches) return;
    const box = lab.getBoundingClientRect();
    lab.style.setProperty('--lab-x', `${(event.clientX - box.left) / box.width * 100}%`);
    lab.style.setProperty('--lab-y', `${(event.clientY - box.top) / box.height * 100}%`);
  }, { passive: true });
  // One coalesced frame per pointer event, never a continuous animation loop.
  let pointerFrame = 0;
  const grid = document.querySelector('.running-grid');
  document.addEventListener('pointermove', event => {
    if (!grid || motionPaused() || !finePointer.matches || document.hidden || pointerFrame) return;
    const x = (event.clientX / innerWidth - .5) * 16;
    const y = (event.clientY / innerHeight - .5) * 16;
    pointerFrame = requestAnimationFrame(() => {
      if (!motionPaused() && !document.hidden) {
        grid.style.setProperty('--ambient-x', `${x.toFixed(1)}px`);
        grid.style.setProperty('--ambient-y', `${y.toFixed(1)}px`);
      }
      pointerFrame = 0;
    });
  }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (document.hidden && pointerFrame) { cancelAnimationFrame(pointerFrame); pointerFrame = 0; } });
})();
