/* Aplica tema e idioma guardados antes de pintar (evita parpadeo). */
(function () {
  try {
    var d = document.documentElement;
    var t = localStorage.getItem('dc_theme');
    d.setAttribute('data-theme', t === 'light' ? 'light' : 'dark');
    var l = localStorage.getItem('dc_lang');
    if (l !== 'es' && l !== 'en') l = (navigator.language || 'es').toLowerCase().indexOf('en') === 0 ? 'en' : 'es';
    d.lang = l;
  } catch (e) {}
})();
