(() => {
  'use strict';
  const d = document;
  const $ = (id) => d.getElementById(id);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasIO = 'IntersectionObserver' in window;

  /* ---------- download links: always the latest release ---------- */
  const REPO = 'Prism99-collab/Pixo';
  const DL = 'https://github.com/' + REPO + '/releases/download/';
  const KEY = 'pixo-latest';
  const okUrl = (u) => typeof u === 'string' && u.startsWith(DL);
  const okTag = (t) => typeof t === 'string' && /^v\d+\.\d+\.\d+$/.test(t);

  function applyRelease(r) {
    if (!r) return;
    if (okUrl(r.x64)) d.querySelectorAll('[data-dl="x64"]').forEach((a) => { a.href = r.x64; });
    if (okUrl(r.arm)) d.querySelectorAll('[data-dl="arm64"]').forEach((a) => { a.href = r.arm; });
    if (okTag(r.tag)) d.querySelectorAll('[data-version]').forEach((s) => { s.textContent = r.tag.slice(1); });
  }

  function pick(json) {
    const assets = json && Array.isArray(json.assets) ? json.assets : [];
    const find = (re) => {
      const a = assets.find((x) => x && typeof x.name === 'string' && re.test(x.name));
      return a && okUrl(a.browser_download_url) ? a.browser_download_url : null;
    };
    return {
      tag: okTag(json && json.tag_name) ? json.tag_name : null,
      x64: find(/^Pixo-Setup-[\d.]+-x64\.exe$/),
      arm: find(/^Pixo-Setup-[\d.]+-arm64\.exe$/),
    };
  }

  let cached = null;
  try { cached = JSON.parse(sessionStorage.getItem(KEY) || 'null'); } catch (e) { cached = null; }
  if (cached && typeof cached === 'object') applyRelease(cached);
  else if (window.fetch) {
    fetch('https://api.github.com/repos/' + REPO + '/releases/latest', { credentials: 'omit', referrerPolicy: 'no-referrer' })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((json) => {
        const r = pick(json);
        applyRelease(r);
        try { sessionStorage.setItem(KEY, JSON.stringify(r)); } catch (e) { /* storage off: fine */ }
      })
      .catch(() => { /* keep the releases/latest links */ });
  }

  /* ---------- nav: a quiet bar once the page moves ---------- */
  const nav = d.querySelector('.nav');
  const onScroll = () => nav.classList.toggle('is-stuck', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- the notch: opens, walks through its pages, closes, again ---------- */
  const notch = $('notch');
  const chips = [...d.querySelectorAll('.chips [role=tab]')];
  const chipRow = d.querySelector('.chips');
  const caption = $('caption');
  const pgs = new Map([...d.querySelectorAll('.pg')].map((im) => [im.dataset.pg, im]));
  const order = chips.map((c) => c.dataset.pg);
  const says = {
    home: 'The song, Wi-Fi, Bluetooth, volume and brightness at a glance',
    music: 'The cover, the controls and the words in time with the song',
    weather: 'Now, the next hours and the week ahead',
    tools: 'A focus timer, snip, a colour picker and keep awake',
    askai: 'Ask anything, or tell it what to do on your PC',
    chat: 'A full chat that drops down from the top of your screen',
    calls: 'Mute, camera and leave for Discord, Teams, Zoom and Meet',
    toolbox: 'Drop a file. Shrink it, convert it, zip it, all on your PC',
    converter: 'Units and currencies, even offline',
  };
  const DWELL = 3200;
  chipRow.style.setProperty('--dwell', DWELL + 'ms');

  let cur = null, isOpen = false, auto = !reduce, timer = 0, visible = false, step = 0;

  function setCaption(name) {
    caption.classList.add('is-out');
    setTimeout(() => { caption.textContent = says[name] || ''; caption.classList.remove('is-out'); }, 180);
  }
  function show(name) {
    const from = order.indexOf(cur), to = order.indexOf(name);
    const dir = from < 0 ? 0 : to > from ? 1 : -1;
    pgs.forEach((im, key) => {
      if (key === name) {
        im.style.setProperty('--dx', (dir * 18) + 'px');
        void im.offsetWidth; // start from the side it comes from
        im.classList.add('on');
      } else if (im.classList.contains('on')) {
        im.style.setProperty('--dx', (-dir * 18) + 'px');
        im.classList.remove('on');
      }
    });
    notch.classList.toggle('is-tall', pgs.get(name).dataset.tall === '1');
    chips.forEach((c) => {
      const on = c.dataset.pg === name;
      c.setAttribute('aria-selected', String(on));
      c.tabIndex = on ? 0 : -1;
    });
    if (name !== cur) setCaption(name);
    cur = name;
  }
  function open(name) {
    isOpen = true;
    notch.classList.remove('is-closed');
    show(name);
  }
  function close() {
    isOpen = false;
    notch.classList.add('is-closed');
    notch.classList.remove('is-tall');
    chips.forEach((c) => c.setAttribute('aria-selected', 'false'));
  }

  // auto: home → … → converter, close for a breath, then from the top
  function tick() {
    clearTimeout(timer);
    if (!auto || !visible || d.hidden) return;
    if (step < order.length) {
      const name = order[step++];
      if (!isOpen) open(name); else show(name);
      // the bar under the chip restarts with each page
      chipRow.classList.remove('is-auto'); void chipRow.offsetWidth; chipRow.classList.add('is-auto');
      timer = setTimeout(tick, DWELL);
    } else {
      step = 0;
      close();
      timer = setTimeout(tick, 2200);
    }
  }
  function stopAuto() { auto = false; clearTimeout(timer); chipRow.classList.remove('is-auto'); }

  chips.forEach((c, i) => {
    c.addEventListener('click', () => { stopAuto(); open(c.dataset.pg); });
    c.addEventListener('keydown', (e) => {
      const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!k) return;
      e.preventDefault();
      const n = chips[(i + k + chips.length) % chips.length];
      n.focus(); stopAuto(); open(n.dataset.pg);
    });
  });
  chips.forEach((c, i) => { c.tabIndex = i === 0 ? 0 : -1; });

  if (reduce) open('home');
  else if (hasIO) {
    new IntersectionObserver((es) => {
      visible = es[0].isIntersecting;
      if (visible) timer = setTimeout(tick, isOpen || step ? 400 : 900);
      else clearTimeout(timer);
    }, { threshold: .3 }).observe(notch);
    d.addEventListener('visibilitychange', () => { if (d.hidden) clearTimeout(timer); else if (visible) timer = setTimeout(tick, 600); });
  } else open('home');

  /* ---------- reveal on scroll ---------- */
  const reveals = d.querySelectorAll('.reveal');
  if (reduce || !hasIO) reveals.forEach((el) => el.classList.add('in'));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -10% 0px' });
    reveals.forEach((el) => io.observe(el));
  }

  /* ---------- swap a picture smoothly (decoded first, so it never flashes) ---------- */
  const swap = (img, src, alt) => {
    if (img.getAttribute('src') === src) return;
    const next = new Image();
    next.src = src;
    img.classList.add('is-swapping');
    const done = () => { img.src = src; if (alt) img.alt = alt; requestAnimationFrame(() => img.classList.remove('is-swapping')); };
    (next.decode ? next.decode() : Promise.resolve()).then(() => setTimeout(done, 140), done);
  };

  /* ---------- themes: pick one, or watch them go by ---------- */
  const themeShot = $('theme-shot');
  const sws = [...d.querySelectorAll('.swatches [role=radio]')];
  let themeAuto = 0, chosen = false, themeOn = false;
  const setTheme = (btn) => {
    sws.forEach((b) => { const on = b === btn; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
    swap(themeShot, 'assets/shots/home-' + btn.dataset.theme + '.webp?v=4', 'The Home page in the ' + btn.textContent.trim() + ' theme');
  };
  const stopThemes = () => { clearInterval(themeAuto); themeAuto = 0; };
  const startThemes = () => {
    if (themeAuto || chosen || reduce || d.hidden || !themeOn) return;
    themeAuto = setInterval(() => {
      const i = sws.findIndex((b) => b.getAttribute('aria-checked') === 'true');
      setTheme(sws[(i + 1) % sws.length]);
    }, 2400);
  };
  sws.forEach((b, i) => {
    b.tabIndex = i === 0 ? 0 : -1;
    b.addEventListener('click', () => { chosen = true; stopThemes(); setTheme(b); });
    b.addEventListener('keydown', (e) => {
      const k = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!k) return;
      e.preventDefault();
      const n = sws[(i + k + sws.length) % sws.length];
      n.focus(); chosen = true; stopThemes(); setTheme(n);
    });
  });
  if (themeShot && hasIO) {
    new IntersectionObserver((es) => { themeOn = es[0].isIntersecting; if (themeOn) startThemes(); else stopThemes(); }, { threshold: .5 }).observe(themeShot);
    d.addEventListener('visibilitychange', () => { if (d.hidden) stopThemes(); else startThemes(); });
    const warm = () => sws.forEach((b) => { const im = new Image(); im.src = 'assets/shots/home-' + b.dataset.theme + '.webp?v=4'; });
    if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 4000 }); else setTimeout(warm, 2500);
  }

  /* ---------- settings tabs ---------- */
  const winShot = $('win-shot');
  const tabs = [...d.querySelectorAll('.tabs [role=tab]')];
  const alts = {
    general: 'General section: language, start with Windows, hide from screen sharing and more',
    appearance: 'Appearance section: font, text sharpness, and the closed notch as a notch, capsule or line',
    pages: 'Pages section: which pages show, and in what order',
    sounds: 'Sounds section: interface, face and typing sounds, how loud each is, and the sound set',
  };
  const setTab = (t) => {
    tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; });
    swap(winShot, 'assets/shots/settings-' + t.dataset.set + '.webp?v=4', "Pixo's Settings window, " + alts[t.dataset.set]);
  };
  tabs.forEach((t, i) => {
    t.tabIndex = i === 0 ? 0 : -1;
    t.addEventListener('click', () => setTab(t));
    t.addEventListener('keydown', (e) => {
      const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!k) return;
      e.preventDefault();
      const n = tabs[(i + k + tabs.length) % tabs.length];
      n.focus(); setTab(n);
    });
  });
})();
