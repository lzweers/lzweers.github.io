(() => {
  'use strict';
  const body = document.querySelector('.focus-portfolio');
  if (!body) return;
  const hero = body.querySelector('[data-hero-showcase]');
  const choices = [...body.querySelectorAll('[data-focus-choice]')];
  const cards = [...body.querySelectorAll('#projektuebersicht > [data-focus-groups]')];
  if (!hero || choices.length !== 3 || !cards.length) return;
  const profiles = {
    software: {name:'Software Engineering', kicker:'SOFTWARE / DATA / OPTIMIERUNG', title:'Software Engineering.', tagline:'Komplexe Systeme. Klare Lösungen.', description:'Ich entwickle datengetriebene Anwendungen, automatisierte Prozesse und Lösungen für komplexe Planungsaufgaben.', projects:'Fullstack-Anwendungen, mathematische Optimierung und Datenintegration – mit Live-Demos und technischen Case Studies.', stack:'engineering'},
    web: {name:'Web Development', kicker:'WEB / UI & UX / CMS', title:'Web Development.', tagline:'Digitale Ideen. Klare Interfaces.', description:'Ich entwickle responsive Websites und visuelle Werkzeuge, die verständliche Bedienung mit sauberer technischer Umsetzung verbinden.', projects:'Visuelle Webentwicklung, Content Management und responsive Interfaces.', stack:'web'},
    interactive: {name:'Interactive Systems & 3D', kicker:'REAL-TIME 3D / GAMES / SIMULATION', title:'Interaktive Systeme.', tagline:'3D, Games & Simulation.', description:'Interaktive Anwendungen, Echtzeitvisualisierung und digitale Welten – von der Idee bis zur spielbaren Erfahrung.', projects:'Game Development, 3D-Produktion und Konzepte für interaktive Simulationen.', stack:'interactive'}
  };
  let active = 'software', showAll = false;
  const setText = (selector, value) => { const el=body.querySelector(selector); if (el) el.textContent=value; };
  const allButton=body.querySelector('[data-focus-all]');
  const applyProjects = () => {
    body.dataset.showAll=String(showAll);
    cards.forEach(card => { card.hidden = !showAll && !card.dataset.focusGroups.split(' ').includes(active); });
    const projectTitle=body.querySelector('[data-focus-project-title]');
    if (showAll) projectTitle.textContent='Alle ausgewählten Projekte';
    else {
      const accent=document.createElement('span');
      accent.className='focus-project-accent';
      accent.textContent=profiles[active].name;
      projectTitle.replaceChildren('Projekte im Bereich ',accent);
    }
    setText('[data-focus-project-description]',showAll?'Veröffentlichte Software, Webprojekte, Game Development und ausgewählte Projektkonzepte.':profiles[active].projects);
    allButton.textContent=showAll?'Nur aktiven Schwerpunkt anzeigen':'Alle Bereiche anzeigen';
    allButton.setAttribute('aria-pressed',String(showAll));
    body.querySelector('[data-focus-status]').textContent=`${profiles[active].name} ausgewählt. ${cards.filter(card=>!card.hidden).length} Projekte sichtbar.`;
  };
  const select = (key, focus = false) => {
    if (!Object.hasOwn(profiles,key)) return;
    active=key; showAll=false; body.dataset.focus=key;
    const p=profiles[key];
    choices.forEach(btn=>{
      const on=btn.dataset.focusChoice===key;
      btn.setAttribute('aria-pressed',String(on));
      btn.closest('[data-focus-card]').classList.toggle('is-selected',on);
    });
    setText('[data-focus-kicker]',p.kicker); setText('[data-focus-title]',p.title); setText('[data-focus-tagline]',p.tagline); setText('.hero-description',p.description);
    applyProjects(); hero.dispatchEvent(new CustomEvent('portfolio:focus',{detail:key}));
    body.querySelector(`[data-stack-target="${p.stack}"]`)?.click();
    if(focus) choices.find(btn=>btn.dataset.focusChoice===key)?.focus();
  };
  const step = (direction, focus = false) => select(choices[(choices.findIndex(btn=>btn.dataset.focusChoice===active)+direction+choices.length)%choices.length].dataset.focusChoice,focus);
  choices.forEach(btn=>{
    btn.hidden=false; btn.closest('[data-focus-card]').querySelector('.spectral-skill-link').hidden=true;
    btn.addEventListener('click',()=>select(btn.dataset.focusChoice));
    btn.addEventListener('keydown',e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1,true);}
      if(e.key==='Home'||e.key==='End'){e.preventDefault();select(choices[e.key==='Home'?0:choices.length-1].dataset.focusChoice,true);}
    });
  });
  body.querySelectorAll('[data-focus-step]').forEach(btn=>{btn.hidden=false;btn.addEventListener('click',()=>step(Number(btn.dataset.focusStep)));});
  body.querySelector('[data-focus-cycle]').addEventListener('click',e=>{e.preventDefault();step(1);});
  allButton.hidden=false;allButton.addEventListener('click',()=>{showAll=!showAll;applyProjects();});
  const requested=new URLSearchParams(location.search).get('focus');
  select(Object.hasOwn(profiles,requested)?requested:'software');
})();
