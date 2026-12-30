(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const root = document.documentElement;
  const buddy = $('#buddy'), gaze = $('#gaze'), pause = $('#pause');
  const sky = $('.sky');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let paused, customMotion = false, frame, timer;
  function setMotion(stop) {
    paused = stop;
    root.classList.toggle('paused', stop);
    root.classList.toggle('play', !stop);
    pause.setAttribute('aria-label', stop ? 'Play animations' : 'Pause animations');
    if (stop) {
      gaze.style.transform = '';
      document.querySelectorAll('.burst').forEach(node => node.remove());
      document.querySelectorAll('.reveal-wait').forEach(node => node.classList.remove('reveal-wait'));
      for (const image of document.images) image.getAnimations().forEach(a => a.cancel());
    }
  }
  setMotion(motion.matches);
  motion.addEventListener('change', () => { if (!customMotion) setMotion(motion.matches); });
  pause.onclick = () => { customMotion = true; setMotion(!paused); };

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.target === sky) root.classList.toggle('inactive', !entry.isIntersecting);
        else if (entry.isIntersecting) {
          entry.target.classList.remove('reveal-wait');
          observer.unobserve(entry.target);
        }
      }
    });
    observer.observe(sky);
    if (!paused) {
      for (const block of document.querySelectorAll('#demo .chapter-heading,#settings .wrap,#faq>div,.end .wrap')) {
        if (block.getBoundingClientRect().top < innerHeight) continue;
        block.classList.add('reveal-wait');
        observer.observe(block);
        block.addEventListener('focusin', () => block.classList.remove('reveal-wait'));
      }
    }
  }
  document.addEventListener('visibilitychange', () => root.classList.toggle('asleep', document.hidden));
  // No continuous animation loop for pointer tracking.
  let x, y;
  sky.onpointermove = e => {
    if (paused || e.pointerType === 'touch') return;
    x = e.clientX;
    y = e.clientY;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (paused) return;
      const rect = buddy.getBoundingClientRect();
      const dx = (x - rect.left) / rect.width - 0.5;
      const dy = (y - rect.top) / rect.height - 0.5;
      gaze.style.transform = 'translate(' + 14 * Math.tanh(dx * 2) + 'px,' + 10 * Math.tanh(dy * 2) + 'px)';
    });
  };
  sky.onpointerleave = () => { cancelAnimationFrame(frame); frame = 0; gaze.style.transform = ''; };
  const moods = {
    game: {hello:'Tap me!', again:'Level up!', bits:['♥','✦','+1']},
    music: {hello:'Hit play!', again:'Nice beat!', bits:['♫','♪','♬']},
    snow: {hello:'Brrr…', again:'So cozy!', bits:['❄','✦','❄']}
  };
  function greet(tapped) {
    const mood = moods[sky.dataset.scene];
    $('#tip').textContent = tapped ? mood.again : mood.hello;
    clearTimeout(timer);
    buddy.classList.add('happy');
    timer = setTimeout(() => {
      buddy.classList.remove('happy');
      $('#tip').textContent = mood.hello;
    }, 1300);
    if (!tapped || paused) return;
    const stage = $('.stage');
    for (const old of stage.querySelectorAll('.burst')) old.remove();
    mood.bits.forEach((symbol, i) => {
      const item = document.createElement('span');
      item.className = 'burst';
      item.setAttribute('aria-hidden','true');
      item.textContent = symbol;
      item.style.setProperty('--dx', (i - 1) * 105 - 12 + 'px');
      item.style.setProperty('--dy', (i === 1 ? -190 : -150) + 'px');
      item.style.setProperty('--turn', (i - 1) * 18 + 'deg');
      item.onanimationend = () => item.remove();
      stage.append(item);
    });
  }
  buddy.onclick = () => greet(true);

  const menu = $('#hamburger'), links = $('#links');
  function showMenu(open) {
    menu.setAttribute('aria-expanded', String(open));
    links.classList.toggle('open', open);
  }
  menu.onclick = () => showMenu(!links.classList.contains('open'));
  document.addEventListener('click', e => { if (!menu.contains(e.target)) showMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && links.classList.contains('open')) { showMenu(false); menu.focus(); }
  });

  function select(group, active) {
    for (const b of group.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b === active));
  }
  function move(group, delta) {
    const buttons = Array.from(group.querySelectorAll('button'));
    const active = buttons.findIndex(b => b.getAttribute('aria-pressed') === 'true');
    const next = buttons[(active + delta + buttons.length) % buttons.length];
    next.click();
    return next;
  }
  function group(id, onPick) {
    const el = $(id);
    el.onclick = e => {
      const b = e.target.closest('button');
      if (!b || b.getAttribute('aria-pressed') === 'true') return;
      select(el, b);
      onPick(b);
    };
    el.onkeydown = e => {
      const step = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-1, ArrowDown:1}[e.key];
      if (step) { e.preventDefault(); move(el, step).focus({preventScroll:true}); }
    };
  }
  group('.moods', b => {
    sky.dataset.scene = b.dataset.mood;
    greet(false);
  });

  const themes = {neon:'Neon', g6:'Dusk', abyss:'Abyss', crystal:'Crystal', coffee:'Coffee'};
  const features = $('#features'), screen = $('#screen'), recap = $('#recap');
  const sample = $('#sample'), prefs = $('#settings-shot');
  let page = features.querySelector('button'), theme = 'neon', showingRecap = false;
  for (const [id, name] of Object.entries(themes)) {
    const b = document.createElement('button');
    b.dataset.theme = id;
    b.setAttribute('aria-pressed', String(id === theme));
    b.append(document.createElement('i'), name);
    $('#swatches').append(b);
  }
  // Decode before swapping so the current image stays sharp on slow connections.
  // Only the last choice may take the stage after a rapid swipe.
  const requests = new WeakMap();
  async function changeShot(img, name, alt, direction = 0) {
    const next = new Image();
    const parent = img.closest('#screen, .prefs-preview');
    requests.set(img, next);
    parent.setAttribute('aria-busy', 'true');
    next.src = 'assets/v380/' + name + '.png';
    try {
      await next.decode();
      if (requests.get(img) !== next) return;
      img.src = next.src;
      img.alt = alt;
      if (!paused && img.animate && !parent.classList.contains('folded')) {
        img.getAnimations().forEach(animation => animation.cancel());
        img.animate([
          {opacity:0.35,transform:'translate(' + (direction * 14) + 'px,-4px)'},
          {opacity:1,transform:'translate(0,0)'}
        ], {duration:310, easing:'cubic-bezier(.19,.72,.22,1)'});
      }
      parent.querySelector('.retry')?.remove();
    } catch {
      if (requests.get(img) !== next) return;
      const retry = parent.querySelector('.retry') || document.createElement(parent === screen ? 'button' : 'span');
      retry.className = 'retry';
      retry.textContent = 'Preview unavailable. Tap to retry.';
      parent.append(retry);
      retry.onclick = e => { e.stopPropagation(); changeShot(img, name, alt, direction); };
    } finally {
      if (requests.get(img) === next) {
        requests.delete(img);
        parent.removeAttribute('aria-busy');
      }
    }
  }
  // An initially lazy image can fail before a visitor has tried the controls.
  for (const img of [sample, prefs]) {
    const initial = img.src;
    const retryInitial = () => {
      if (img.src !== initial || requests.has(img)) return;
      changeShot(img, initial.split('/').pop().slice(0, -4), img.alt);
    };
    if (img.complete && !img.naturalWidth) retryInitial();
    else img.addEventListener('error', retryInitial, {once:true});
  }
  // Same target for tap, keyboard, and the desktop control.
  const fold = $('.fold'), notch = $('#notch');
  function setExpanded(expanded) {
    if (!expanded) sample.getAnimations().forEach(animation => animation.cancel());
    screen.classList.toggle('folded', !expanded);
    fold.setAttribute('aria-expanded', String(expanded));
    fold.title = expanded ? 'Collapse notch' : 'Open notch';
    fold.setAttribute('aria-label', fold.title);
    notch.setAttribute('aria-label', expanded ? 'Enlarge Pixo preview' : 'Open notch');
  }
  fold.onclick = () => setExpanded(screen.classList.contains('folded'));
  notch.onclick = () => {
    if (screen.classList.contains('folded')) setExpanded(true);
    else enlarge('#sample');
  };
  function renderSample(direction) {
    setExpanded(true);
    const name = showingRecap ? 'recap' : page.dataset.page;
    screen.dataset.theme = theme;
    const title = showingRecap ? 'Gaming recap' : page.textContent.trim();
    changeShot(sample, theme + '-' + name, title + ' in ' + themes[theme], direction);
    $('#caption').textContent = showingRecap
      ? 'Your playtime and session history stay on this PC. Clear them per game.'
      : page.dataset.caption;
    recap.hidden = page.dataset.page !== '21';
    recap.setAttribute('aria-pressed', String(showingRecap));
    recap.firstChild.textContent = showingRecap ? 'Back to library ' : 'See a recap ';
    const buttons = [...features.children];
    const two = n => String(n).padStart(2, '0');
    $('#count').textContent = two(buttons.indexOf(page) + 1) + ' / ' + two(buttons.length);
  }
  group('#features', b => {
    const buttons = [...features.children];
    let delta = buttons.indexOf(b) - buttons.indexOf(page);
    if (Math.abs(delta) === buttons.length - 1) delta *= -1;
    page = b;
    showingRecap = false;
    renderSample(Math.sign(delta));
  });
  group('#swatches', b => { theme = b.dataset.theme; renderSample(0); });
  group('#prefs', b => changeShot(prefs, b.dataset.pic, 'Pixo preferences · ' + b.textContent.trim()));
  recap.onclick = () => { showingRecap = !showingRecap; renderSample(showingRecap ? 1 : -1); };
  $('#prev').onclick = () => move(features, -1);
  $('#next').onclick = () => move(features, 1);
  let start, swiped = false;
  screen.onpointerdown = e => {
    swiped = false;
    if (e.isPrimary && e.pointerType !== 'mouse') start = e;
  };
  screen.onpointercancel = () => { start = null; };
  screen.onpointerup = e => {
    if (!start || start.pointerId !== e.pointerId) return;
    const dx = e.clientX - start.clientX, dy = e.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) < Math.max(40, 1.6 * Math.abs(dy))) return;
    move(features, dx < 0 ? 1 : -1);
    swiped = true;
  };
  screen.addEventListener('click', e => {
    if (!swiped || e.detail === 0) return;
    swiped = false;
    e.preventDefault();
    e.stopPropagation();
  }, true);
  function enlarge(id) {
    const original = $(id);
    if (requests.has(original)) return;
    const img = original.cloneNode();
    img.removeAttribute('id');
    img.loading = 'eager';
    img.decoding = 'sync';
    const wrap = document.createElement('div');
    wrap.className = 'shot';
    wrap.append(img);
    $('#zoom').replaceChildren(id === '#sample' ? wrap : img);
    $('#viewer').showModal();
    root.classList.add('dialog-open');
  }
  $('.prefs-preview').onclick = () => {
    const retry = $('.prefs-preview .retry');
    if (retry) retry.click();
    else enlarge('#settings-shot');
  };
  $('.desktop .full').onclick = () => enlarge('#sample');
  $('#news').onclick = e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    $('#notes').showModal();
    root.classList.add('dialog-open');
  };
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.onclose = () => root.classList.remove('dialog-open');
    dialog.querySelector('button').onclick = e => { e.preventDefault(); dialog.close(); };
    dialog.onclick = e => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    };
  }
})();
