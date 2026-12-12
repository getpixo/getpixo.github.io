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
  const onScroll = () => {
    nav.classList.toggle('is-stuck', scrollY > 8);
    const distance = d.documentElement.scrollHeight - innerHeight;
    nav.style.setProperty('--read', Math.min(1, Math.max(0, scrollY / Math.max(1, distance))));
  };
  if ('ResizeObserver' in window) new ResizeObserver(onScroll).observe(d.body);
  if ('IntersectionObserver' in window && !reduce) {
    const reveal = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('enter');
        reveal.unobserve(entry.target);
      }
    });
    d.querySelectorAll('.looks-copy,.looks-art,.prefs .center,.win,.facts,#faq,.end').forEach((el) =>
      reveal.observe(el),
    );
  }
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

  const scene = d.querySelector('.scene');
  const laptop = d.querySelector('.laptop');
  const taskbar = d.querySelector('.taskbar');
  const screen = d.querySelector('.screen');
  const hint = screen.querySelector('.hint span');
  const rows = [
    'esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 ◯',
    '~ 1 2 3 4 5 6 7 8 9 0 - + ⌫',
    'tab Q W E R T Y U I O P [ ] |',
    "caps A S D F G H J K L ; ' enter",
    'shift Z X C V B N M , . / shift',
    'ctrl fn alt  alt ctrl ◀ ▲ ▼ ▶',
  ];
  for (const row of rows) {
    const line = d.createElement('div');
    for (const label of row.split(' ')) {
      const key = d.createElement('span');
      key.textContent = label;
      line.append(key);
    }
    scene.querySelector('.keys').append(line);
  }

  const launcher = $('launcher');
  const query = launcher.querySelector('input');
  const start = screen.querySelector('.start');
  const search = screen.querySelector('.search');
  const pinned = launcher.querySelector('.pinned');
  function toggleLauncher(open) {
    launcher.hidden = !open;
    start.setAttribute('aria-expanded', String(open));
    search.setAttribute('aria-expanded', String(open));
    if (open) {
      stop();
      query.value = '';
      filterPages();
      query.focus({ preventScroll: true });
    }
  }
  function filterPages() {
    const term = query.value.trim().toLowerCase();
    for (const item of pinned.children) {
      item.hidden = !(item.textContent + ' ' + says[item.dataset.page]).toLowerCase().includes(term);
    }
    launcher.querySelector('strong').textContent = term ? 'Results' : 'Pinned';
    launcher.querySelector('p').hidden = !!pinned.querySelector('button:not([hidden])');
  }
  for (const chip of chips) {
    const item = d.createElement('button');
    item.dataset.page = chip.dataset.pg;
    item.textContent = chip.textContent;
    pinned.append(item);
  }
  query.oninput = filterPages;
  query.onkeydown = (e) => {
    if (e.key === 'Enter') pinned.querySelector('button:not([hidden])')?.click();
  };
  start.onclick = () => toggleLauncher(launcher.hidden);
  search.onclick = () => toggleLauncher(true);
  d.addEventListener('pointerdown', (e) => {
    if (!launcher.hidden && !e.target.closest('#launcher,.start,.search')) toggleLauncher(false);
  });
  launcher.addEventListener('focusout', (e) => {
    if (e.relatedTarget && !launcher.contains(e.relatedTarget) && !e.relatedTarget.closest('.start,.search'))
      toggleLauncher(false);
  });
  for (const item of screen.querySelectorAll('button[data-page]')) {
    if (item.title) item.setAttribute('aria-label', item.title);
    item.onclick = () => {
      stop();
      if (launcher.contains(item)) start.focus({ preventScroll: true });
      show(order.indexOf(item.dataset.page));
    };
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
    hint.textContent = index ? 'Click to explore' : 'Hover to open';
    toggleLauncher(false);
    for (const shortcut of taskbar.querySelectorAll('button[data-page]:not(.tray)'))
      shortcut.setAttribute('aria-pressed', String(shortcut.dataset.page === name));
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
    scene.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth', block: 'center' });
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

  const close = () => {
    stop();
    show(0);
  };
  scene.addEventListener('keydown', (event) => {
    if (!launcher.hidden) {
      if (event.key === 'Escape') {
        toggleLauncher(false);
        start.focus({ preventScroll: true });
      }
      return;
    }
    if (event.key === 'Escape') close();
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      stop();
      show((current + order.length + (event.key === 'ArrowLeft' ? -1 : 1)) % order.length);
    }
  });
  notch.addEventListener('pointerenter', (event) => {
    if (launcher.hidden && !timer && !current && event.pointerType === 'mouse') show(1);
  });

  // Damped, frame-rate independent tilt. Sleep once the model settles.
  let pitch = -1,
    yaw = 0,
    targetPitch = pitch,
    targetYaw = yaw,
    frame = 0,
    previous = 0;
  function render(time) {
    const ease = 1 - Math.exp(-Math.min(50, time - previous) / 95);
    previous = time;
    pitch += (targetPitch - pitch) * ease;
    yaw += (targetYaw - yaw) * ease;
    laptop.style.transform = 'rotateX(' + pitch + 'deg) rotateY(' + yaw + 'deg)';
    laptop.style.setProperty('--gleam', 28 + yaw * 2.6 + '%');
    frame =
      Math.abs(pitch - targetPitch) + Math.abs(yaw - targetYaw) > 0.015 ? requestAnimationFrame(render) : 0;
  }
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  function tilt(x, y) {
    if (motion.matches) return;
    targetPitch = x;
    targetYaw = y;
    if (!frame) {
      previous = performance.now();
      frame = requestAnimationFrame(render);
    }
  }
  motion.onchange = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    laptop.style.transform = '';
  };
  let drag = null;
  scene.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || e.target.closest('button,.taskbar,#launcher')) return;
    drag = { x: e.clientX, y: e.clientY, moved: false };
    scene.setPointerCapture(e.pointerId);
  };
  scene.onpointermove = (e) => {
    if (!e.isPrimary) return;
    const rect = scene.getBoundingClientRect();
    if (drag) {
      const dx = (e.clientX - drag.x) / rect.width,
        dy = (e.clientY - drag.y) / rect.height;
      drag.moved ||= Math.abs(dx) + Math.abs(dy) > 0.015;
      tilt(Math.max(-8, Math.min(3, -1 - dy * 18)), Math.max(-18, Math.min(18, dx * 42)));
    } else if (e.pointerType === 'mouse' && !motion.matches) {
      const x = (e.clientX - rect.left) / rect.width - 0.5,
        y = (e.clientY - rect.top) / rect.height - 0.5;
      tilt(-1 - y * 3.5, x * 9);
    }
  };
  scene.onpointerup = (e) => {
    if (!drag || !e.isPrimary) return;
    if (!drag.moved) {
      close();
      notch.focus({ preventScroll: true });
    }
    drag = null;
    tilt(-1, 0);
  };
  scene.onlostpointercapture = () => {
    drag = null;
    tilt(-1, 0);
  };
  scene.onpointerleave = () => {
    if (!drag) tilt(-1, 0);
  };

  const theme = $('theme-stage').querySelector('img');
  controls(
    [...d.querySelectorAll('[data-theme]')],
    (button) => {
      theme.classList.remove('switched');
      theme.onload = () => theme.classList.add('switched');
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
