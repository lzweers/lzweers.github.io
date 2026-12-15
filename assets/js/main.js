(() => {
  "use strict";

  const config = window.PORTFOLIO_CONFIG || {};
  document.querySelectorAll("[data-current-year]").forEach(el => { el.textContent = String(new Date().getFullYear()); });

  const email = typeof config.contactEmail === "string" ? config.contactEmail.trim() : "";
  document.querySelectorAll("[data-contact-action]").forEach(link => {
    if (email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      link.href = `mailto:${email}?subject=${encodeURIComponent("Projektanfrage über Portfolio")}`;
      link.removeAttribute("target"); link.removeAttribute("rel");
      link.innerHTML = 'E-Mail schreiben <span aria-hidden="true">↗</span>';
    }
  });

  const toggle = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".site-nav");
  if (toggle && nav) {
    const closeMenu = () => { nav.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); toggle.setAttribute("aria-label", "Navigation öffnen"); };
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Navigation schließen" : "Navigation öffnen");
    });
    nav.querySelectorAll("a").forEach(a => a.addEventListener("click", closeMenu));
    document.addEventListener("keydown", e => { if (e.key === "Escape") closeMenu(); });
    document.addEventListener("click", e => { if (!nav.contains(e.target) && !toggle.contains(e.target)) closeMenu(); });
  }


  // Hero: static slides, progressive enhancement, manual controls and autoplay.
  const hero = document.querySelector("[data-hero-showcase]");
  if (hero) {
    const get = selector => hero.querySelector(selector);
    const allSlides = [...hero.querySelectorAll(".showcase-slide")];
    const allJumps = [...hero.querySelectorAll("[data-hero-jump]")];
    let slides = allSlides, jumps = allJumps;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const interval = 3000; // Fully visible hold time
    const slideDuration = 450;
    let motion = [];
    let motionId = 0;
    const settleMotion = () => {
      motionId++;
      allSlides.forEach(el => el.classList.remove("is-leaving"));
      motion.forEach(animation => animation.cancel());
      motion = [];
    };
    let index = 0, timer = null, playing = !reduced.matches;
    const pad = n => String(n).padStart(2, "0");
    const stopTimer = () => { clearTimeout(timer); timer = null; };
    const schedule = () => {
      stopTimer();
      if (playing && !document.body.classList.contains("aurora-game-active") && !document.hidden && !motion.length) timer = setTimeout(() => show(index + 1), interval);
    };
    function setPlaying(value) {
      playing = value;
      hero.classList.toggle("is-paused", !playing);
      get("[data-hero-play]").setAttribute("aria-label", playing ? "Slideshow pausieren" : "Slideshow abspielen");
      get("[data-hero-play-symbol]").textContent = playing ? "❚❚" : "▶";
      get("[data-hero-play-label]").textContent = playing ? "Pause" : "Play";
      schedule();
    }
    function show(next, manual = false) {
      if (manual) setPlaying(false);
      stopTimer();
      settleMotion();
      const direction = next < index ? -1 : 1;
      const previous = slides[index];
      index = (next + slides.length) % slides.length;
      const slide = slides[index], d = slide.dataset;
      if (previous !== slide && previous.contains(document.activeElement)) get("[data-hero-play]").focus();
      allSlides.forEach(el => {
        const current = el === slide;
        el.classList.toggle("is-current", current);
        el.setAttribute("aria-hidden", String(!current));
        el.tabIndex = current ? 0 : -1;
      });
      // Move both images together, with no fading or scaling.
      if (previous !== slide && !reduced.matches && typeof slide.animate === "function") {
        previous.classList.add("is-leaving");
        const options = { duration: slideDuration, easing: "cubic-bezier(.4,0,.2,1)", fill: "both" };
        motion = [
          previous.animate([{transform: "translateX(0)"}, {transform: `translateX(${-direction * 100}%)`}], options),
          slide.animate([{transform: `translateX(${direction * 100}%)`}, {transform: "translateX(0)"}], options)
        ];
        const token = motionId;
        Promise.all(motion.map(animation => animation.finished)).then(() => {
          if (token !== motionId) return;
          settleMotion();
          schedule();
        }).catch(() => {}); // Rapid navigation cancels superseded transitions.
      }
      allJumps.forEach(el => { if(el === jumps[index]) el.setAttribute("aria-current", "true"); else el.removeAttribute("aria-current"); });
      const count = `${pad(index + 1)} / ${pad(slides.length)}`;
      get("[data-hero-count]").textContent = count;
      // Keep conceptual artwork distinguishable from real software screenshots.
      const qualifier = d.state === "KONZEPTGRAFIK" ? " · Konzept" : d.state === "ILLUSTRATION" ? " · Illustration" : "";
      get("[data-hero-caption]").textContent = d.caption + qualifier;
      const kind = get("[data-hero-kind]");
      if (kind) {
        kind.hidden = !qualifier;
        kind.textContent = qualifier ? qualifier.slice(3) : "";
      }
      if (manual) get("[data-hero-announcement]").textContent = d.topline + ", " + d.state + ", " + count;
      schedule();
    }
    get("[data-hero-prev]")?.addEventListener("click", () => show(index - 1, true));
    get("[data-hero-next]")?.addEventListener("click", () => show(index + 1, true));
    get("[data-hero-play]").addEventListener("click", () => setPlaying(!playing));
    allJumps.forEach(el => el.addEventListener("click", () => {
      const target = jumps.indexOf(el);
      if (target >= 0) show(target, true);
    }));
    hero.addEventListener("portfolio:focus", e => {
      const group = e.detail;
      let selected = allSlides.filter(el => (el.dataset.focusGroups || "").split(" ").includes(group));
      if (!selected.length) selected = allSlides;
      // Lead with game development in the interactive discipline, not an unbuilt concept.
      if (group === "interactive") selected = [...selected.filter(el => el.dataset.state === "ILLUSTRATION"), ...selected.filter(el => el.dataset.state !== "ILLUSTRATION")];
      stopTimer(); settleMotion();
      slides = selected;
      jumps = selected.map(el => allJumps[allSlides.indexOf(el)]);
      allJumps.forEach(el => { el.hidden = !jumps.includes(el); });
      // Keep indicators in the same order as the filtered slides.
      jumps.forEach(el => get(".showcase-progress").append(el));
      get(".showcase-progress").style.gridTemplateColumns = `repeat(${slides.length}, minmax(0, 1fr))`;
      index = 0;
      show(0);
      schedule();
    });
    hero.addEventListener("keydown", e => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); show(index + (e.key === "ArrowLeft" ? -1 : 1), true); }
    });
    hero.addEventListener("focusin", e => { if (e.target.matches(".showcase-slide")) setPlaying(false); });
    document.addEventListener("visibilitychange", schedule);
    document.addEventListener("portfolio:game-mode", () => {
      if (document.body.classList.contains("aurora-game-active")) settleMotion();
      schedule();
    });
    if (reduced.addEventListener) reduced.addEventListener("change", e => { if(e.matches) { settleMotion(); setPlaying(false); } });
    get(".showcase-progress").style.gridTemplateColumns = `repeat(${slides.length}, minmax(0, 1fr))`;
    hero.classList.add("is-enhanced");
    show(0);
    setPlaying(playing);
  }

  // Homepage navigation: use document order and the current reading position.
  const links = [...document.querySelectorAll('.site-nav .nav-link[href^="#"]')];
  const heroSection = document.querySelector('main > .hero');
  if (links.length && heroSection) {
    const targets = links.map(link => ({ link, el: link.hash === '#start' ? heroSection : document.getElementById(link.hash.slice(1)) })).filter(item => item.el);
    let pending = false;
    const syncNav = () => {
      pending = false;
      const readingLine = Math.min(window.innerHeight * .30, 220);
      let active = targets[0];
      for (const item of targets) {
        if (item.el.getBoundingClientRect().top <= readingLine && (!active || item.el.offsetTop >= active.el.offsetTop)) active = item;
      }
      if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2) active = targets.find(item => item.link.hash === '#kontakt') || active;
      links.forEach(link => {
        const on = active && link === active.link;
        link.classList.toggle('active', Boolean(on));
        if (on) link.setAttribute('aria-current','location'); else link.removeAttribute('aria-current');
      });
    };
    const queueNav = () => { if (!pending) { pending = true; requestAnimationFrame(syncNav); } };
    window.addEventListener('scroll', queueNav, { passive: true });
    window.addEventListener('resize', queueNav);
    window.addEventListener('load', queueNav);
    queueNav();
  }})();

