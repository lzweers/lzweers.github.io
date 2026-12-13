(() => {
  'use strict';
  const slides = [
    ['editor', 'ContentForge Easy Mode mit Navigator, Website-Vorschau und Inspector', 'Visueller Editor v0.6.1.1: Hierarchie, Bausteine und kontextbezogene Gestaltung bei direkter Website-Bearbeitung.'],
    ['templates', 'Website-Vorlagenbibliothek mit Branchen-Websites', 'Vorlagenbibliothek v0.6.2.2: Suchbare Mehrseiten-Websites mit eigenen Designs, Beispielinhalten und Navigation.'],
    ['quality', 'Export und SEO mit integriertem Quality Analyzer', 'Quality Analyzer v0.6.2: tatsächliche Exportmesswerte, DOM-Struktur und konkrete Hinweise zu prüfbaren Elementen.']
  ];
  const image = document.querySelector('#cf-image');
  const caption = document.querySelector('#cf-caption');
  const imageLink = document.querySelector('#cf-image-link');
  const full = document.querySelector('#cf-full');
  const buttons = [...document.querySelectorAll('[data-cf-gallery]')];
  if (!image || !caption || !imageLink || !full) return;
  buttons.forEach(button => button.addEventListener('click', () => {
    const item = slides[Number(button.dataset.cfGallery)];
    if (!item) return;
    const path = `assets/img/contentforge-${item[0]}.webp`;
    image.src = path; image.alt = item[1];
    caption.textContent = item[2]; imageLink.href = path; full.href = path;
    buttons.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  }));
})();
