(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const root = document.documentElement;
  const buddy = $('#buddy'), gaze = $('#gaze'), pause = $('#pause');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let paused, customMotion = false, frame, timer, turn = 0;
  function setMotion(stop) {
    paused = stop;
    root.classList.toggle('paused', stop);
    root.classList.toggle('play', !stop);
    pause.setAttribute('aria-label', stop ? 'Play animations' : 'Pause animations');
    if (stop) gaze.style.transform = '';
  }
  setMotion(motion.matches);
  motion.addEventListener('change', () => { if (!customMotion) setMotion(motion.matches); });
  pause.onclick = () => { customMotion = true; setMotion(!paused); };

  // One transform per pointer frame. No tracking loop while the mouse is idle.
  const sky = $('.sky');
  sky.onpointermove = e => {
    if (paused || e.pointerType === 'touch' || frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (paused) return;
      const rect = $('.stage').getBoundingClientRect();
      const x = (e.clientX - rect.left - rect.width / 2) / rect.width;
      const y = (e.clientY - rect.top - rect.height / 2) / rect.height;
      gaze.style.transform = 'translate(' + 14 * Math.tanh(x * 3) + 'px,' + 10 * Math.tanh(y * 4) + 'px)';
    });
  };
  sky.onpointerleave = () => { cancelAnimationFrame(frame); frame = 0; gaze.style.transform = ''; };
  const hellos = ['Hi, I’m Pixo!', 'Nice beat!', 'Tour below ↓', 'One more?'];
  buddy.onclick = () => {
    $('#tip').textContent = hellos[turn++ % hellos.length];
    buddy.classList.add('happy');
    clearTimeout(timer);
    timer = setTimeout(() => buddy.classList.remove('happy'), 1100);
  };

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
      const guide = el.closest('section').querySelector('.guide');
      guide.classList.add('happy');
      clearTimeout(guide.reaction);
      guide.reaction = setTimeout(() => guide.classList.remove('happy'), 840);
    };
    el.onkeydown = e => {
      const step = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-1, ArrowDown:1}[e.key];
      if (step) { e.preventDefault(); move(el, step).focus(); }
    };
  }
  const themes = {neon:'Neon', g6:'Dusk', abyss:'Abyss', crystal:'Crystal', coffee:'Coffee'};
  const captions = {
    0:'Change tracks and adjust volume without leaving your game.',
    11:'Check the hourly forecast before you head out.',
    16:'Drop in a file to convert an image, trim a video or merge PDFs.',
    4:'Pick a color for each detail, right down to the clock.'
  };
  let page = '0', theme = 'neon';
  for (const [id, name] of Object.entries(themes)) {
    const button = document.createElement('button');
    button.dataset.theme = id;
    button.setAttribute('aria-pressed', String(id === theme));
    button.append(document.createElement('i'), name);
    $('#swatches').append(button);
  }
  function changeShot(img, name, alt) {
    img.onload = () => img.classList.add('enter');
    img.classList.remove('enter');
    img.alt = alt;
    img.src = 'assets/v3/' + name + '.png';
  }
  function renderSample() {
    const title = $('#features [aria-pressed=true]').textContent.trim();
    changeShot($('#sample'), theme + '-' + page, title + ' in ' + themes[theme]);
    $('#caption').textContent = captions[page];
  }
  group('#features', b => { page = b.dataset.page; renderSample(); });
  group('#swatches', b => { theme = b.dataset.theme; renderSample(); });
  group('#prefs', b => changeShot($('#settings-shot'), b.dataset.pic, 'Pixo preferences · ' + b.textContent.trim()));
  let start;
  $('#screen').onpointerdown = e => { if (e.pointerType !== 'mouse') start = e; };
  $('#screen').onpointercancel = () => { start = null; };
  $('#screen').onpointerup = e => {
    if (!start || start.pointerId !== e.pointerId) return;
    const dx = e.clientX - start.clientX, dy = e.clientY - start.clientY;
    start = null;
    if (Math.abs(dx) < Math.max(45, 2 * Math.abs(dy))) return;
    move($('#features'), dx > 0 ? -1 : 1);
    const block = ev => { ev.stopPropagation(); ev.preventDefault(); };
    const screen = $('#screen');
    screen.addEventListener('click', block, {once:true,capture:true});
    setTimeout(() => screen.removeEventListener('click', block, true), 200);
  };
  function enlarge(id) {
    const img = $(id).cloneNode();
    img.removeAttribute('id');
    img.loading = 'eager';
    img.classList.remove('enter');
    const wrap = document.createElement('div');
    wrap.className = 'shot';
    wrap.append(img);
    $('#zoom').replaceChildren(id === '#sample' ? wrap : img);
    $('#viewer').showModal();
  }
  $('.prefs-preview').onclick = () => enlarge('#settings-shot');
  $('.shot').onclick = $('.desktop .full').onclick = () => enlarge('#sample');
  $('#news').onclick = e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    $('#notes').showModal();
  };
  for (const dialog of document.querySelectorAll('dialog')) {
    dialog.querySelector('button').onclick = e => { e.preventDefault(); dialog.close(); };
    dialog.onclick = e => {
      if (e.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
    };
  }
})();
