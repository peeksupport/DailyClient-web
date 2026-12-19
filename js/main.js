/* Interfaz: navegación, tema, idioma, selector de plataformas, pestañas y avisos. */
(function () {
  'use strict';
  const D = document;
  const root = D.documentElement;
  const dict = l => (window.DC_I18N && window.DC_I18N[l]) || {};
  const lang = () => (root.lang === 'en' ? 'en' : 'es');

  /* Textos fijos */
  function applyI18n(l) {
    const d = dict(l);
    D.querySelectorAll('[data-i18n]').forEach(el => { if (d[el.dataset.i18n]) el.textContent = d[el.dataset.i18n]; });
    D.querySelectorAll('[data-i18n-aria]').forEach(el => { if (d[el.dataset.i18nAria]) el.setAttribute('aria-label', d[el.dataset.i18nAria]); });
    const isTerms = /terms\.html/.test(location.pathname);
    if (d.meta_title && !isTerms) D.title = d.meta_title;
    const md = D.querySelector('meta[name="description"]');
    if (md && d.meta_desc && !isTerms) md.setAttribute('content', d.meta_desc);
    D.querySelectorAll('[data-lang-set]').forEach(b => b.classList.toggle('active', b.dataset.langSet === l));
  }
  window.DCUI = { apply: applyI18n, toast: showToast };

  /* Navegación */
  const navbar = D.getElementById('navbar');
  if (navbar) {
    const onScroll = () => navbar.classList.toggle('scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
  const toggle = D.getElementById('menu-toggle');
  const links = D.getElementById('nav-links');
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      const open = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    links.addEventListener('click', e => { if (e.target.closest('a')) { links.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); } });
  }

  /* Tema */
  function setTheme(theme) {
    root.setAttribute('data-theme', theme);
    try { localStorage.setItem('dc_theme', theme); } catch (e) {}
    D.querySelectorAll('[data-theme-set]').forEach(b => b.classList.toggle('active', b.dataset.themeSet === theme));
    const m = D.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute('content', theme === 'light' ? '#fafbfc' : '#08090b');
  }
  D.querySelectorAll('[data-theme-set]').forEach(b => b.addEventListener('click', () => setTheme(b.dataset.themeSet)));
  setTheme(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark');

  /* Idioma */
  D.querySelectorAll('[data-lang-set]').forEach(b => b.addEventListener('click', () => {
    const l = b.dataset.langSet;
    root.lang = l;
    try { localStorage.setItem('dc_lang', l); } catch (e) {}
    applyI18n(l);
    if (window.DC && window.DC.refresh) window.DC.refresh();
  }));
  applyI18n(lang());

  /* Selector de plataformas */
  const dlToggle = D.getElementById('dl-toggle');
  const dlMenu = D.getElementById('dl-menu');
  function closeMenu() { if (dlMenu) { dlMenu.hidden = true; dlToggle.setAttribute('aria-expanded', 'false'); } }
  if (dlToggle && dlMenu) {
    dlToggle.addEventListener('click', e => {
      e.stopPropagation();
      const open = dlMenu.hidden;
      dlMenu.hidden = !open;
      dlToggle.setAttribute('aria-expanded', String(open));
    });
    D.addEventListener('click', e => { if (!e.target.closest('.dl')) closeMenu(); });
    D.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  }

  /* Aviso */
  let toastTimer;
  function showToast(msg) {
    const el = D.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 3200);
  }
  D.addEventListener('click', e => {
    const a = e.target.closest('.js-download');
    if (!a) return;
    if (a.getAttribute('data-pending') === '1') {
      e.preventDefault();
      closeMenu();
      showToast(dict(lang()).toast_pending || '');
    }
  });

  /* Pestañas de la vista previa */
  const tabs = D.querySelectorAll('#showcase-mock [data-tab]');
  const panes = D.querySelectorAll('#showcase-mock [data-pane]');
  const order = ['instances', 'mods', 'account'];
  let current = 'instances';
  let auto = null;
  function show(name) {
    current = name;
    tabs.forEach(t => {
      const on = t.dataset.tab === name;
      t.classList.toggle('active', on);
      if (t.hasAttribute('role')) t.setAttribute('aria-selected', String(on));
    });
    panes.forEach(p => p.classList.toggle('active', p.dataset.pane === name));
  }
  function stopAuto() { clearInterval(auto); auto = null; }
  tabs.forEach(t => t.addEventListener('click', () => { stopAuto(); show(t.dataset.tab); }));
  const showcase = D.getElementById('showcase');
  if (showcase && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    auto = setInterval(() => show(order[(order.indexOf(current) + 1) % order.length]), 5500);
    showcase.addEventListener('pointerenter', stopAuto);
    showcase.addEventListener('focusin', stopAuto);
  }
})();
