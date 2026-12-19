(function () {
  'use strict';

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

  async function loadContent() {
    try {
      const res = await fetch('data/content.json', { cache: 'no-store' });
      if (!res.ok) throw new Error('fail');
      return await res.json();
    } catch (e) {
      console.error(e);
      return null;
    }
  }

  function renderFeatures(features) {
    const grid = document.getElementById('features-grid');
    if (!grid || !Array.isArray(features)) return;
    grid.innerHTML = features.map(f =>
      '<div class="feature-card">' +
        '<div class="feature-icon">' + (ICONS[f.icon] || ICONS.zap) + '</div>' +
        '<h3>' + escapeHtml(f.title) + '</h3>' +
        '<p>' + escapeHtml(f.description) + '</p>' +
      '</div>'
    ).join('');
  }

  function renderPerformance(items) {
    const grid = document.getElementById('perf-grid');
    if (!grid || !Array.isArray(items)) return;
    grid.innerHTML = items.map(p =>
      '<div class="perf-card">' +
        '<div class="perf-number">' + escapeHtml(p.value) + '</div>' +
        '<h3>' + escapeHtml(p.title) + '</h3>' +
        '<p>' + escapeHtml(p.description) + '</p>' +
      '</div>'
    ).join('');
  }

  function renderGallery(items) {
    const grid = document.getElementById('gallery-grid');
    const empty = document.getElementById('gallery-empty');
    if (!grid) return;

    const valid = (items || []).filter(g => g && g.src);
    if (!valid.length) {
      grid.innerHTML = '<p class="gallery-empty" id="gallery-empty">Todavía no hay capturas. Subilas desde el panel de admin.</p>';
      return;
    }

    grid.innerHTML = valid.map((g, i) =>
      '<figure class="gallery-item" data-i="' + i + '" role="button" tabindex="0">' +
        '<img src="' + escapeHtml(g.src) + '" alt="' + escapeHtml(g.alt || g.caption || 'Captura') + '" loading="lazy" />' +
        (g.caption ? '<figcaption>' + escapeHtml(g.caption) + '</figcaption>' : '') +
      '</figure>'
    ).join('');

    const lb = document.getElementById('lightbox');
    const lbImg = document.getElementById('lightbox-img');
    const lbCap = document.getElementById('lightbox-caption');
    const close = document.getElementById('lightbox-close');

    function open(i) {
      const g = valid[i];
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

    grid.querySelectorAll('.gallery-item').forEach(el => {
      el.addEventListener('click', () => open(+el.getAttribute('data-i')));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          open(+el.getAttribute('data-i'));
        }
      });
    });
    if (close) close.addEventListener('click', hide);
    if (lb) lb.addEventListener('click', (e) => { if (e.target === lb) hide(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hide(); });
  }

  function renderChangelog(entries) {
    const list = document.getElementById('changelog-list');
    if (!list || !Array.isArray(entries)) return;
    list.innerHTML = entries.map(e => {
      const tags = (e.tags || []).map(t =>
        '<span class="tag tag-' + escapeHtml(t) + '">' + escapeHtml(t) + '</span>'
      ).join('');
      const changes = (e.changes || []).map(c => '<li>' + escapeHtml(c) + '</li>').join('');
      return (
        '<article class="changelog-item">' +
          '<div class="changelog-header">' +
            '<span class="changelog-version">v' + escapeHtml(e.version) + '</span>' +
            '<span class="changelog-date">' + escapeHtml(e.date) + '</span>' +
            '<div class="changelog-tags">' + tags + '</div>' +
          '</div>' +
          '<p class="changelog-title">' + escapeHtml(e.title) + '</p>' +
          '<ul class="changelog-changes">' + changes + '</ul>' +
        '</article>'
      );
    }).join('');
  }

  function renderPartners(partners, email) {
    const grid = document.getElementById('partners-grid');
    if (!grid || !Array.isArray(partners)) return;
    grid.innerHTML = partners.map(p => {
      const href = p.url && p.url !== '#' ? ' href="' + escapeHtml(p.url) + '"' : '';
      const tag = p.url && p.url !== '#' ? 'a' : 'div';
      return (
        '<' + tag + ' class="partner-card"' + href + '>' +
          '<div class="partner-logo">' + escapeHtml(p.logoText || '?') + '</div>' +
          '<h4>' + escapeHtml(p.name) + '</h4>' +
          '<p>' + escapeHtml(p.description) + '</p>' +
        '</' + tag + '>'
      );
    }).join('');
    const emailLink = document.getElementById('partners-email');
    if (emailLink && email) emailLink.href = 'mailto:' + email;
  }

  function renderFaq(items) {
    const list = document.getElementById('faq-list');
    if (!list || !Array.isArray(items)) return;
    list.innerHTML = items.map((item, i) =>
      '<div class="faq-item">' +
        '<button type="button" class="faq-question" aria-expanded="false">' +
          '<span>' + escapeHtml(item.question) + '</span>' +
          '<svg class="faq-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>' +
        '</button>' +
        '<div class="faq-answer"><div class="faq-answer-inner">' + escapeHtml(item.answer) + '</div></div>' +
      '</div>'
    ).join('');

    list.querySelectorAll('.faq-question').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item');
        const open = item.classList.contains('open');
        list.querySelectorAll('.faq-item').forEach(el => {
          el.classList.remove('open');
          el.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
        });
        if (!open) {
          item.classList.add('open');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });
  }

  function renderDownload(site, checklist) {
    const list = document.getElementById('download-list');
    if (list && Array.isArray(checklist)) {
      list.innerHTML = checklist.map(c => '<li>' + escapeHtml(c) + '</li>').join('');
    }
    const btn = document.getElementById('download-btn');
    const btnText = document.getElementById('download-btn-text');
    const meta = document.getElementById('download-meta');
    const platformText = document.getElementById('download-platform-text');

    if (btn && site.downloadUrl && site.downloadUrl !== '#') {
      btn.href = site.downloadUrl;
      btn.removeAttribute('data-pending');
    } else if (btn) {
      btn.setAttribute('data-pending', '1');
      btn.href = '#';
    }
    if (btnText) btnText.textContent = 'Descargar para ' + (site.downloadPlatform || 'Windows');
    if (meta) meta.textContent = 'Versión ' + (site.version || '1.0.0') + ' · ' + (site.downloadSize || '');
    if (platformText) {
      platformText.textContent = 'Build estable para ' + (site.downloadPlatform || 'Windows') + '. Mac y Linux más adelante.';
    }
    const studio = document.getElementById('footer-studio');
    if (studio && site.studio) studio.textContent = site.studio;
    const contact = document.getElementById('footer-contact');
    if (contact && site.emailPartners) contact.href = 'mailto:' + site.emailPartners;
  }

  function observe() {
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -20px 0px' });

    document.querySelectorAll('.reveal, .feature-card, .perf-card, .partner-card, .changelog-item, .faq-item, .gallery-item').forEach((el, i) => {
      el.style.transitionDelay = ((i % 6) * 0.04) + 's';
      obs.observe(el);
    });
  }

  async function init() {
    const data = await loadContent();
    if (data) {
      renderFeatures(data.features || []);
      renderPerformance(data.performance || []);
      renderGallery(data.gallery || []);
      renderChangelog(data.changelog || []);
      renderPartners(data.partners || [], (data.site || {}).emailPartners);
      renderFaq(data.faq || []);
      renderDownload(data.site || {}, data.downloadChecklist || []);
    }
    observe();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
