(() => {
  'use strict';
  const d = document;
  const $ = (id) => d.getElementById(id);

  /* a release's notes ("- **Title.** words" lines) as rows; built node by node, never as HTML */
  function showNotes(text) {
    const box = $('changes');
    const plain = (s) =>
      s
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/\*\*|`/g, '')
        .trim();
    const rows = String(text || '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !/^\*\*Install/i.test(line) && !/^#/.test(line));
    box.textContent = rows.length ? '' : 'See the full release notes on GitHub.';
    rows.forEach((line) => {
      const p = d.createElement('p');
      const m = /^[-*]\s+\*\*(.+?)\*\*\s*(.*)$/.exec(line);
      if (m) {
        const b = d.createElement('strong');
        b.textContent = plain(m[1]).replace(/\.$/, '');
        p.append(b, plain(m[2]));
      } else p.textContent = plain(line.replace(/^[-*]\s+/, ''));
      box.append(p);
    });
  }

  // GitHub's latest published release is authoritative. Never pin a tab to a
  // sessionStorage snapshot: a new release can appear while this page is open.
  const releases = 'https://github.com/Prism99-collab/Pixo/releases';
  const endpoint = 'https://api.github.com/repos/Prism99-collab/Pixo/releases/latest';
  const downloads = d.querySelectorAll('[data-dl]');
  const versions = d.querySelectorAll('[data-version]');
  let checking = false;
  let lastCheck = 0;
  // The page ships with a verified release for visitors who cannot reach the API.
  // Keep the newest successful response across failed polls and stale caches.
  let displayed = { version: versions[0].textContent.slice(1), body: '' };
  showNotes(
    [
      'We revisited all 17 pages in Pixo. Here are a few places to start.',
      '- **Flow and Notes.** Leave yourself a project note or tick off items as you edit your checklist.',
      '- **Weather.** Check next week’s forecast by the hour.',
      '- **Hardware.** CPU and memory readings keep moving during slower network checks.',
      '- **Eight refreshed themes.** New colors, controls and motion, with Neon just as you remember it.',
      '- **Updates.** You can now find and verify the previous stable installer in Settings.',
    ].join('\n'),
  );

  function applyRelease(release) {
    const tag = release?.tag_name;
    if (release?.draft || release?.prerelease || typeof tag !== 'string' || !/^v?\d+\.\d+\.\d+$/.test(tag)) {
      throw new Error('Expected a published Pixo release');
    }
    const version = tag.replace(/^v/, '');
    const previous = displayed.version.split('.').map(Number);
    const difference = version.split('.').map((part, i) => Number(part) - previous[i]);
    if ((difference.find((part) => part !== 0) || 0) < 0) return;
    const assets = Array.isArray(release.assets) ? release.assets : [];
    for (const link of downloads) {
      const name = 'Pixo-Setup-' + version + '-' + link.dataset.dl + '.exe';
      const url = releases + '/download/' + tag + '/' + name;
      const available = assets.some((asset) => asset?.name === name && asset.browser_download_url === url);
      // An installer can still be uploading. Never mix builds from different releases.
      link.href = available ? url : releases + '/latest';
    }
    const body = typeof release.body === 'string' ? release.body : '';
    if (displayed.version !== version || (body && displayed.body !== body)) {
      for (const label of versions) label.textContent = 'v' + version;
      showNotes(body);
      displayed = { version, body };
    }
  }

  async function refreshRelease() {
    if (checking || !window.fetch) return;
    checking = true;
    lastCheck = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(endpoint, {
        cache: 'no-store',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: controller.signal,
      });
      if (!response.ok) throw new Error('Release lookup failed');
      applyRelease(await response.json());
    } catch {
      // Leave the verified version, notes and installer links in place.
    } finally {
      clearTimeout(timeout);
      checking = false;
    }
  }

  function recheckIfDue() {
    if (!d.hidden && Date.now() - lastCheck >= 60000) refreshRelease();
  }
  refreshRelease();
  setInterval(() => {
    if (!d.hidden) refreshRelease();
  }, 5 * 60000);
  d.addEventListener('visibilitychange', recheckIfDue);
  addEventListener('pageshow', recheckIfDue);
  addEventListener('focus', recheckIfDue);
  addEventListener('online', refreshRelease);

  const nav = d.querySelector('.nav');
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const sections = links.map((a) => $(a.hash.slice(1)));
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const notes = $('notes');
  const badge = d.querySelector('.release');
  badge.onclick = (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || !notes.showModal) return;
    event.preventDefault();
    recheckIfDue();
    notes.showModal();
    notes.scrollTop = 0;
  };
  notes.querySelector('button').onclick = () => notes.close();
  notes.onclick = (event) => {
    if (event.target === notes) notes.close();
  };

  // Each animation follows viewport travel in either direction.
  // Measure stable parents, and leave every interactive hit area in place.
  const tracks = [];
  function track(anchor, target, from, start = 1, end = 0.55) {
    const el = d.querySelector(target);
    const effect = el.animate([from, { transform: 'none', opacity: 1 }], { duration: 1000, fill: 'both' });
    effect.pause();
    tracks.push({ anchor: d.querySelector(anchor), effect, start, end });
  }
  function buildMotion() {
    for (const t of tracks) t.effect.cancel();
    tracks.length = 0;
    if (motion.matches || !Element.prototype.animate) return;
    track('.highlights', '#h-new', { transform: 'translateY(32px)', opacity: 0.2 });
    for (const side of ['first', 'last']) {
      const target = '.story:' + side + '-child';
      track(target, target + ' .detail', { transform: 'translateY(45px) scale(.96)', opacity: 0.3 });
    }
    track('#themes', '.looks-copy h2', { transform: 'translateX(-12%) rotate(-3deg)', opacity: 0.1 });
    track('#themes', '.looks-copy .sub', { transform: 'translateX(-12%)', opacity: 0.15 }, 0.92, 0.45);
    track(
      '#themes',
      '.looks-art',
      { transform: 'perspective(1100px) translateY(70px) rotateY(-12deg) scale(.92)', opacity: 0.24 },
      1,
      0.38,
    );
    track('#settings', '#h-settings', { transform: 'translateY(50px) scale(.78)', opacity: 0.12 });
    track(
      '.win',
      '#win-shot',
      { transform: 'perspective(1350px) rotateX(14deg) translateY(45px) scale(.95)', opacity: 0.25 },
      0.94,
      0.14,
    );
    d.querySelectorAll('.facts li').forEach((el, i) =>
      track(
        '.facts',
        '.facts li:nth-child(' + (i + 1) + ')',
        { transform: 'translateY(65px)', opacity: 0.1 },
        1 - i * 0.06,
        0.68 - i * 0.06,
      ),
    );
    track('#faq', '#faq h2', { transform: 'translateY(48px) scale(.83)', opacity: 0.15 });
    d.querySelectorAll('#faq details').forEach((row, i) =>
      track(
        '#faq details:nth-of-type(' + (i + 1) + ')',
        '#faq details:nth-of-type(' + (i + 1) + ') summary span',
        { transform: 'translateX(32px)', opacity: 0.15 },
        1,
        0.74,
      ),
    );
    track('#download', '.end-notch', { transform: 'translateY(44px) scale(.42)', opacity: 0.2 }, 1, 0.76);
    track('#download', '#h-end', { transform: 'translateY(55px) scale(.8)', opacity: 0.16 }, 0.96, 0.64);
  }
  let pending = 0;
  const clamp = (n) => Math.max(0, Math.min(1, n));
  function updateView() {
    pending = 0;
    const vh = innerHeight;
    const tops = sections.map((section) => section.getBoundingClientRect().top);
    const remaining = Math.max(0, d.documentElement.scrollHeight - vh - scrollY);
    const progress = tracks.map(({ anchor, start, end }) => {
      const top = Math.min(anchor.getBoundingClientRect().top, remaining + end * vh);
      const p = clamp((start - top / vh) / (start - end));
      return 1000 * p * p * (3 - 2 * p);
    });
    const distance = d.documentElement.scrollHeight - vh;
    let active = -1;
    tops.forEach((top, i) => {
      if (top <= Math.max(100, vh * 0.32)) active = i;
    });
    links.forEach((link, i) => {
      if (i === active) {
        if (!link.hasAttribute('aria-current')) link.setAttribute('aria-current', 'location');
      } else link.removeAttribute('aria-current');
    });
    nav.classList.toggle('is-stuck', scrollY > 8);
    nav.style.setProperty('--read', clamp(scrollY / Math.max(1, distance)));
    tracks.forEach(({ effect }, i) => {
      // Let the browser rasterize settled text and screenshots at native resolution.
      if (progress[i] >= 1000) {
        if (effect.currentTime !== null) effect.cancel();
      } else if (effect.currentTime !== progress[i]) {
        effect.currentTime = progress[i];
      }
    });
    if (!motion.matches) {
      const open = Math.sin(Math.PI * clamp(scrollY / (vh * 0.55))) * clamp(tops[0] / 200);
      d.querySelector('.frame').style.setProperty('--hinge', open > 0 ? 'x ' + open * 7 + 'deg' : 'none');
      d.querySelector('.hero').style.setProperty('--drift', Math.min(140, scrollY * 0.22) + 'px');
    }
  }
  function queueView() {
    if (!pending) pending = requestAnimationFrame(updateView);
  }
  buildMotion();
  motion.addEventListener('change', () => {
    buildMotion();
    queueView();
  });
  addEventListener('scroll', queueView, { passive: true });
  addEventListener('resize', queueView);
  if ('ResizeObserver' in window) new ResizeObserver(queueView).observe(d.body);
  queueView();

  const notch = $('notch');
  const chips = [...d.querySelectorAll('.chips [role=tab]')];

  const caption = $('caption');
  const pgs = new Map([...d.querySelectorAll('.pg')].map((im) => [im.dataset.pg, im]));
  const order = chips.map((c) => c.dataset.pg);
  const says = {
    idle: 'Keep an eye on your focus timer with the notch closed.',
    projects: 'Reopen a project and see the note you left for yourself.',
    notes: 'Check off a list without leaving your current window.',
    hardware: 'See CPU, memory and network activity as it changes.',
    week: 'Pick a day next week to see the forecast by the hour.',
    home: 'Control playback, Wi-Fi, Bluetooth, volume and brightness.',
    music: 'Skip tracks, scrub through a song or adjust the volume.',
    weather: 'Check the temperature now and see the next seven days.',
    tools: 'Start a focus timer, take a snip or pick a color.',
    colors: 'Pick an accent, adjust the glow, or try a preset palette.',
    chat: 'Continue a conversation or start a new one in Ask AI.',
    calls: 'Check your microphone and headphones before a call.',
    toolbox: 'Drop a file. Shrink it, convert it, zip it, all on your PC.',
    converter: 'Choose your units, type a value and copy the result.',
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
    if (e.key !== 'Enter' || e.isComposing) return;
    e.preventDefault();
    pinned.querySelector('button:not([hidden])')?.click();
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

  const strip = d.querySelector('.chips');
  const show = controls(chips, (button, index) => {
    const rect = button.getBoundingClientRect();
    const box = strip.getBoundingClientRect();
    if (rect.left < box.left || rect.right > box.right) {
      strip.scrollBy({
        left: rect.left - box.left - (box.width - rect.width) / 2,
        behavior: motion.matches ? 'instant' : 'smooth',
      });
    }
    current = index;
    const name = button.dataset.pg;
    notch.setAttribute('aria-label', button.textContent + '. Show next feature');
    notch.classList.toggle('is-closed', name === 'idle');
    pgs.forEach((image, key) => image.classList.toggle('on', key === name));
    caption.textContent = says[name];
    hint.textContent = index ? 'Click to explore' : 'Hover to open';
    toggleLauncher(false);
    for (const shortcut of taskbar.querySelectorAll('button[data-page]:not(.tray)'))
      shortcut.setAttribute('aria-pressed', String(shortcut.dataset.page === name));
  });
  const advance = () => show((current + 1) % order.length);
  $('back').onclick = () => {
    stop();
    show((current + order.length - 1) % order.length);
  };
  $('forward').onclick = () => {
    stop();
    advance();
  };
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
    scene.scrollIntoView({ behavior: motion.matches ? 'instant' : 'smooth', block: 'center' });
    tour.querySelector('span').textContent = 'Pause demo';
    pause.hidden = false;
    const highlights = ['idle', 'home', 'music', 'projects', 'notes', 'week', 'hardware', 'converter'];
    let step = 0;
    show(order.indexOf(highlights[step]));
    timer = setInterval(() => {
      if (++step === highlights.length) {
        stop();
        show(1);
      } else show(order.indexOf(highlights[step]));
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
  let pitch = 0,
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
    if (!frame && !targetPitch && !targetYaw) laptop.style.transform = '';
  }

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
      tilt(Math.max(-8, Math.min(3, -dy * 18)), Math.max(-18, Math.min(18, dx * 42)));
    } else if (e.pointerType === 'mouse' && !motion.matches) {
      const x = (e.clientX - rect.left) / rect.width - 0.5,
        y = (e.clientY - rect.top) / rect.height - 0.5;
      tilt(-y * 3.5, x * 9);
    }
  };
  scene.onpointerup = (e) => {
    if (!drag || !e.isPrimary) return;
    if (!drag.moved) {
      close();
      notch.focus({ preventScroll: true });
    }
    drag = null;
    tilt(0, 0);
  };
  scene.onlostpointercapture = () => {
    drag = null;
    tilt(0, 0);
  };
  scene.onpointerleave = () => {
    if (!drag) tilt(0, 0);
  };

  const finishes = {
    mono: 'A jet-black panel with white icons and an amber accent from the album cover.',
    original: 'Blue switches and fine, sweeping lines across a midnight blue panel.',
    minimal: 'Square controls, a charcoal background and small touches of green.',
    neon: 'Angular keys, pixel lettering and electric yellow against deep teal.',
    liquid: 'Frosted blue glass with a turquoise edge and light behind the controls.',
    crystal: 'Violet facets catch the light along the bottom of the notch.',
    abyss: 'Thin waves and tiny bubbles drift behind a row of dark, round controls.',
    g6: 'A pair of palm trees frames the pink sliders against a teal sky.',
    coffee: 'Caramel highlights, rounded lettering and a cup tucked in the corner.',
  };
  const themeUrl = (name) => 'assets/shots/theme-' + name + '.webp?v=20';
  const theme = $('theme-stage').querySelector('img');
  controls(
    [...d.querySelectorAll('[data-theme]')],
    (button) => {
      $('themes').dataset.finish = button.dataset.theme;
      $('h-themes').textContent = button.textContent;
      $('finish-description').textContent = finishes[button.dataset.theme];
      theme.classList.remove('switched');
      theme.onload = () => theme.classList.add('switched');
      theme.src = themeUrl(button.dataset.theme);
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
  for (const story of d.querySelectorAll('.story')) {
    const images = story.querySelectorAll('img');
    controls([...story.querySelectorAll('[data-view]')], (button, index) => {
      images.forEach((image, i) => image.classList.toggle('on', i === index));
      story.querySelector('.detail').setAttribute('aria-label', 'Enlarge ' + button.textContent);
    });
  }

  // Use the original app render outside the laptop's perspective transform.
  const viewer = $('viewer');
  const large = viewer.querySelector('img');
  const title = $('viewer-title');
  const galleries = {
    story: (trigger) => {
      const story = trigger.closest('.story');
      const images = story.querySelectorAll('img');
      return [...story.querySelectorAll('[data-view]')].map((button, i) => ({
        image: images[i],
        label: button.textContent,
        selected: button.getAttribute('aria-selected') === 'true',
      }));
    },
    demo: () =>
      chips.map((button) => ({
        image: button.dataset.pg === 'idle' ? notch.querySelector('.closed') : pgs.get(button.dataset.pg),
        label: button.textContent,
        selected: button.getAttribute('aria-selected') === 'true',
      })),
    themes: () =>
      [...d.querySelectorAll('[data-theme]')].map((button) => ({
        url: themeUrl(button.dataset.theme),
        label: button.textContent + ' theme',
        selected: button.getAttribute('aria-checked') === 'true',
      })),
    settings: () =>
      [...d.querySelectorAll('.tabs button')].map((button) => ({
        image: $('win-shot').querySelector('[data-set="' + button.dataset.set + '"]'),
        label: 'Settings · ' + button.textContent,
        selected: button.getAttribute('aria-selected') === 'true',
      })),
  };
  let gallery, position;
  function browse(step) {
    position = (position + step + gallery.length) % gallery.length;
    const item = gallery[position];
    title.textContent = item.label;
    large.alt = item.image?.alt || 'Pixo · ' + item.label;
    large.classList.remove('actual');
    large.setAttribute('aria-pressed', 'false');
    large.src = item.url || item.image.src;
    large.classList.toggle('compact', item.image?.classList.contains('closed') || false);
  }
  for (const button of d.querySelectorAll('[data-enlarge]')) {
    button.onclick = () => {
      stop();
      gallery = galleries[button.dataset.enlarge](button);
      position = gallery.findIndex((item) => item.selected);
      browse(0);
      viewer.showModal();
    };
  }
  $('previous-shot').onclick = () => browse(-1);
  $('next-shot').onclick = () => browse(1);
  $('close-shot').onclick = () => viewer.close();
  const zoom = large.parentElement;
  viewer.onclick = (e) => {
    if (e.target === viewer || e.target === zoom) viewer.close();
  };
  large.onclick = (e) => {
    const bounds = large.getBoundingClientRect();
    const x = e.detail ? (e.clientX - bounds.left) / bounds.width : 0.5;
    const y = e.detail ? (e.clientY - bounds.top) / bounds.height : 0.5;
    const enlarged = large.classList.toggle('actual');
    large.setAttribute('aria-pressed', String(enlarged));
    if (enlarged)
      zoom.scrollTo(
        x * large.clientWidth - zoom.clientWidth / 2,
        y * large.clientHeight - zoom.clientHeight / 2,
      );
  };
  large.onkeydown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      large.click();
    }
  };
  viewer.onkeydown = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      browse(e.key === 'ArrowRight' ? 1 : -1);
    }
  };
})();
