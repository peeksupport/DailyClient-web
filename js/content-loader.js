/* Carga data/content.json y pinta las secciones dinámicas. */
(function () {
  'use strict';
  const D = document;

  const t = (o, l) => (o == null ? '' : typeof o === 'string' ? o : (o[l] || o.es || o.en || ''));
  const esc = s => (s == null ? '' : String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
  const usable = u => !!u && u !== '#';
  const lang = () => (D.documentElement.lang === 'en' ? 'en' : 'es');
  const dict = l => (window.DC_I18N && window.DC_I18N[l]) || {};

  let cache = null;
  async function load() {
    if (cache) return cache;
    try {
      const res = await fetch('data/content.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      cache = await res.json();
    } catch (e) {
      cache = window.DC_FALLBACK || null; // abierto sin servidor (file://)
    }
    return cache;
  }

  let io = null;
  function observe() {
    if (!('IntersectionObserver' in window)) { D.querySelectorAll('.reveal').forEach(el => el.classList.add('on')); return; }
    if (!io) {
      io = new IntersectionObserver(entries => entries.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('on'); io.unobserve(en.target); }
      }), { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
    }
    D.querySelectorAll('.reveal:not(.on)').forEach(el => io.observe(el));
  }

  function set(id, html) { const el = D.getElementById(id); if (el) el.innerHTML = html; return el; }

  function render(data, l) {
    const site = data.site || {};
    const d = dict(l);

    const h1 = D.getElementById('hero-title');
    if (h1) h1.textContent = t(site.tagline, l);
    const hd = D.getElementById('hero-desc');
    if (hd) hd.textContent = t(site.description, l);

    set('features-grid', (data.features || []).map((f, i) =>
      '<article class="feature reveal"><span class="idx mono">' + String(i + 1).padStart(2, '0') + '</span>' +
      '<h3>' + esc(t(f.title, l)) + '</h3><p>' + esc(t(f.description, l)) + '</p></article>').join(''));

    set('perf-grid', (data.performance || []).map(p =>
      '<article class="essential reveal"><div class="big">' + esc(t(p.value, l)) + '</div>' +
      '<h3>' + esc(t(p.title, l)) + '</h3><p>' + esc(t(p.description, l)) + '</p></article>').join(''));

    buildShowcase((data.gallery || []).filter(g => g && g.src), l);

    const fmt = s => { try { return new Intl.DateTimeFormat(l, { dateStyle: 'long' }).format(new Date(s + 'T12:00:00')); } catch (e) { return s; } };
    set('changelog-list', (data.changelog || []).map(e => {
      const list = t(e.changes, l);
      const tags = (e.tags || []).map(x => '<span class="tag mono">' + esc(x) + '</span>').join('');
      return '<article class="entry reveal"><div class="entry-top"><span class="entry-ver">v' + esc(e.version) + '</span>' +
        '<span class="entry-date">' + esc(fmt(e.date)) + '</span>' + (tags ? '<div class="entry-tags">' + tags + '</div>' : '') + '</div>' +
        '<div><p class="entry-title">' + esc(t(e.title, l)) + '</p><ul>' +
        (Array.isArray(list) ? list : []).map(c => '<li>' + esc(c) + '</li>').join('') + '</ul></div></article>';
    }).join(''));

    set('partners-grid', (data.partners || []).map(p => {
      const link = usable(p.url);
      return '<' + (link ? 'a href="' + esc(p.url) + '" target="_blank" rel="noopener"' : 'div') + ' class="partner">' +
        '<span class="partner-mark">' + esc(p.logoText || '?') + '</span><div><h4>' + esc(p.name) + '</h4><p>' + esc(t(p.description, l)) + '</p></div></' + (link ? 'a' : 'div') + '>';
    }).join(''));

    const fq = set('faq-list', (data.faq || []).map(q =>
      '<div class="faq-item reveal"><button type="button" class="faq-q" aria-expanded="false"><span>' + esc(t(q.question, l)) + '</span>' +
      '<svg class="faq-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg></button>' +
      '<div class="faq-a"><div class="faq-a-inner">' + esc(t(q.answer, l)) + '</div></div></div>').join(''));
    if (fq) fq.querySelectorAll('.faq-q').forEach(btn => btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const wasOpen = item.classList.contains('open');
      fq.querySelectorAll('.faq-item').forEach(x => { x.classList.remove('open'); x.querySelector('.faq-q').setAttribute('aria-expanded', 'false'); });
      if (!wasOpen) { item.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
    }));

    const checks = t(data.downloadChecklist, l);
    set('download-list', (Array.isArray(checks) ? checks : []).map(c => '<li>' + esc(c) + '</li>').join(''));

    /* Descarga */
    const platform = t(site.downloadPlatform, l) || 'Windows';
    const ready = usable(site.downloadUrl);
    D.querySelectorAll('.js-download').forEach(a => {
      a.setAttribute('href', ready ? site.downloadUrl : '#');
      if (ready) a.removeAttribute('data-pending'); else a.setAttribute('data-pending', '1');
    });
    D.querySelectorAll('.js-download-text').forEach(el => { el.textContent = (d.download_btn || 'Download for') + ' ' + platform; });
    D.querySelectorAll('.js-platform').forEach(el => { el.textContent = platform; });
    D.querySelectorAll('.js-version').forEach(el => { el.textContent = 'v' + (site.version || '1.0.0'); });
    const metaTxt = [(d.version || 'Version') + ' ' + (site.version || '1.0.0'), platform, site.downloadSize].filter(Boolean).join(' · ');
    ['hero-meta', 'download-meta'].forEach(id => { const el = D.getElementById(id); if (el) el.textContent = metaTxt; });
    const note = D.getElementById('download-platform-text');
    if (note) note.textContent = (d.download_note || '').replace('{platform}', platform);

    /* Contacto y redes: solo se muestran si hay enlace real */
    const mail = site.emailPartners ? 'mailto:' + site.emailPartners : '';
    ['partners-email', 'footer-contact'].forEach(id => { const el = D.getElementById(id); if (el && mail) el.href = mail; });
    D.querySelectorAll('[data-social]').forEach(el => {
      const url = site[el.dataset.social];
      if (usable(url)) { el.href = url; el.target = '_blank'; el.rel = 'noopener'; el.hidden = false; } else { el.hidden = true; }
    });
    const sup = D.getElementById('nav-support');
    if (sup) {
      const target = usable(site.discord) ? site.discord : mail;
      if (target) { sup.href = target; sup.hidden = false; if (usable(site.discord)) { sup.target = '_blank'; sup.rel = 'noopener'; } }
    }

    observe();
  }

  /* Vista previa del launcher: pestañas con las capturas de la galería (si no hay, queda la maqueta) */
  let shotIdx = 0, shotTimer = null, shotItems = [], shotBound = false;
  function showShot(i) {
    shotIdx = i;
    D.querySelectorAll('#shot-tabs .tab').forEach((b, k) => { b.classList.toggle('active', k === i); b.setAttribute('aria-selected', String(k === i)); });
    D.querySelectorAll('#shot-frame img').forEach((im, k) => im.classList.toggle('active', k === i));
  }
  function buildShowcase(items, l) {
    const mock = D.getElementById('showcase-mock'), real = D.getElementById('showcase-real');
    clearInterval(shotTimer); shotTimer = null;
    shotItems = items;
    if (mock) mock.hidden = !!items.length;
    if (real) real.hidden = !items.length;
    if (!items.length || !real) return;
    if (shotIdx >= items.length) shotIdx = 0;
    D.getElementById('shot-tabs').innerHTML = items.map((g, i) =>
      '<button class="tab' + (i === shotIdx ? ' active' : '') + '" role="tab" type="button" data-shot="' + i + '">' + esc(t(g.caption, l) || ('#' + (i + 1))) + '</button>').join('');
    D.getElementById('shot-frame').innerHTML = items.map((g, i) =>
      '<img class="' + (i === shotIdx ? 'active' : '') + '" src="' + esc(g.src) + '" alt="' + esc(t(g.alt, l) || t(g.caption, l)) + '"' + (i ? ' loading="lazy"' : '') + ' />').join('');
    if (!shotBound) {
      shotBound = true;
      D.getElementById('shot-tabs').addEventListener('click', e => {
        const b = e.target.closest('[data-shot]'); if (!b) return;
        clearInterval(shotTimer); shotTimer = null; showShot(+b.dataset.shot);
      });
      D.getElementById('shot-frame').addEventListener('click', () => openLightbox(shotIdx));
      const stop = () => { clearInterval(shotTimer); shotTimer = null; };
      real.addEventListener('pointerenter', stop); real.addEventListener('focusin', stop);
      D.getElementById('lightbox-close').addEventListener('click', hideLightbox);
      D.getElementById('lightbox').addEventListener('click', e => { if (e.target.id === 'lightbox') hideLightbox(); });
      D.addEventListener('keydown', e => { if (e.key === 'Escape') hideLightbox(); });
    }
    if (items.length > 1 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      shotTimer = setInterval(() => showShot((shotIdx + 1) % shotItems.length), 5500);
    }
  }
  function openLightbox(i) {
    const g = shotItems[i]; if (!g) return;
    const l = lang();
    D.getElementById('lightbox-img').src = g.src;
    D.getElementById('lightbox-img').alt = t(g.alt, l) || t(g.caption, l);
    D.getElementById('lightbox-caption').textContent = t(g.caption, l);
    D.getElementById('lightbox').hidden = false;
    D.body.style.overflow = 'hidden';
  }
  function hideLightbox() {
    const lb = D.getElementById('lightbox'); if (!lb || lb.hidden) return;
    lb.hidden = true; D.getElementById('lightbox-img').src = ''; D.body.style.overflow = '';
  }

  window.DC = {
    async refresh() {
      const data = await load();
      if (data) render(data, lang());
      observe();
    }
  };
  window.DC.refresh();
})();
