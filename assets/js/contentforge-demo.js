// Single setting for every ContentForge demo link. Set by the portfolio updater.
(() => {
  'use strict';
  const demoUrl = "https://contentforge-w9o5.onrender.com/";
  if (!/^https:\/\/[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.onrender\.com\/?$/i.test(demoUrl)) return;
  document.querySelectorAll('[data-contentforge-demo]').forEach(link => {
    link.href = demoUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.firstChild.textContent = (link.dataset.contentforgeLabel || 'Live-Demo') + ' ';
  });
  // Runs before main.js initializes the existing hero carousel.
  document.querySelectorAll('[data-contentforge-slide]').forEach(slide => {
    slide.dataset.secondaryHref = demoUrl;
    slide.dataset.secondaryLabel = 'Live-Demo';
  });
  document.querySelectorAll('[data-contentforge-unconfigured]').forEach(el => { el.hidden = true; });
})();
