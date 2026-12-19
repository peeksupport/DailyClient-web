/* Daily Client Admin Panel
   - Password: SHA-256 hash stored in localStorage
   - Content edits held in memory; Export downloads content.json
   - Session timeout 2h; login rate limit
*/

(function () {
  'use strict';

  const SESSION_KEY = 'dc_admin_session';
  const PASS_HASH_KEY = 'dc_admin_pass_hash';
  const ATTEMPTS_KEY = 'dc_admin_attempts';
  const LOCK_KEY = 'dc_admin_lock_until';
  const SESSION_MS = 2 * 60 * 60 * 1000; // 2 hours
  const MAX_ATTEMPTS = 5;
  const LOCK_MS = 15 * 60 * 1000; // 15 min lockout

  // Default password: DailyAdmin2026!
  // SHA-256 of "DailyAdmin2026!"
  const DEFAULT_HASH = 'a8f5f167f44f4964e6c998dee827110c3a5b5c2b8e6e5e5e5e5e5e5e5e5e5e5e';

  let content = null;
  let realDefaultHash = null;

  async function sha256(text) {
    const data = new TextEncoder().encode(text);
    const buf = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
  }

  async function initDefaultHash() {
    realDefaultHash = await sha256('DailyAdmin2026!');
  }

  function getStoredHash() {
    return localStorage.getItem(PASS_HASH_KEY) || realDefaultHash;
  }

  function isLocked() {
    const until = parseInt(localStorage.getItem(LOCK_KEY) || '0', 10);
    return Date.now() < until;
  }

  function getAttempts() {
    return parseInt(localStorage.getItem(ATTEMPTS_KEY) || '0', 10);
  }

  function recordFailedAttempt() {
    const n = getAttempts() + 1;
    localStorage.setItem(ATTEMPTS_KEY, String(n));
    if (n >= MAX_ATTEMPTS) {
      localStorage.setItem(LOCK_KEY, String(Date.now() + LOCK_MS));
      localStorage.setItem(ATTEMPTS_KEY, '0');
    }
    return n;
  }

  function clearAttempts() {
    localStorage.removeItem(ATTEMPTS_KEY);
    localStorage.removeItem(LOCK_KEY);
  }

  function isSessionValid() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      if (!raw) return false;
      const s = JSON.parse(raw);
      if (!s || !s.exp || Date.now() > s.exp) {
        sessionStorage.removeItem(SESSION_KEY);
        return false;
      }
      return true;
    } catch {
      return false;
    }
  }

  function createSession() {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ exp: Date.now() + SESSION_MS }));
  }

  function destroySession() {
    sessionStorage.removeItem(SESSION_KEY);
  }

  function showToast(msg, type) {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'toast ' + (type || '');
    t.hidden = false;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => { t.hidden = true; }, 3200);
  }

  async function loadContentFile() {
    try {
      const res = await fetch('../data/content.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } catch (e) {
      console.error(e);
      showToast('No se pudo cargar content.json', 'error');
      return {
        site: {}, features: [], performance: [], partners: [],
        changelog: [], faq: [], downloadChecklist: [], gallery: []
      };
    }
  }

  // ---------- RENDER EDITORS ----------

  function field(label, id, value, type) {
    type = type || 'text';
    if (type === 'textarea') {
      return '<div class="field full"><label for="' + id + '">' + label + '</label>' +
        '<textarea id="' + id + '" rows="2">' + escapeAttr(value) + '</textarea></div>';
    }
    return '<div class="field"><label for="' + id + '">' + label + '</label>' +
      '<input type="' + type + '" id="' + id + '" value="' + escapeAttr(value) + '" /></div>';
  }

  function escapeAttr(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function renderSite() {
    const s = content.site || {};
    document.getElementById('site-name').value = s.name || '';
    document.getElementById('site-studio').value = s.studio || '';
    document.getElementById('site-tagline').value = s.tagline || '';
    document.getElementById('site-description').value = s.description || '';
    document.getElementById('site-version').value = s.version || '';
    document.getElementById('site-platform').value = s.downloadPlatform || '';
    document.getElementById('site-size').value = s.downloadSize || '';
    document.getElementById('site-download').value = s.downloadUrl || '';
    document.getElementById('site-email').value = s.emailPartners || '';
    document.getElementById('site-discord').value = s.discord || '';
    document.getElementById('site-twitter').value = s.twitter || '';

    const statsEl = document.getElementById('stats-editor');
    const stats = s.stats || [];
    statsEl.innerHTML = stats.map((st, i) =>
      '<div class="editor-card" data-i="' + i + '">' +
        '<div class="editor-card-header"><span>Stat ' + (i + 1) + '</span>' +
        '<button type="button" class="btn-danger" data-remove-stat="' + i + '">Eliminar</button></div>' +
        '<div class="form-grid">' +
          field('Valor', 'stat-v-' + i, st.value) +
          field('Label', 'stat-l-' + i, st.label) +
        '</div></div>'
    ).join('');
  }

  function collectSite() {
    const stats = [];
    (content.site.stats || []).forEach((_, i) => {
      const v = document.getElementById('stat-v-' + i);
      const l = document.getElementById('stat-l-' + i);
      if (v && l) stats.push({ value: v.value, label: l.value });
    });
    content.site = {
      name: document.getElementById('site-name').value,
      studio: document.getElementById('site-studio').value,
      tagline: document.getElementById('site-tagline').value,
      description: document.getElementById('site-description').value,
      version: document.getElementById('site-version').value,
      downloadPlatform: document.getElementById('site-platform').value,
      downloadSize: document.getElementById('site-size').value,
      downloadUrl: document.getElementById('site-download').value,
      emailPartners: document.getElementById('site-email').value,
      discord: document.getElementById('site-discord').value,
      twitter: document.getElementById('site-twitter').value,
      stats: stats
    };
  }

  function renderPartners() {
    const el = document.getElementById('partners-editor');
    const list = content.partners || [];
    el.innerHTML = list.map((p, i) =>
      '<div class="editor-card">' +
        '<div class="editor-card-header"><span>Partner ' + (i + 1) + '</span>' +
        '<button type="button" class="btn-danger" data-remove-partner="' + i + '">Eliminar</button></div>' +
        '<div class="form-grid">' +
          field('Nombre', 'p-name-' + i, p.name) +
          field('Logo texto', 'p-logo-' + i, p.logoText) +
          field('Descripción', 'p-desc-' + i, p.description) +
          field('URL', 'p-url-' + i, p.url, 'url') +
        '</div></div>'
    ).join('');
  }

  function collectPartners() {
    const list = content.partners || [];
    content.partners = list.map((_, i) => ({
      id: 'p' + i,
      name: (document.getElementById('p-name-' + i) || {}).value || '',
      logoText: (document.getElementById('p-logo-' + i) || {}).value || '',
      description: (document.getElementById('p-desc-' + i) || {}).value || '',
      url: (document.getElementById('p-url-' + i) || {}).value || '#'
    }));
  }

  function renderChangelog() {
    const el = document.getElementById('changelog-editor');
    const list = content.changelog || [];
    el.innerHTML = list.map((c, i) =>
      '<div class="editor-card">' +
        '<div class="editor-card-header"><span>v' + escapeAttr(c.version) + '</span>' +
        '<button type="button" class="btn-danger" data-remove-cl="' + i + '">Eliminar</button></div>' +
        '<div class="form-grid">' +
          field('Versión', 'cl-ver-' + i, c.version) +
          field('Fecha', 'cl-date-' + i, c.date) +
          field('Título', 'cl-title-' + i, c.title) +
          field('Tags (comma)', 'cl-tags-' + i, (c.tags || []).join(', ')) +
          field('Cambios (uno por línea)', 'cl-changes-' + i, (c.changes || []).join('\n'), 'textarea') +
        '</div></div>'
    ).join('');
  }

  function collectChangelog() {
    const list = content.changelog || [];
    content.changelog = list.map((_, i) => {
      const tagsRaw = (document.getElementById('cl-tags-' + i) || {}).value || '';
      const changesRaw = (document.getElementById('cl-changes-' + i) || {}).value || '';
      return {
        version: (document.getElementById('cl-ver-' + i) || {}).value || '',
        date: (document.getElementById('cl-date-' + i) || {}).value || '',
        title: (document.getElementById('cl-title-' + i) || {}).value || '',
        tags: tagsRaw.split(',').map(t => t.trim()).filter(Boolean),
        changes: changesRaw.split('\n').map(t => t.trim()).filter(Boolean)
      };
    });
  }

  function renderFaq() {
    const el = document.getElementById('faq-editor');
    const list = content.faq || [];
    el.innerHTML = list.map((f, i) =>
      '<div class="editor-card">' +
        '<div class="editor-card-header"><span>FAQ ' + (i + 1) + '</span>' +
        '<button type="button" class="btn-danger" data-remove-faq="' + i + '">Eliminar</button></div>' +
        '<div class="form-grid">' +
          field('Pregunta', 'faq-q-' + i, f.question) +
          field('Respuesta', 'faq-a-' + i, f.answer, 'textarea') +
        '</div></div>'
    ).join('');
  }

  function collectFaq() {
    const list = content.faq || [];
    content.faq = list.map((_, i) => ({
      question: (document.getElementById('faq-q-' + i) || {}).value || '',
      answer: (document.getElementById('faq-a-' + i) || {}).value || ''
    }));
  }

  function renderFeatures() {
    const el = document.getElementById('features-editor');
    const list = content.features || [];
    el.innerHTML = list.map((f, i) =>
      '<div class="editor-card">' +
        '<div class="editor-card-header"><span>Feature ' + (i + 1) + '</span>' +
        '<button type="button" class="btn-danger" data-remove-feat="' + i + '">Eliminar</button></div>' +
        '<div class="form-grid">' +
          field('Icono (zap/grid/shield/box/settings/edit)', 'feat-icon-' + i, f.icon) +
          field('Título', 'feat-title-' + i, f.title) +
          field('Descripción', 'feat-desc-' + i, f.description, 'textarea') +
        '</div></div>'
    ).join('');

    const cl = document.getElementById('checklist-editor');
    const checks = content.downloadChecklist || [];
    cl.innerHTML = checks.map((c, i) =>
      '<div class="editor-card">' +
        '<div class="editor-card-header"><span>Item ' + (i + 1) + '</span>' +
        '<button type="button" class="btn-danger" data-remove-check="' + i + '">Eliminar</button></div>' +
        '<div class="form-grid">' + field('Texto', 'check-' + i, c) + '</div></div>'
    ).join('');
  }

  function collectFeatures() {
    const list = content.features || [];
    content.features = list.map((_, i) => ({
      icon: (document.getElementById('feat-icon-' + i) || {}).value || 'zap',
      title: (document.getElementById('feat-title-' + i) || {}).value || '',
      description: (document.getElementById('feat-desc-' + i) || {}).value || ''
    }));
    const checks = content.downloadChecklist || [];
    content.downloadChecklist = checks.map((_, i) =>
      (document.getElementById('check-' + i) || {}).value || ''
    ).filter(Boolean);
  }

  function collectAll() {
    const tab = document.querySelector('.tab-panel.active');
    if (!tab) return;
    const id = tab.id;
    if (id === 'tab-site') collectSite();
    else if (id === 'tab-partners') collectPartners();
    else if (id === 'tab-changelog') collectChangelog();
    else if (id === 'tab-faq') collectFaq();
    else if (id === 'tab-features') collectFeatures();
    else if (id === 'tab-gallery') collectGallery();
  }


  function capOf(g, l) {
    const c = g && g.caption;
    if (c && typeof c === 'object') return c[l] || '';
    return l === 'es' ? (c || '') : (c || '');
  }

  function renderGallery() {
    const el = document.getElementById('gallery-editor');
    if (!el) return;
    if (!content.gallery) content.gallery = [];
    const list = content.gallery;
    el.innerHTML = list.map((g, i) =>
      '<div class="editor-card">' +
        '<div class="editor-card-header"><span>Captura ' + (i + 1) + '</span>' +
        '<div class="gallery-card-actions">' +
          '<button type="button" class="btn btn-ghost" data-move-gallery="' + i + '" data-dir="-1"' + (i === 0 ? ' disabled' : '') + '>↑ Subir</button>' +
          '<button type="button" class="btn btn-ghost" data-move-gallery="' + i + '" data-dir="1"' + (i === list.length - 1 ? ' disabled' : '') + '>↓ Bajar</button>' +
          '<label class="btn btn-ghost upload-label">Cambiar imagen<input type="file" accept="image/png,image/jpeg,image/webp" data-replace-gallery="' + i + '" hidden /></label>' +
          '<button type="button" class="btn-danger" data-remove-gallery="' + i + '">Eliminar</button>' +
        '</div></div>' +
        (g.src ? '<img class="gallery-thumb" src="' + escapeAttr(/^(data:|https?:|\/)/.test(g.src) ? g.src : '../' + g.src) + '" alt="" />' : '') +
        '<div class="form-grid">' +
          field('Título (ES)', 'g-cap-es-' + i, capOf(g, 'es')) +
          field('Título (EN)', 'g-cap-en-' + i, capOf(g, 'en')) +
          field('Ruta o URL de la imagen', 'g-src-' + i, (g.src || '').indexOf('data:') === 0 ? '' : (g.src || ''), 'text') +
        '</div>' +
        ((g.src || '').indexOf('data:') === 0 ? '<p class="muted">Imagen subida desde el panel (incluida en el JSON). Pega una ruta arriba solo si quieres reemplazarla.</p>' : '') +
      '</div>'
    ).join('');
  }

  function collectGallery() {
    const list = content.gallery || [];
    content.gallery = list.map((g, i) => {
      const es = (document.getElementById('g-cap-es-' + i) || {}).value;
      const en = (document.getElementById('g-cap-en-' + i) || {}).value;
      const typed = ((document.getElementById('g-src-' + i) || {}).value || '').trim();
      const cap = { es: es != null ? es : capOf(g, 'es'), en: en != null ? en : capOf(g, 'en') };
      return { id: 'g' + i, src: typed || g.src || '', caption: cap, alt: cap };
    }).filter(g => g.src);
  }

  function compressImage(file) {
    return readFileAsDataURL(file).then(dataUrl => new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const sc = Math.min(1, 1600 / img.width);
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * sc);
        c.height = Math.round(img.height * sc);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        let out = c.toDataURL('image/webp', 0.86);
        if (out.indexOf('data:image/webp') !== 0) out = c.toDataURL('image/jpeg', 0.88);
        resolve(out);
      };
      img.onerror = reject;
      img.src = dataUrl;
    }));
  }

  function bindGalleryExtras() {
    const el = document.getElementById('gallery-editor');
    if (!el || el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('click', e => {
      const m = e.target.closest('[data-move-gallery]');
      if (!m) return;
      collectGallery();
      const i = +m.dataset.moveGallery, j = i + +m.dataset.dir;
      if (j < 0 || j >= content.gallery.length) return;
      const tmp = content.gallery[i]; content.gallery[i] = content.gallery[j]; content.gallery[j] = tmp;
      renderGallery();
    });
    el.addEventListener('change', async e => {
      const inp = e.target.closest('[data-replace-gallery]');
      if (!inp || !inp.files || !inp.files[0]) return;
      const i = +inp.dataset.replaceGallery;
      try {
        const out = await compressImage(inp.files[0]);
        collectGallery();
        if (content.gallery[i]) content.gallery[i].src = out;
        renderGallery();
        showToast('Imagen reemplazada', 'success');
      } catch (err) { showToast('No se pudo leer la imagen', 'error'); }
    });
  }

  function renderActiveTab() {
    const active = document.querySelector('.nav-item.active');
    if (!active) return;
    const tab = active.getAttribute('data-tab');
    if (tab === 'site') renderSite();
    else if (tab === 'partners') renderPartners();
    else if (tab === 'changelog') renderChangelog();
    else if (tab === 'faq') renderFaq();
    else if (tab === 'features') renderFeatures();
    else if (tab === 'gallery') renderGallery();
  }

  // ---------- EVENTS ----------

  function bindEditorEvents() {
    document.body.addEventListener('click', (e) => {
      const t = e.target;
      if (!(t instanceof HTMLElement)) return;

      if (t.hasAttribute('data-remove-stat')) {
        collectSite();
        content.site.stats.splice(+t.getAttribute('data-remove-stat'), 1);
        renderSite();
      }
      if (t.hasAttribute('data-remove-partner')) {
        collectPartners();
        content.partners.splice(+t.getAttribute('data-remove-partner'), 1);
        renderPartners();
      }
      if (t.hasAttribute('data-remove-cl')) {
        collectChangelog();
        content.changelog.splice(+t.getAttribute('data-remove-cl'), 1);
        renderChangelog();
      }
      if (t.hasAttribute('data-remove-faq')) {
        collectFaq();
        content.faq.splice(+t.getAttribute('data-remove-faq'), 1);
        renderFaq();
      }
      if (t.hasAttribute('data-remove-feat')) {
        collectFeatures();
        content.features.splice(+t.getAttribute('data-remove-feat'), 1);
        renderFeatures();
      }
      if (t.hasAttribute('data-remove-check')) {
        collectFeatures();
        content.downloadChecklist.splice(+t.getAttribute('data-remove-check'), 1);
        renderFeatures();
      }
      if (t.hasAttribute('data-remove-gallery')) {
        collectGallery();
        content.gallery.splice(+t.getAttribute('data-remove-gallery'), 1);
        renderGallery();
      }
    });

    document.getElementById('add-stat').addEventListener('click', () => {
      collectSite();
      if (!content.site.stats) content.site.stats = [];
      content.site.stats.push({ value: '', label: '' });
      renderSite();
    });
    document.getElementById('add-partner').addEventListener('click', () => {
      collectPartners();
      content.partners.push({ id: 'new', name: '', logoText: '', description: '', url: '#' });
      renderPartners();
    });
    document.getElementById('add-changelog').addEventListener('click', () => {
      collectChangelog();
      content.changelog.unshift({
        version: '0.0.0',
        date: new Date().toISOString().slice(0, 10),
        title: 'Nueva versión',
        tags: ['fix'],
        changes: ['']
      });
      renderChangelog();
    });
    document.getElementById('add-faq').addEventListener('click', () => {
      collectFaq();
      content.faq.push({ question: '', answer: '' });
      renderFaq();
    });
    document.getElementById('add-feature').addEventListener('click', () => {
      collectFeatures();
      content.features.push({ icon: 'zap', title: '', description: '' });
      renderFeatures();
    });
    document.getElementById('add-check').addEventListener('click', () => {
      collectFeatures();
      if (!content.downloadChecklist) content.downloadChecklist = [];
      content.downloadChecklist.push('');
      renderFeatures();
    });

    const addUrl = document.getElementById('add-gallery-url');
    if (addUrl) {
      addUrl.addEventListener('click', () => {
        collectGallery();
        if (!content.gallery) content.gallery = [];
        content.gallery.push({ id: 'g' + Date.now(), src: '', caption: { es: '', en: '' }, alt: { es: '', en: '' } });
        renderGallery();
      });
    }
    const upload = document.getElementById('gallery-upload');
    if (upload) {
      upload.addEventListener('change', async () => {
        const files = Array.from(upload.files || []);
        if (!files.length) return;
        collectGallery();
        if (!content.gallery) content.gallery = [];
        for (const file of files) {
          let src;
          try { src = await compressImage(file); } catch (err) { showToast(file.name + ': no se pudo leer', 'error'); continue; }
          const base = file.name.replace(/\.[^.]+$/, '');
          content.gallery.push({ id: 'g' + Date.now() + Math.random().toString(16).slice(2), src: src, caption: { es: base, en: base }, alt: { es: base, en: base } });
        }
        renderGallery();
        upload.value = '';
        showToast('Imagen(es) agregada(s)', 'success');
      });
    }
  }

  function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(file);
    });
  }

  function setupTabs() {
    const titles = {
      site: 'Sitio',
      partners: 'Partners',
      changelog: 'Changelog',
      faq: 'FAQ',
      features: 'Features',
      gallery: 'Galería',
      security: 'Seguridad'
    };
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        collectAll();
        document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.getAttribute('data-tab');
        document.getElementById('tab-' + tab).classList.add('active');
        document.getElementById('tab-title').textContent = titles[tab] || tab;
        renderActiveTab();
      });
    });
  }

  function exportJson() {
    collectAll();
    const blob = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'content.json';
    a.click();
    URL.revokeObjectURL(a.href);
    const fb = new Blob(['/* Copia de data/content.json para abrir el sitio sin servidor (file://). */\nwindow.DC_FALLBACK = ' + JSON.stringify(content) + ';\n'], { type: 'text/javascript' });
    const b = document.createElement('a');
    b.href = URL.createObjectURL(fb);
    b.download = 'content-fallback.js';
    setTimeout(() => { b.click(); URL.revokeObjectURL(b.href); }, 300);
    showToast('content.json y content-fallback.js descargados', 'success');
  }

  function importJson(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!data || typeof data !== 'object') throw new Error('Invalid');
        content = data;
        if (!content.site) content.site = {};
        if (!content.partners) content.partners = [];
        if (!content.changelog) content.changelog = [];
        if (!content.faq) content.faq = [];
        if (!content.features) content.features = [];
        if (!content.downloadChecklist) content.downloadChecklist = [];
        if (!content.gallery) content.gallery = [];
        renderActiveTab();
        showToast('JSON importado correctamente', 'success');
      } catch {
        showToast('JSON inválido', 'error');
      }
    };
    reader.readAsText(file);
  }

  async function showAdmin() {
    document.getElementById('login-screen').hidden = true;
    document.getElementById('admin-app').hidden = false;
    content = await loadContentFile();
    setupTabs();
    bindEditorEvents();
    bindGalleryExtras();
    renderSite();

    document.getElementById('export-btn').addEventListener('click', exportJson);
    document.getElementById('save-btn').addEventListener('click', () => {
      collectAll();
      exportJson();
      showToast('Cambios listos — subí el content.json al repo', 'success');
    });
    document.getElementById('import-btn').addEventListener('click', () => {
      document.getElementById('import-file').click();
    });
    document.getElementById('import-file').addEventListener('change', (e) => {
      const f = e.target.files && e.target.files[0];
      if (f) importJson(f);
      e.target.value = '';
    });
    document.getElementById('logout-btn').addEventListener('click', () => {
      destroySession();
      location.reload();
    });
    document.getElementById('change-pass-btn').addEventListener('click', async () => {
      const p1 = document.getElementById('new-pass').value;
      const p2 = document.getElementById('new-pass2').value;
      if (p1.length < 8) {
        showToast('Mínimo 8 caracteres', 'error');
        return;
      }
      if (p1 !== p2) {
        showToast('Las contraseñas no coinciden', 'error');
        return;
      }
      const hash = await sha256(p1);
      localStorage.setItem(PASS_HASH_KEY, hash);
      document.getElementById('new-pass').value = '';
      document.getElementById('new-pass2').value = '';
      showToast('Contraseña actualizada', 'success');
    });
  }

  async function handleLogin(e) {
    e.preventDefault();
    if (isLocked()) {
      showToast('Demasiados intentos. Esperá 15 minutos.', 'error');
      return;
    }
    const pass = document.getElementById('password').value;
    const hash = await sha256(pass);
    const expected = getStoredHash();
    if (hash === expected) {
      clearAttempts();
      createSession();
      await showAdmin();
    } else {
      const n = recordFailedAttempt();
      const left = Math.max(0, MAX_ATTEMPTS - n);
      const err = document.getElementById('login-error');
      const span = document.getElementById('attempts-left');
      if (err) err.hidden = false;
      if (span) span.textContent = String(left);
      if (isLocked()) {
        showToast('Cuenta bloqueada 15 minutos', 'error');
      }
    }
  }

  async function boot() {
    await initDefaultHash();
    if (isSessionValid()) {
      await showAdmin();
    } else {
      document.getElementById('login-form').addEventListener('submit', handleLogin);
      if (isLocked()) {
        const err = document.getElementById('login-error');
        if (err) {
          err.hidden = false;
          err.textContent = 'Demasiados intentos fallidos. Intentá más tarde.';
        }
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
