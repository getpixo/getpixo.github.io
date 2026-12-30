// Keep the embedded release usable when GitHub is offline or rate limited.
(() => {
  'use strict';
  const repo = 'Prism99-collab/Pixo';
  const releases = 'https://github.com/' + repo + '/releases';
  const api = 'https://api.github.com/repos/' + repo + '/releases/latest';
  const version = tag => /^v?\d{1,9}\.\d{1,9}\.\d{1,9}$/.test(tag) ? tag.replace(/^v/, '').split('.').map(Number) : null;
  function stable(data, current) {
    if (!data || data.draft !== false || data.prerelease !== false || !Array.isArray(data.assets)) return;
    const tag = data.tag_name;
    if (typeof tag !== 'string') return;
    const v = version(tag), base = version(current);
    if (!v || !base) return;
    const delta = v.map((n, i) => n - base[i]).find(n => n !== 0);
    if (delta < 0) return;
    const files = {};
    for (const arch of ['x64', 'arm64']) {
      const name = 'Pixo-Setup-' + v.join('.') + '-' + arch + '.exe';
      const url = releases + '/download/' + tag + '/' + name;
      const asset = data.assets.find(a => a && a.name === name && a.state === 'uploaded'
        && a.browser_download_url === url && Number.isSafeInteger(a.size) && a.size > 0);
      if (asset) files[arch] = {url, size: asset.size};
    }
    // Wait until both installers have finished uploading before advertising a release.
    if (!files.x64 || !files.arm64) return;
    return {files, tag:'v' + v.join('.'), newer:delta > 0, body:data.body};
  }

  const all = selector => document.querySelectorAll(selector);
  const auto = document.querySelector('[data-auto]');
  const sizes = document.querySelector('[data-size]');
  let current = document.querySelector('[data-version]').textContent;
  let arch = 'x64', latest, last = 0, loading = false;
  const defaults = {};
  for (const a of all('[data-dl]:not([data-auto])')) defaults[a.dataset.dl] = a.href;
  function apply() {
    auto.dataset.dl = arch;
    for (const a of all('[data-dl]')) {
      const target = a.dataset.dl;
      a.href = latest ? latest.files[target]?.url || releases + '/latest' : defaults[target];
      a.title = latest && !latest.files[target] ? 'Check available installers on GitHub' : 'Windows ' + target;
    }
    document.querySelector('#other').textContent = arch === 'arm64' ? 'x64 options' : 'ARM64 options';
    const file = latest?.files[arch];
    sizes.textContent = file ? (file.size / 1000000).toFixed(1) + ' MB' : latest ? 'GitHub' : arch === 'arm64' ? '7.3 MB' : '7.5 MB';
    if (!latest || !latest.newer || latest.tag === current) return;
    current = latest.tag;
    for (const el of all('[data-version]')) el.textContent = current;
    const installHint = document.querySelector('#revision-hint');
    if (installHint) installHint.hidden = true;
    const changes = document.querySelector('#changes');
    const notes = typeof latest.body === 'string' ? latest.body.slice(0, 5000).split(/\r?\n/)
      .map(line => line.trim()).filter(line => line && !/^(#|!|<|https:|\x60{3})/i.test(line))
      .map(line => line.replace(/^[-*]\s+/, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[*\x60]/g, ''))
      .filter(line => line.length > 15 && line.length < 320).slice(0, 3) : [];
    changes.replaceChildren();
    for (const line of notes.length ? notes : ['A new version is ready. Read the full changes on GitHub.']) {
      const p = document.createElement('p');
      p.textContent = line;
      changes.append(p);
    }
  }
  async function refresh() {
    if (document.hidden || loading || Date.now() - last < 15 * 60 * 1000) return;
    loading = true;
    last = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const r = await fetch(api, {signal:controller.signal, credentials:'omit', redirect:'error', cache:'no-cache'});
      if (!r.ok) return;
      const next = stable(await r.json(), current);
      if (next) { latest = next; apply(); }
    } catch {
      // Keep the last known good installer and notes.
    } finally {
      clearTimeout(timer);
      loading = false;
    }
  }
  const ua = navigator.userAgentData;
  if (ua?.platform === 'Windows' && ua.getHighEntropyValues) {
    ua.getHighEntropyValues(['architecture']).then(info => {
      if (info.architecture === 'arm' || info.architecture === 'arm64') { arch = 'arm64'; apply(); }
    }).catch(() => {});
  }
  refresh();
  setInterval(refresh, 15 * 60 * 1000);
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', refresh);
})();
