(() => {
  'use strict';
  const d = document;
  const $ = (id) => d.getElementById(id);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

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

  /* ---------- hero: scroll opens the notch ---------- */
  const hero = $('hero');
  if (hero && !reduce) {
    let ticking = false;
    const update = () => {
      ticking = false;
      const r = hero.getBoundingClientRect();
      const span = Math.max(1, r.height - innerHeight);
      const p = Math.min(1, Math.max(0, -r.top / (span * .7)));
      hero.style.setProperty('--p', p.toFixed(4));
    };
    const ask = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    update();
  }

  /* ---------- reveal on scroll ---------- */
  const reveals = d.querySelectorAll('.reveal');
  if (reduce || !('IntersectionObserver' in window)) reveals.forEach((el) => el.classList.add('in'));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -12% 0px' });
    reveals.forEach((el) => io.observe(el));
  }

  /* ---------- pages: the step in the middle of the screen picks the picture ---------- */
  const steps = [...d.querySelectorAll('.step')];
  const shots = [...d.querySelectorAll('.shot')];
  const show = (name) => {
    steps.forEach((s) => s.classList.toggle('is-on', s.dataset.shot === name));
    shots.forEach((s) => s.classList.toggle('is-on', s.dataset.shot === name));
  };
  if (steps.length && 'IntersectionObserver' in window) {
    const so = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) show(e.target.dataset.shot); }),
      { rootMargin: '-45% 0px -45% 0px' });
    steps.forEach((s) => so.observe(s));
  }

  /* ---------- swap a picture smoothly (decoded first, so it never flashes) ---------- */
  const swap = (img, src, alt) => {
    if (img.getAttribute('src') === src) return;
    const next = new Image();
    next.src = src;
    img.classList.add('is-swapping');
    const done = () => { img.src = src; if (alt) img.alt = alt; requestAnimationFrame(() => img.classList.remove('is-swapping')); };
    (next.decode ? next.decode() : Promise.resolve()).then(() => setTimeout(done, 120), done);
  };

  /* ---------- themes: click a look, or watch them go by ---------- */
  const themeShot = $('theme-shot');
  const sws = [...d.querySelectorAll('.sw')];
  let auto = null, chosen = false, themeOn = false;
  const setTheme = (btn) => {
    sws.forEach((b) => b.setAttribute('aria-checked', String(b === btn)));
    swap(themeShot, 'assets/shots/home-' + btn.dataset.theme + '.webp', 'The Home page in the ' + btn.textContent.trim() + ' theme');
  };
  sws.forEach((b, i) => {
    b.addEventListener('click', () => { chosen = true; stopAuto(); setTheme(b); });
    b.addEventListener('keydown', (e) => {
      const k = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!k) return;
      e.preventDefault();
      const n = sws[(i + k + sws.length) % sws.length];
      n.focus(); chosen = true; stopAuto(); setTheme(n);
    });
  });
  sws.forEach((b) => { b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1; });
  const observer = new MutationObserver(() => sws.forEach((b) => { b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1; }));
  sws.forEach((b) => observer.observe(b, { attributes: true, attributeFilter: ['aria-checked'] }));
  function stopAuto() { if (auto) { clearInterval(auto); auto = null; } }
  function startAuto() {
    if (auto || chosen || reduce || d.hidden || !themeOn) return;
    auto = setInterval(() => {
      const i = sws.findIndex((b) => b.getAttribute('aria-checked') === 'true');
      setTheme(sws[(i + 1) % sws.length]);
    }, 2600);
  }
  if (themeShot && 'IntersectionObserver' in window) {
    new IntersectionObserver((es) => { themeOn = es[0].isIntersecting; if (themeOn) startAuto(); else stopAuto(); }, { threshold: .4 }).observe(themeShot);
    d.addEventListener('visibilitychange', () => { if (d.hidden) stopAuto(); else startAuto(); });
    // the next pictures, fetched while idle so the swaps are instant
    const warm = () => sws.forEach((b) => { const im = new Image(); im.src = 'assets/shots/home-' + b.dataset.theme + '.webp'; });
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
    swap(winShot, 'assets/shots/settings-' + t.dataset.set + '.webp', "Pixo's Settings window, " + alts[t.dataset.set]);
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
