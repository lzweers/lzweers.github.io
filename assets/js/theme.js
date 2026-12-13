/* Portfolio theme: explicit dark default, no OS override or external dependencies. */
(() => {
  'use strict';
  const key = 'lz-portfolio-theme';
  const root = document.documentElement;
  let theme = 'dark';
  try { if (localStorage.getItem(key) === 'light') theme = 'light'; } catch { /* Storage can be disabled. */ }
  function apply(value) {
    theme = value === 'light' ? 'light' : 'dark';
    if (theme === 'light') root.dataset.theme = 'light';
    else delete root.dataset.theme;
    document.querySelectorAll('meta[name="theme-color"]').forEach(meta => {
      if (!meta.dataset.darkColor) meta.dataset.darkColor = meta.content;
      meta.content = theme === 'light' ? '#f4f8fc' : meta.dataset.darkColor;
    });
    document.querySelectorAll('[data-theme-toggle]').forEach(button => {
      button.setAttribute('aria-pressed', String(theme === 'light'));
      button.title = theme === 'light' ? 'Zum Dark Mode wechseln' : 'Zum Light Mode wechseln';
    });
  }
  apply(theme); // Runs in the head, before the first paint.
  function init() {
    apply(theme);
    document.querySelectorAll('[data-theme-toggle]').forEach(button => {
      button.hidden = false;
      button.addEventListener('click', () => {
        apply(theme === 'light' ? 'dark' : 'light');
        try { localStorage.setItem(key, theme); } catch { /* Still usable for this page. */ }
      });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) apply(event.newValue);
  });
})();
