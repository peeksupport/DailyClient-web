(function () {
  'use strict';

  function t(obj, lang) {
    if (obj == null) return '';
    if (typeof obj === 'string') return obj;
    return obj[lang] || obj.es || obj.en || '';
  }

  function escapeHtml(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  const ICONS = {
    zap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>',
    settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>'
  };

  let contentCache = null;

  function getLang() {
    return document.documentElement.lang === 'en' ? 'en' : 'es';
  }

  async function loadContent() {
    if (contentCache) return contentCache;
    try {
      const res = await fetch('data/content.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('fail');
      contentCache = await res.json();
      return contentCache;
    } catch (e) {
      console.error(e);
      return null;
    }
  }

  function applyChromeI18n(lang) {
    const dict = (window.DC_I18N && window.DC_I18N[lang]) || {};
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
  }

  function renderAll(data, lang) {
    if (!data) return;
    const site = data.site || {};

    const title = document.getElementById('hero-title');
    const desc = document.getElementById('hero-desc');
    if (title) {
      const tag = t(site.tagline, lang);
      if (lang === 'en') {
        title.innerHTML = 'A clear and stable<br /><em>Minecraft launcher</em>';
      } else {
        title.innerHTML = 'Un launcher de Minecraft<br /><em>claro y estable</em>';
      }
    }
    if (desc) desc.textContent = t(site.description, lang);

    const fg = document.getElementById('features-grid');
    if (fg && Array.isArray(data.features)) {
      fg.innerHTML = data.features.map(f =>
        '<article class="card">' +
          '<div class="card-icon">' + (ICONS[f.icon] || ICONS.zap) + '</div>' +
          '<h3>' + escapeHtml(t(f.title, lang)) + '</h3>' +
          '<p>' + escapeHtml(t(f.description, lang)) + '</p>' +
        '</article>'
      ).join('');
    }

    const pg = document.getElementById('perf-grid');
    if (pg && Array.isArray(data.performance)) {
      pg.innerHTML = data.performance.map(p =>
        '<article class="focus-card">' +
          '<div class="focus-value">' + escapeHtml(t(p.value, lang)) + '</div>' +
          '<h3>' + escapeHtml(t(p.title, lang)) + '</h3>' +
          '<p>' + escapeHtml(t(p.description, lang)) + '</p>' +
        '</article>'
      ).join('');
    }

    const gg = document.getElementById('gallery-grid');
    if (gg) {
      const items = (data.gallery || []).filter(g => g && g.src);
      if (!items.length) {
        const empty = (window.DC_I18N && window.DC_I18N[lang] && window.DC_I18N[lang].gallery_empty) || '';
        gg.innerHTML = '<p class="gallery-empty">' + escapeHtml(empty) + '</p>';
      } else {
        gg.innerHTML = items.map((g, i) =>
          '<figure class="shot" data-i="' + i + '" role="button" tabindex="0">' +
            '<img src="' + escapeHtml(g.src) + '" alt="' + escapeHtml(g.alt || g.caption || '') + '" loading="lazy" />' +
            (g.caption ? '<figcaption>' + escapeHtml(g.caption) + '</figcaption>' : '') +
          '</figure>'
        ).join('');
        bindLightbox(items);
      }
    }

    const cl = document.getElementById('changelog-list');
    if (cl && Array.isArray(data.changelog)) {
      cl.innerHTML = data.changelog.map(e => {
        const changes = t(e.changes, lang);
        const list = Array.isArray(changes) ? changes : [];
        const tags = (e.tags || []).map(x => '<span class="tag">' + escapeHtml(x) + '</span>').join('');
        return (
          '<article class="entry">' +
            '<div class="entry-top">' +
              '<span class="entry-ver">v' + escapeHtml(e.version) + '</span>' +
              '<span class="entry-date">' + escapeHtml(e.date) + '</span>' +
              '<div class="entry-tags">' + tags + '</div>' +
            '</div>' +
            '<p class="entry-title">' + escapeHtml(t(e.title, lang)) + '</p>' +
            '<ul>' + list.map(c => '<li>' + escapeHtml(c) + '</li>').join('') + '</ul>' +
          '</article>'
        );
      }).join('');
    }

    const pr = document.getElementById('partners-grid');
    if (pr && Array.isArray(data.partners)) {
      pr.innerHTML = data.partners.map(p => {
        const href = p.url && p.url !== '#' ? ' href="' + escapeHtml(p.url) + '"' : '';
        const tag = p.url && p.url !== '#' ? 'a' : 'div';
        return (
          '<' + tag + ' class="partner"' + href + '>' +
            '<div class="partner-mark">' + escapeHtml(p.logoText || '?') + '</div>' +
            '<h4>' + escapeHtml(p.name) + '</h4>' +
            '<p>' + escapeHtml(t(p.description, lang)) + '</p>' +
          '</' + tag + '>'
        );
      }).join('');
    }

    const fq = document.getElementById('faq-list');
    if (fq && Array.isArray(data.faq)) {
      fq.innerHTML = data.faq.map(item =>
        '<div class="faq-item">' +
          '<button type="button" class="faq-q" aria-expanded="false">' +
            '<span>' + escapeHtml(t(item.question, lang)) + '</span>' +
            '<svg class="faq-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>' +
          '</button>' +
          '<div class="faq-a"><div class="faq-a-inner">' + escapeHtml(t(item.answer, lang)) + '</div></div>' +
        '</div>'
      ).join('');
      fq.querySelectorAll('.faq-q').forEach(btn => {
        btn.addEventListener('click', () => {
          const item = btn.closest('.faq-item');
          const open = item.classList.contains('open');
          fq.querySelectorAll('.faq-item').forEach(el => {
            el.classList.remove('open');
            el.querySelector('.faq-q').setAttribute('aria-expanded', 'false');
          });
          if (!open) {
            item.classList.add('open');
            btn.setAttribute('aria-expanded', 'true');
          }
        });
      });
    }

    const checks = t(data.downloadChecklist, lang);
    const dl = document.getElementById('download-list');
    if (dl && Array.isArray(checks)) {
      dl.innerHTML = checks.map(c => '<li>' + escapeHtml(c) + '</li>').join('');
    }

    const platform = t(site.downloadPlatform, lang) || 'Windows';
    const btn = document.getElementById('download-btn');
    const btnText = document.getElementById('download-btn-text');
    const meta = document.getElementById('download-meta');
    const platformText = document.getElementById('download-platform-text');
    const dict = (window.DC_I18N && window.DC_I18N[lang]) || {};

    if (btn && site.downloadUrl && site.downloadUrl !== '#') {
      btn.href = site.downloadUrl;
      btn.removeAttribute('data-pending');
    } else if (btn) {
      btn.setAttribute('data-pending', '1');
      btn.href = '#';
    }
    if (btnText) btnText.textContent = (dict.download_btn || 'Download for') + ' ' + platform;
    if (meta) meta.textContent = (lang === 'en' ? 'Version ' : 'Versión ') + (site.version || '1.0.0') + ' · ' + (site.downloadSize || '');
    if (platformText) {
      platformText.textContent = lang === 'en'
        ? ('Stable build for ' + platform + '. macOS and Linux builds are planned.')
        : ('Compilación estable para ' + platform + '. Las versiones para macOS y Linux están previstas.');
    }

    const email = document.getElementById('partners-email');
    if (email && site.emailPartners) email.href = 'mailto:' + site.emailPartners;
    const contact = document.getElementById('footer-contact');
    if (contact && site.emailPartners) contact.href = 'mailto:' + site.emailPartners;

    observe();
  }

  function bindLightbox(items) {
    const lb = document.getElementById('lightbox');
    const lbImg = document.getElementById('lightbox-img');
    const lbCap = document.getElementById('lightbox-caption');
    const close = document.getElementById('lightbox-close');
    function open(i) {
      const g = items[i];
      if (!g || !lb) return;
      lbImg.src = g.src;
      lbImg.alt = g.alt || g.caption || '';
      lbCap.textContent = g.caption || '';
      lb.hidden = false;
      document.body.style.overflow = 'hidden';
    }
    function hide() {
      if (!lb) return;
      lb.hidden = true;
      lbImg.src = '';
      document.body.style.overflow = '';
    }
    document.querySelectorAll('.shot').forEach(el => {
      el.addEventListener('click', () => open(+el.getAttribute('data-i')));
      el.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(+el.getAttribute('data-i')); }
      });
    });
    if (close) close.onclick = hide;
    if (lb) lb.onclick = e => { if (e.target === lb) hide(); };
    document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
  }

  function observe() {
    const obs = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('on');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -16px 0px' });
    document.querySelectorAll('.reveal, .card, .focus-card, .partner, .entry, .faq-item, .shot').forEach((el, i) => {
      el.style.transitionDelay = ((i % 6) * 0.04) + 's';
      obs.observe(el);
    });
  }

  window.DC = {
    async refresh() {
      const data = await loadContent();
      const lang = getLang();
      applyChromeI18n(lang);
      renderAll(data, lang);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => window.DC.refresh());
  } else {
    window.DC.refresh();
  }
})();