// Accessible tab and project-filter interactions, no dependencies.
(() => {
  "use strict";
  const tabs = [...document.querySelectorAll('[role="tab"][data-stack-target]')];
  if (tabs.length) {
    const activate = (tab, focus = false) => {
      tabs.forEach(item => {
        const selected = item === tab;
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
        item.classList.toggle('is-active', selected);
        const panel = document.getElementById(item.getAttribute('aria-controls'));
        if (panel) panel.hidden = !selected;
      });
      if (focus) tab.focus();
    };
    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', e => {
        const next = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? (i + 1) % tabs.length
                   : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length
                   : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
        if (next >= 0) { e.preventDefault(); activate(tabs[next], true); }
      });
    });
  }
  const projectFilters = [...document.querySelectorAll('[data-project-filter]')];
  if (projectFilters.length) {
    const items = [...document.querySelectorAll('[data-project-category]')];
    const count = document.querySelector('[data-project-count]');
    const apply = category => {
      let visible = 0;
      projectFilters.forEach(btn => {
        const on = btn.dataset.projectFilter === category;
        btn.classList.toggle('is-selected', on);
        btn.setAttribute('aria-pressed', String(on));
      });
      items.forEach(card => {
        card.hidden = category !== 'all' && !card.dataset.projectCategory.split(/\s+/).includes(category);
        if (!card.hidden) visible++;
      });
      if (count) count.textContent = `${visible} ${visible === 1 ? 'Eintrag' : 'Einträge'} sichtbar`;
    };
    projectFilters.forEach(btn => btn.addEventListener('click', () => apply(btn.dataset.projectFilter)));
    const hash = location.hash.toLowerCase().replace('#','');
    if (hash === 'web' || hash === 'game' || hash === 'data') apply(hash);
  }
})();


