document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  const navbar = document.getElementById('navbar');
  if (navbar) {
    const onScroll = () => {
      navbar.classList.toggle('scrolled', window.scrollY > 24);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  const toggle = document.getElementById('menu-toggle');
  const navLinks = document.getElementById('nav-links');
  if (toggle && navLinks) {
    toggle.addEventListener('click', () => navLinks.classList.toggle('open'));
    navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => navLinks.classList.remove('open')));
  }

  function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('dc_theme', theme); } catch (e) {}
    document.querySelectorAll('[data-theme-set]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-theme-set') === theme);
    });
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'light' ? '#f5f7fb' : '#07090e');
  }

  function setLang(lang) {
    document.documentElement.lang = lang;
    try { localStorage.setItem('dc_lang', lang); } catch (e) {}
    document.querySelectorAll('[data-lang-set]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-lang-set') === lang);
    });
    if (window.DC && window.DC.refresh) window.DC.refresh();
  }

  document.querySelectorAll('[data-theme-set]').forEach(btn => {
    btn.addEventListener('click', () => setTheme(btn.getAttribute('data-theme-set')));
  });
  document.querySelectorAll('[data-lang-set]').forEach(btn => {
    btn.addEventListener('click', () => setLang(btn.getAttribute('data-lang-set')));
  });

  const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
  const currentLang = document.documentElement.lang === 'en' ? 'en' : 'es';
  setTheme(currentTheme);
  setLang(currentLang);

  document.addEventListener('pointermove', e => {
    const el = e.target.closest && e.target.closest('.card, .focus-card, .partner');
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    el.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }, { passive: true });

  const downloadBtn = document.getElementById('download-btn');
  if (downloadBtn) {
    downloadBtn.addEventListener('click', e => {
      if (downloadBtn.getAttribute('data-pending') === '1' || downloadBtn.getAttribute('href') === '#') {
        e.preventDefault();
        const lang = document.documentElement.lang === 'en' ? 'en' : 'es';
        const msg = (window.DC_I18N && window.DC_I18N[lang] && window.DC_I18N[lang].download_pending) || 'Download coming soon.';
        alert(msg);
      }
    });
  }
});
