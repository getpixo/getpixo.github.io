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

  /* ---------- a highlight that slides to the picked button ---------- */
  function slideTo(row, btn) {
    const ind = row && row.querySelector('.ind');
    if (!ind || !btn) { if (ind) ind.classList.remove('on'); return; }
    ind.style.setProperty('--x', btn.offsetLeft + 'px');
    ind.style.setProperty('--w', btn.offsetWidth + 'px');
    ind.classList.add('on');
    // a row that scrolls (phones): bring the button into view, without moving the page
    if (row.scrollWidth > row.clientWidth) row.scrollTo({ left: btn.offsetLeft - (row.clientWidth - btn.offsetWidth) / 2, behavior: reduce ? 'auto' : 'smooth' });
  }

  /* ---------- the notch: resting, then open, page after page, then resting again ---------- */
  const notch = $('notch');
  const chips = [...d.querySelectorAll('.chips [role=tab]')];
  const chipRow = d.querySelector('.chips');
  const caption = $('caption');
  const pgs = new Map([...d.querySelectorAll('.pg')].map((im) => [im.dataset.pg, im]));
  const order = chips.map((c) => c.dataset.pg);
  const says = {
    idle: 'Closed, it keeps to the time, the date and a little face',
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
  const DWELL = 3200, REST = 2600;
  let cur = null, auto = !reduce, timer = 0, visible = false, step = 0;

  function setCaption(name) {
    caption.classList.add('is-out');
    setTimeout(() => { caption.textContent = says[name] || ''; caption.classList.remove('is-out'); }, 180);
  }
  function select(name) {
    if (name === 'idle') {
      notch.classList.add('is-closed');
      notch.classList.remove('is-tall');
    } else {
      const from = order.indexOf(cur), to = order.indexOf(name);
      const dir = cur === null || cur === 'idle' ? 0 : to > from ? 1 : -1;
      pgs.forEach((im, key) => {
        if (key === name) {
          im.style.setProperty('--dx', (dir * 18) + 'px');
          void im.offsetWidth; // it comes in from the side it's on
          im.classList.add('on');
        } else if (im.classList.contains('on')) {
          im.style.setProperty('--dx', (-dir * 18) + 'px');
          im.classList.remove('on');
        }
      });
      notch.classList.toggle('is-tall', pgs.get(name).dataset.tall === '1');
      notch.classList.remove('is-closed');
    }
    chips.forEach((c) => {
      const on = c.dataset.pg === name;
      c.setAttribute('aria-selected', String(on));
      c.tabIndex = on ? 0 : -1;
    });
    slideTo(chipRow, chips.find((c) => c.dataset.pg === name));
    if (name !== cur) setCaption(name);
    cur = name;
  }

  function tick() {
    clearTimeout(timer);
    if (!auto || !visible || d.hidden) return;
    const name = order[step];
    step = (step + 1) % order.length;
    select(name);
    const wait = name === 'idle' ? REST : DWELL;
    chipRow.style.setProperty('--dwell', wait + 'ms');
    chipRow.classList.remove('is-auto'); void chipRow.offsetWidth; chipRow.classList.add('is-auto'); // the bar under the chip starts over
    timer = setTimeout(tick, wait);
  }
  function stopAuto() { auto = false; clearTimeout(timer); chipRow.classList.remove('is-auto'); }

  chips.forEach((c, i) => {
    c.tabIndex = i === 0 ? 0 : -1;
    c.addEventListener('click', () => { stopAuto(); select(c.dataset.pg); });
    c.addEventListener('keydown', (e) => {
      const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!k) return;
      e.preventDefault();
      const n = chips[(i + k + chips.length) % chips.length];
      n.focus(); stopAuto(); select(n.dataset.pg);
    });
  });

  if (reduce || !hasIO) select('home');
  else {
    select('idle');
    step = 1;
    new IntersectionObserver((es) => {
      const was = visible;
      visible = es[0].isIntersecting;
      if (visible === was) return; // (one loop only: the observer can call again without a change)
      clearTimeout(timer);
      if (visible) timer = setTimeout(tick, cur === 'idle' ? 2400 : 600);
    }, { threshold: .3 }).observe(notch);
    d.addEventListener('visibilitychange', () => { clearTimeout(timer); if (!d.hidden && visible) timer = setTimeout(tick, 600); });
  }

  /* ---------- reveal on scroll ---------- */
  const reveals = d.querySelectorAll('.reveal');
  if (reduce || !hasIO) reveals.forEach((el) => el.classList.add('in'));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -10% 0px' });
    reveals.forEach((el) => io.observe(el));
  }

  /* ---------- crossfade: the new picture settles over the old one ---------- */
  function fadeTo(stage, next) {
    const now = stage.querySelector('img.on');
    if (!next || next === now) return;
    stage.querySelectorAll('img.was').forEach((x) => x.classList.remove('was'));
    const go = () => {
      if (now) { now.classList.remove('on'); now.classList.add('was'); setTimeout(() => now.classList.remove('was'), 560); }
      next.classList.add('on');
    };
    if (next.complete && next.naturalWidth) go();
    else (next.decode ? next.decode() : Promise.resolve()).then(go, go);
  }

  /* ---------- themes: pick one, or watch them go by ---------- */
  const themeStage = $('theme-stage');
  const sws = [...d.querySelectorAll('.swatches [role=radio]')];
  let themeAuto = 0, chosen = false, themeOn = false;
  const setTheme = (btn) => {
    sws.forEach((b) => { const on = b === btn; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
    const spare = themeStage.querySelector('img:not(.on)');
    spare.src = 'assets/shots/theme-' + btn.dataset.theme + '.webp?v=6';
    spare.alt = 'The Home page in the ' + btn.textContent.trim() + ' theme';
    themeStage.querySelector('img.on').alt = '';
    fadeTo(themeStage, spare);
  };
  const stopThemes = () => { clearInterval(themeAuto); themeAuto = 0; };
  const startThemes = () => {
    if (themeAuto || chosen || reduce || d.hidden || !themeOn) return;
    themeAuto = setInterval(() => {
      const i = sws.findIndex((b) => b.getAttribute('aria-checked') === 'true');
      setTheme(sws[(i + 1) % sws.length]);
    }, 2600);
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
  if (themeStage && hasIO) {
    new IntersectionObserver((es) => { themeOn = es[0].isIntersecting; if (themeOn) startThemes(); else stopThemes(); }, { threshold: .5 }).observe(themeStage);
    d.addEventListener('visibilitychange', () => { if (d.hidden) stopThemes(); else startThemes(); });
    const warm = () => sws.forEach((b) => { const im = new Image(); im.src = 'assets/shots/theme-' + b.dataset.theme + '.webp?v=6'; });
    if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 4000 }); else setTimeout(warm, 2500);
  }

  /* ---------- settings: tabs over a stack of sections ---------- */
  const winStage = $('win-shot');
  const tabRow = d.querySelector('.tabs');
  const tabs = [...tabRow.querySelectorAll('[role=tab]')];
  const setTab = (t) => {
    tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; });
    slideTo(tabRow, t);
    fadeTo(winStage, winStage.querySelector('img[data-set="' + t.dataset.set + '"]'));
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
  slideTo(tabRow, tabs[0]);

  // the highlights follow when the layout changes (fonts arriving, a resize)
  const relayout = () => { slideTo(tabRow, tabs.find((x) => x.getAttribute('aria-selected') === 'true')); slideTo(chipRow, chips.find((x) => x.getAttribute('aria-selected') === 'true')); };
  addEventListener('resize', relayout);
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(relayout);
})();