/* === Portfolio v1.8.6 - viewport finish START === */
(() => {
  'use strict';
  const main = document.querySelector('main');
  if (!main) return;
  const hero = main.querySelector(':scope > .hero');
  const expertise = main.querySelector(':scope > .spectral-expertise');
  const header = document.querySelector('.site-header');
  const grid = hero && hero.querySelector('.hero-grid');
  if (!grid || !expertise || !header || hero.nextElementSibling !== expertise || document.body.classList.contains('focus-portfolio')) return;
  const desktop = window.matchMedia('(min-width: 1101px)');
  const property = '--portfolio-fold-hero-height';
  let frame = 0;
  function fit() {
    frame = 0;
    if (!desktop.matches) {
      grid.style.removeProperty(property);
      return;
    }
    const top = hero.getBoundingClientRect().top + window.scrollY;
    const sectionHeight = expertise.getBoundingClientRect().height;
    const heroStyle = getComputedStyle(hero);
    const extra = ['paddingTop', 'paddingBottom', 'borderTopWidth', 'borderBottomWidth']
      .reduce((sum, key) => sum + (parseFloat(heroStyle[key]) || 0), 0);
    const available = Math.max(0, document.documentElement.clientHeight - top - sectionHeight - extra);
    const value = available + 'px';
    if (grid.style.getPropertyValue(property) !== value) grid.style.setProperty(property, value);
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(fit);
  }
  window.addEventListener('resize', schedule, { passive: true });
  window.addEventListener('pageshow', schedule);
  if (typeof ResizeObserver !== 'undefined') {
    const observer = new ResizeObserver(schedule);
    observer.observe(header);
    observer.observe(expertise);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(schedule);
  fit();
})();
/* === Portfolio v1.8.6 - viewport finish END === */
