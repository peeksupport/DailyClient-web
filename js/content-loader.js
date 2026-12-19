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

    /* Capturas: la sección solo aparece si hay imágenes */
    const shots = (data.gallery || []).filter(g => g && g.src);
    const gs = D.getElementById('capturas');
    if (gs) gs.hidden = !shots.length;
    D.querySelectorAll('[data-nav="capturas"]').forEach(a => { a.hidden = !shots.length; });
    set('gallery-grid', shots.map((g, i) =>
      '<figure class="shot reveal" data-i="' + i + '" role="button" tabindex="0">' +
      '<img src="' + esc(g.src) + '" alt="' + esc(g.alt || g.caption || '') + '" loading="lazy" />' +
      (g.caption ? '<figcaption>' + esc(g.caption) + '</figcaption>' : '') + '</figure>').join(''));
    if (shots.length) bindLightbox(shots);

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

  let lbBound = false;
  function bindLightbox(items) {
    const lb = D.getElementById('lightbox'), img = D.getElementById('lightbox-img'), cap = D.getElementById('lightbox-caption');
    const open = i => { const g = items[i]; if (!g) return; img.src = g.src; img.alt = g.alt || g.caption || ''; cap.textContent = g.caption || ''; lb.hidden = false; D.body.style.overflow = 'hidden'; };
    const hide = () => { lb.hidden = true; img.src = ''; D.body.style.overflow = ''; };
    D.querySelectorAll('.shot').forEach(el => {
      el.addEventListener('click', () => open(+el.dataset.i));
      el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(+el.dataset.i); } });
    });
    if (!lbBound) {
      lbBound = true;
      D.getElementById('lightbox-close').addEventListener('click', hide);
      lb.addEventListener('click', e => { if (e.target === lb) hide(); });
      D.addEventListener('keydown', e => { if (e.key === 'Escape' && !lb.hidden) hide(); });
    }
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
