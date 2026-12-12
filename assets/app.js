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
    if (okUrl(r.x64))
      d.querySelectorAll('[data-dl="x64"]').forEach((a) => {
        a.href = r.x64;
      });
    if (okUrl(r.arm))
      d.querySelectorAll('[data-dl="arm64"]').forEach((a) => {
        a.href = r.arm;
      });
    if (okTag(r.tag))
      d.querySelectorAll('[data-version]').forEach((s) => {
        s.textContent = r.tag.slice(1);
      });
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
  try {
    cached = JSON.parse(sessionStorage.getItem(KEY) || 'null');
  } catch (e) {
    cached = null;
  }
  if (cached && typeof cached === 'object') applyRelease(cached);
  else if (window.fetch) {
    fetch('https://api.github.com/repos/' + REPO + '/releases/latest', {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((json) => {
        const r = pick(json);
        applyRelease(r);
        try {
          sessionStorage.setItem(KEY, JSON.stringify(r));
        } catch (e) {
          /* storage off: fine */
        }
      })
      .catch(() => {
        /* keep the releases/latest links */
      });
  }

  /* ---------- nav: a quiet bar once the page moves ---------- */
  const nav = d.querySelector('.nav');
  const onScroll = () => nav.classList.toggle('is-stuck', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const notch = $('notch');
  const chips = [...d.querySelectorAll('.chips [role=tab]')];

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

  const menu = d.querySelector('.menu');
  const closeMenu = () => menu.setAttribute('aria-expanded', 'false');
  menu.onclick = () =>
    menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
  d.addEventListener('click', (event) => {
    if (!menu.contains(event.target)) closeMenu();
  });
  d.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
      closeMenu();
      menu.focus();
    }
  });

  function controls(buttons, change, attribute = 'aria-selected') {
    function select(index) {
      buttons.forEach((button, i) => {
        button.setAttribute(attribute, String(index === i));
        button.tabIndex = index === i ? 0 : -1;
      });
      change(buttons[index], index);
    }
    buttons.forEach((button, i) => {
      button.onclick = () => select(i);
      button.onkeydown = (event) => {
        const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (!step) return;
        event.preventDefault();
        const next = (i + step + buttons.length) % buttons.length;
        select(next);
        buttons[next].focus();
      };
    });
    select(
      Math.max(
        0,
        buttons.findIndex((b) => b.getAttribute(attribute) === 'true'),
      ),
    );
    return select;
  }

  let current = 1;
  let timer;
  const tour = $('tour');
  const pause = $('pause');
  function stop() {
    clearInterval(timer);
    timer = null;
    pause.hidden = true;
    tour.querySelector('span').textContent = 'See it in action';
  }

  chips[1].setAttribute('aria-selected', 'true');
  const show = controls(chips, (button, index) => {
    current = index;
    const name = button.dataset.pg;
    notch.classList.toggle('is-closed', name === 'idle');
    notch.classList.toggle('is-tall', name === 'chat');
    pgs.forEach((image, key) => image.classList.toggle('on', key === name));
    caption.textContent = says[name];
  });
  const advance = () => show((current + 1) % order.length);
  notch.onclick = () => {
    stop();
    advance();
  };
  pause.onclick = () => {
    stop();
    notch.focus({ preventScroll: true });
  };
  d.querySelector('.chips').addEventListener('click', stop);
  d.querySelector('.chips').addEventListener('keydown', stop);
  tour.onclick = () => {
    if (timer) return stop();
    $('demo').scrollIntoView({ behavior: reduce ? 'instant' : 'smooth', block: 'center' });
    tour.querySelector('span').textContent = 'Pause demo';
    pause.hidden = false;
    show(0);
    timer = setInterval(() => {
      if (current === order.length - 1) {
        stop();
        show(1);
      } else advance();
    }, 3100);
  };
  d.addEventListener('visibilitychange', () => {
    if (d.hidden) stop();
  });

  const theme = $('theme-stage').querySelector('img');
  controls(
    [...d.querySelectorAll('[data-theme]')],
    (button) => {
      theme.src = 'assets/shots/theme-' + button.dataset.theme + '.webp?v=6';
      theme.alt = 'Pixo in the ' + button.textContent + ' theme';
    },
    'aria-checked',
  );
  controls([...d.querySelectorAll('.tabs button')], (button) => {
    $('win-shot')
      .querySelectorAll('img')
      .forEach((image) => {
        const on = image.dataset.set === button.dataset.set;
        image.classList.toggle('on', on);
        image.setAttribute('aria-hidden', String(!on));
      });
  });
})();
