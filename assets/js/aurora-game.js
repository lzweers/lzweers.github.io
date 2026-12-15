/* Aurora Assault – Phase 10: Aurora Pulse. Independent modal game loop. */
(() => {
  'use strict';
  const start = document.querySelector('[data-game-start]');
  const dialog = document.querySelector('[data-aurora-game]');
  const hero = document.querySelector('[data-hero-showcase]');
  if (!start || !hero || !dialog || typeof dialog.showModal !== 'function') return;
  const arena = dialog.querySelector('[data-game-arena]');
  const field = dialog.querySelector('[data-game-fragments]');
  const effects = dialog.querySelector('[data-game-effects]');
  const pickupField = dialog.querySelector('[data-game-pickups]');
  const upgradeNode = dialog.querySelector('[data-game-upgrade]');
  const noticeNode = dialog.querySelector('[data-game-notice]');
  const scoreNode = dialog.querySelector('[data-game-score]');
  const levelNode = dialog.querySelector('[data-game-level]');
  const shipNode = dialog.querySelector('[data-game-ship]');
  const pauseButton = dialog.querySelector('[data-game-pause]');
  const exitButton = dialog.querySelector('[data-game-exit]');
  const soundButton = dialog.querySelector('[data-game-sound]');
  const bestNode=dialog.querySelector('[data-game-best]');
  const finalBest=dialog.querySelector('[data-game-final-best]');
  const recordNode=dialog.querySelector('[data-game-record]');
  const musicSlider=dialog.querySelector('[data-game-music]');
  const musicLabel=dialog.querySelector('[data-game-music-label]');
  const BEST_KEY='aurora-assault.highscore.v1', MUSIC_KEY='aurora-assault.music-volume.v1';
  function readStored(key,fallback,max) {
    try {const raw=localStorage.getItem(key);if(raw===null)return fallback;const n=Number(raw);return Number.isSafeInteger(n)&&n>=0&&n<=max?n:fallback;} catch{return fallback;}
  }
  function store(key,value){try{localStorage.setItem(key,String(value));}catch{}}
  let best=readStored(BEST_KEY,0,Number.MAX_SAFE_INTEGER), musicVolume=readStored(MUSIC_KEY,50,100);
  function syncMusicStatus(status){musicSlider.disabled=status==='unavailable';musicLabel.textContent=status==='unavailable'?'Musik n/a':musicVolume===0?'Musik aus':`Musik ${musicVolume}%`;}
  function showResult(s){finalScore.textContent=String(s.score).padStart(6,'0');finalBest.textContent=String(best).padStart(6,'0');recordNode.hidden=!(s.score>s.startBest&&s.score===best);}
  let soundMuted = false;
  function syncSound(status) {
    soundButton.disabled=status==='unavailable';
    soundButton.setAttribute('aria-pressed',String(!soundMuted && status!=='unavailable'));
    soundButton.dataset.soundState=status;
    soundButton.querySelector('span').textContent=status==='unavailable'?'Sound n/a':soundMuted?'Sound aus':'Sound an';
    soundButton.title=status==='unavailable'?'Audio nicht verfügbar':soundMuted?'Sound einschalten (M)':'Sound ausschalten (M)';
  }
  function toggleSound(s) {
    if(session!==s||!s.audio||soundButton.disabled)return;
    soundMuted=!soundMuted;s.audio.setMuted(soundMuted);
  }
  const pausedLabel = dialog.querySelector('[data-game-paused]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const body = document.body;
  const root = document.documentElement;
  const clamp = (v, min, max) => Math.min(Math.max(v, min), max);
  const random = (a,b) => a + Math.random() * (b-a);
  const directions = new Map([['a','left'],['arrowleft','left'],['d','right'],['arrowright','right']]);
  const enemyField = dialog.querySelector('[data-game-enemies]');
  const enemyTemplate = dialog.querySelector('[data-game-enemy-template]');
  const crashNode = dialog.querySelector('[data-game-crash]');
  const enemyShotSpeed = 300, maxEnemyShots = 36;
  const shieldNode = dialog.querySelector('[data-game-shield]');
  const shieldButton = dialog.querySelector('[data-game-shield-button]');
  const shieldStatus = dialog.querySelector('[data-game-shield-status]');
  const shieldMeter = dialog.querySelector('[data-game-shield-meter]');
  const shieldCountdown = dialog.querySelector('[data-game-shield-countdown]');
  const lifeNode = dialog.querySelector('[data-game-life]');
  const lives = [...dialog.querySelectorAll('[data-game-life-segment]')];
  const gameOver = dialog.querySelector('[data-game-over]');
  const finalScore = dialog.querySelector('[data-game-final-score]');
  const restartButton = dialog.querySelector('[data-game-restart]');
  const MAX_LIFE=3, SHIELD_DURATION=3, SHIELD_COOLDOWN=30, MAX_DEBRIS=64;
  const SUPER_SHIELD_DURATION=6, SUPER_SHIELD_HITS=3, TRIPLE_DURATION=15;
  const BOSS_AT=70, BOSS_HP=60, BOSS_POINTS=250;
  const bossTemplate=dialog.querySelector('[data-game-boss-template]');
  const bossHud=dialog.querySelector('[data-game-boss-hud]');
  const bossMeter=dialog.querySelector('[data-game-boss-meter]');
  const bossPhase=dialog.querySelector('[data-game-boss-phase]');
  const resultTitle=gameOver.querySelector('h2');
  const pickupOrder=['triple','heart','shield'];
  const pickupArt={
    heart:'<path d="M16 29 3 16 2 9 8 3 16 9 24 3 30 9 29 16Z" fill="#6d254f" stroke="#ffa9cd"/><path d="M16 9 8 3 3 16 16 29Z" fill="#ec6fa8"/><path d="m16 9 8-6 5 13-13 13Z" fill="#aa408a"/><path d="m16 9 0 20 13-13Z" fill="#f49bbc" opacity=".55"/><path d="m3 16 13-7 13 7" fill="none" stroke="#ffe0ee" stroke-opacity=".7"/>',
    shield:'<path d="M16 2 29 8 27 21 16 30 5 21 3 8Z" fill="#184957" stroke="#94fff3"/><path d="M16 2 16 30 5 21 3 8Z" fill="#3fcbbb" opacity=".65"/><path d="M16 2 29 8 16 15 3 8Z" fill="#a2f6f7" opacity=".55"/><path d="M16 8 23 12 22 20 16 24 10 20 9 12Z" fill="#253957" stroke="#ddc5ff"/><path d="M16 11v10m-5-5h10" stroke="#d5fff6" stroke-width="2"/>',
    triple:'<path d="M16 1 21 10 16 25 11 10Z M3 9 12 15 13 29 5 22Z M29 9 20 15 19 29 27 22Z" fill="#59419b" stroke="#d7b8ff"/><path d="M16 1v24l5-15Z M3 9l10 20-8-7Z M29 9l-10 20 8-7Z" fill="#a38ef7"/><path d="M16 4v13M5 12l5 8m17-8-5 8" stroke="#d8f8ff" stroke-width="1.3"/>'};
  const ship = {x:0,y:0,bank:0};
  let session = null, serial = 0;
  const laserSpeed = 920, maxLasers = 48, maxParticles = 120;
  const tiers = [{name:'small',hp:1,points:1,scale:[.60,.83]}, {name:'large',hp:3,points:5,scale:[1.05,1.32]}];

  // Active simulation seconds only: no wall-clock difficulty jumps after pause.
  const stages = [
    {at:0, name:'Crystal Field', enemies:0},
    {at:5, name:'First Contact', enemies:1},
    {at:18, name:'Skirmish', enemies:2},
    {at:32, name:'Crystal Storm', enemies:3},
    {at:48, name:'Assault', enemies:4}
  ];
  function difficultyAt(elapsed,width) {
    let level=0;
    while(level+1<stages.length&&elapsed>=stages[level+1].at)level++;
    // Smooth ramp, capped for readability and collision accuracy.
    const speed=.85+.8*clamp((elapsed-stages[1].at)/(BOSS_AT-stages[1].at),0,1);
    return {level,speed,enemies:Math.min(stages[level].enemies,width<600?2:4)};
  }
  function updateDifficulty(s,dt) {
    s.elapsed+=dt;
    const d=difficultyAt(s.elapsed,s.width);
    s.shardSpeed=d.speed;
    if(s.elapsed>=BOSS_AT){if(!s.boss)startBoss(s);return;}
    if(s.level!==d.level) {
      s.level=d.level;
      levelNode.textContent=`LEVEL ${d.level+1}`;
      levelNode.title=stages[d.level].name;
    }
    // Never abruptly remove a visible enemy on a resize. New slots are capped.
    while(s.enemies.length<d.enemies) {
      const node=enemyTemplate.content.firstElementChild.cloneNode(true);
      enemyField.append(node);const e={node};s.enemies.push(e);spawnEnemy(s,e,.4);
    }
  }

  function syncEntry() {
    start.hidden = body.dataset.focus !== 'interactive' || !document.querySelector('.aurora-viewport .hero-prism');
  }
  hero.addEventListener('portfolio:focus',syncEntry);
  syncEntry();

  // Use the actual SVG materials from the site. IDs must be unique while the
  // original background is still mounted; all local gradient/filter URLs follow.
  function copyPrism(source) {
    const svg = source.cloneNode(true);
    const prefix = `assault-${++serial}-`;
    svg.removeAttribute('style');
    const ids = new Map();
    for (const element of svg.querySelectorAll('[id]')) {
      ids.set(element.id,prefix+element.id);
      element.id = ids.get(element.id);
    }
    for (const element of svg.querySelectorAll('*')) {
      for (const attr of [...element.attributes]) {
        const value = attr.value.replace(/url\(#([^)]*)\)/g,(match,id)=>ids.has(id)?`url(#${ids.get(id)})`:match);
        if (value !== attr.value) element.setAttribute(attr.name,value);
      }
    }
    svg.querySelector('.hero-prism-reflection')?.setAttribute('opacity','1');
    return svg;
  }
  function bounds(s) {
    const hx = Math.min(s.width/2,shipNode.offsetWidth/2+6);
    const hy = Math.min(s.height/2,shipNode.offsetHeight/2+6);
    ship.x = clamp(ship.x,hx,s.width-hx);
    ship.y = clamp(s.height*.87,hy,s.height-hy);
  }
  function drawShip() {
    shipNode.style.transform = `translate3d(${ship.x.toFixed(2)}px,${ship.y.toFixed(2)}px,0) translate(-50%,-50%) rotate(${ship.bank.toFixed(2)}deg)`;
    shieldNode.style.transform=`translate3d(${ship.x}px,${ship.y}px,0) translate(-50%,-50%)`;
  }
  function drawFragment(f) {
    f.node.style.transform = `translate3d(${f.x.toFixed(2)}px,${f.y.toFixed(2)}px,0) translate(-50%,-50%) rotate(${f.angle.toFixed(2)}deg)`;
  }
  // Every crystal enters above the playfield, travels straight down, and
  // respawns above it after destruction or leaving the bottom edge.
  function spawn(s,f,initial=false,index=0) {
    const tier=tiers[initial?index%2:Number(Math.random()<.42)];
    const size=random(...tier.scale)*clamp(s.width*.085,52,150);
    f.size=size; f.hp=tier.hp; f.maxHp=tier.hp; f.points=tier.points; f.hitTime=0;
    f.node.dataset.size=tier.name; f.node.dataset.hp=String(f.hp);
    f.node.style.width=`${size}px`; f.node.style.height=`${size*.54}px`;
    f.x=random(size/2,Math.max(size/2,s.width-size/2));
    f.y=-size-random(8,initial?Math.max(30,s.height*.58):Math.max(30,s.height*.22));
    f.baseSpeed=random(85,170)*clamp(s.height/650,.58,1.35);
    f.speed=f.baseSpeed*s.shardSpeed;
    f.angle=random(-42,30); f.spin=random(-24,24);
    f.node.classList.remove('is-hit'); drawFragment(f);
  }
  // Read the original SVG face polygons once. Hit testing uses their rotated
  // geometry rather than the transparent rectangular SVG bounding box.
  function prismPolygons(svg) {
    return [...svg.querySelectorAll('.hero-prism-material polygon')]
      .filter(p=>p.getAttribute('fill')!=='none')
      .map(p=>p.getAttribute('points').trim().split(/\s+/).map(pair=>pair.split(',').map(Number)));
  }
  function localPoint(f,x,y) {
    const a=-f.angle*Math.PI/180,c=Math.cos(a),q=Math.sin(a),dx=x-f.x,dy=y-f.y;
    return [(dx*c-dy*q)/f.size*208+104,(dx*q+dy*c)/(f.size*.54)*112+56];
  }
  const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
  // Segment vs polygon: returns earliest intersection fraction or Infinity.
  // Sweeping the projectile prevents fast lasers tunnelling through targets.
  function segmentPolygon(a,b,poly) {
    let inside=false,best=Infinity;const d=sub(b,a);
    for(let i=0,j=poly.length-1;i<poly.length;j=i++) {
      const p=poly[j],q=poly[i],edge=sub(q,p),offset=sub(p,a),den=cross(d,edge);
      if((p[1]>a[1])!==(q[1]>a[1]) && a[0]<(q[0]-p[0])*(a[1]-p[1])/(q[1]-p[1])+p[0])inside=!inside;
      if(Math.abs(den)<1e-9)continue;
      const t=cross(offset,edge)/den,u=cross(offset,d)/den;
      if(t>=0&&t<=1&&u>=0&&u<=1)best=Math.min(best,t);
    }
    return inside?0:best;
  }
  function hitFraction(f,b,dt) {
    // Translate the previous laser position into the current crystal frame.
    const a=localPoint(f,b.x,b.y+f.speed*dt),end=localPoint(f,b.x+b.vx*dt,b.y+b.vy*dt);
    return Math.min(...f.polygons.map(poly=>segmentPolygon(a,end,poly)));
  }
  function setScore(s,value) {
    s.score=value;scoreNode.textContent=String(value).padStart(6,'0');
    best=Math.max(best,readStored(BEST_KEY,0,Number.MAX_SAFE_INTEGER));
    if(value>best){best=value;store(BEST_KEY,best);}
    bestNode.textContent=String(best).padStart(6,'0');
  }
  function fire(s) {
    if(session!==s||s.paused||s.ended||s.lasers.length>=maxLasers)return;
    const angles=s.tripleTime>0?[0,-Math.PI/4,Math.PI/4]:[0];
    if(s.lasers.length+angles.length>maxLasers)return;
    for(const angle of angles){
      const node=document.createElement('i');node.className='game-laser';effects.append(node);
      const b={node,x:ship.x,y:ship.y-shipNode.offsetHeight*.43,vx:Math.sin(angle)*laserSpeed,vy:-Math.cos(angle)*laserSpeed};
      s.lasers.push(b);drawLaser(b);
    }
    s.audio?.play('laser');
  }
  function drawLaser(b) {b.node.style.transform=`translate3d(${b.x}px,${b.y}px,0) translate(-50%,-100%) rotate(${Math.atan2(b.vx,-b.vy)*180/Math.PI}deg)`;}
  function burst(s,x,y,destroyed) {
    const n=destroyed?12:4;
    for(let i=0;i<n&&s.particles.length<maxParticles;i++) {
      const node=document.createElement('i');node.className='game-spark';effects.append(node);
      const angle=random(0,Math.PI*2),speed=random(45,180),life=random(.16,.42);
      node.style.setProperty('--spark-color',['#69f5d0','#8cd8ff','#b49aff'][i%3]);
      s.particles.push({node,x,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life,maxLife:life});
      node.style.transform=`translate3d(${x}px,${y}px,0)`;
    }
  }
  // Shatter the actual glass SVG into sectors; every piece keeps its original
  // material, and all pieces start at the destroyed object's last position.
  const cuts=[['50% 50%, 0 0, 50% 0',-1,-1],['50% 50%, 50% 0, 100% 0, 100% 50%',1,-1],['50% 50%, 100% 50%, 100% 100%',1,.5],['50% 50%, 100% 100%, 50% 100%',.6,1],['50% 50%, 50% 100%, 0 100%, 0 50%',-1,1],['50% 50%, 0 50%, 0 0',-1,-.3]];
  function debrisDraw(p) {
    nodeTransform(p.node,p.x,p.y,p.angle);
    p.node.style.opacity=String(Math.min(1,p.life/p.maxLife*1.35));
  }
  function nodeTransform(node,x,y,angle=0) {node.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-50%) rotate(${angle}deg)`;}
  function addDebris(s,p) {
    if(s.debris.length>=MAX_DEBRIS)return;
    effects.append(p.node);s.debris.push(p);debrisDraw(p);
  }
  function shatter(s,f) {
    const source=f.node.querySelector('svg'),a=f.angle*Math.PI/180;
    for(const [cut,dx,dy] of cuts) {
      if(s.debris.length>=MAX_DEBRIS)break;
      const node=document.createElement('div');node.className='game-fragment game-shard';
      node.style.width=`${f.size}px`;node.style.height=`${f.size*.54}px`;
      const svg=copyPrism(source);svg.style.clipPath=`polygon(${cut})`;node.append(svg);
      const speed=random(70,160),life=random(.45,.85);
      addDebris(s,{node,x:f.x,y:f.y,angle:f.angle,spin:random(-125,125),vx:(dx*Math.cos(a)-dy*Math.sin(a))*speed,vy:(dx*Math.sin(a)+dy*Math.cos(a))*speed+f.speed*.24,life,maxLife:life});
    }
  }
  function shockwave(s,x,y,size,color) {
    const node=document.createElement('i');node.className='game-shockwave';node.style.width=`${size}px`;node.style.setProperty('--wave-color',color);
    const life=.42;addDebris(s,{node,x,y,angle:0,spin:0,vx:0,vy:0,life,maxLife:life,wave:true});
  }
  function enemyDeath(s,e) {
    burst(s,e.x,e.y,true);shockwave(s,e.x,e.y,e.size,'#d7a1ff');
    // Split the original drone artwork into its wings and core.
    for(const [cut,dx,dy] of cuts) {
      if(s.debris.length>=MAX_DEBRIS)break;
      const node=document.createElement('div');node.className=e===s.boss?'game-drone-debris game-warden-debris':'game-drone-debris';node.style.width=`${e.size}px`;
      const svg=e.node.querySelector('svg').cloneNode(true);svg.style.clipPath=`polygon(${cut})`;node.append(svg);
      const speed=random(70,145),life=random(.4,.7);
      addDebris(s,{node,x:e.x,y:e.y,angle:0,spin:random(-160,160),vx:dx*speed,vy:dy*speed,life,maxLife:life});
    }
  }
  function updateEffects(s,dt) {
    for(let i=s.particles.length-1;i>=0;i--) {
      const p=s.particles[i];p.life-=dt;
      if(p.life<=0){p.node.remove();s.particles.splice(i,1);continue;}
      p.x+=p.vx*dt;p.y+=p.vy*dt;
      p.node.style.transform=`translate3d(${p.x}px,${p.y}px,0)`;
      p.node.style.opacity=String(p.life/p.maxLife);
    }
    for(let i=s.debris.length-1;i>=0;i--) {
      const p=s.debris[i];p.life-=dt;
      if(p.life<=0){p.node.remove();s.debris.splice(i,1);continue;}
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.angle+=p.spin*dt;
      debrisDraw(p);if(p.wave)p.node.style.setProperty('--wave-scale',String(.5+2*(1-p.life/p.maxLife)));
    }
  }
  function drawPickup(p) {p.node.style.transform=`translate3d(${p.x}px,${p.y}px,0) translate(-50%,-50%)`;}
  function sizePickup(s,p) {
    const size=s.width<600?48:54;
    p.radius=size/2;
    p.node.style.setProperty('--pickup-size',`${size}px`);
  }
  function spawnPickup(s,kind) {
    const node=document.createElement('div');node.className='game-pickup';node.dataset.kind=kind;
    node.innerHTML=`<svg viewBox="0 0 32 32" aria-hidden="true">${pickupArt[kind]}</svg><span>${{heart:'+1 LIFE',shield:'SUPER SHIELD',triple:'TRIPLE SHOT'}[kind]}</span>`;
    pickupField.append(node);
    const p={node,kind,speed:clamp(s.height*.14,55,115)};
    sizePickup(s,p);
    const margin=Math.min(p.radius+8,s.width/2);
    p.x=random(margin,s.width-margin);p.y=-p.radius-19;
    s.pickups.push(p);drawPickup(p);return p;
  }
  function removePickup(s,p) {p.node.remove();s.pickups.splice(s.pickups.indexOf(p),1);}
  function applyPickup(s,p) {
    if(p.kind==='heart') {
      const old=s.life;s.life=Math.min(MAX_LIFE,s.life+1);s.notice=s.life>old?'+1 Leben':'Leben bereits voll';
    } else if(p.kind==='shield') {
      s.shieldTime=SUPER_SHIELD_DURATION;s.shieldHits=SUPER_SHIELD_HITS;s.superShield=true;s.notice='Super Shield · 3 Treffer';
    } else {s.tripleTime=TRIPLE_DURATION;s.notice='Triple Shot · 15 s';}
    s.noticeTime=2;s.audio?.play('shield-on');burst(s,p.x,p.y,true);removePickup(s,p);syncDefense(s);syncUpgrades(s);
  }
  function syncUpgrades(s) {
    const text=s.tripleTime>0?`TRIPLE SHOT · ${Math.ceil(s.tripleTime)} s`:'';
    if(upgradeNode.textContent!==text)upgradeNode.textContent=text;
    upgradeNode.hidden=!text;
    if(noticeNode.textContent!==s.notice)noticeNode.textContent=s.notice;
    noticeNode.hidden=s.noticeTime<=0;
  }
  function updatePickups(s,dt) {
    s.tripleTime=Math.max(0,s.tripleTime-dt);s.noticeTime=Math.max(0,s.noticeTime-dt);
    s.pickupTimer-=dt;
    if(s.pickupTimer<=0){
      if(s.pickups.length<2){spawnPickup(s,pickupOrder[s.pickupIndex++%pickupOrder.length]);s.pickupTimer=random(16,22);}
      else s.pickupTimer=1;
    }
    for(const p of [...s.pickups]){p.y+=p.speed*dt;if(p.y>s.height+p.radius+20)removePickup(s,p);else drawPickup(p);}
    syncUpgrades(s);
  }
  function syncDefense(s) {
    const active=s.shieldTime>0,ready=s.shieldCooldown<=0;
    shieldNode.hidden=!active;
    shieldNode.classList.toggle('is-super',active&&s.superShield);
    const superActive=active&&s.superShield;
    shieldButton.disabled=s.paused||s.ended||!ready||superActive;
    shieldButton.dataset.state=active?'active':ready?'ready':'cooldown';
    const status=active?`${s.shieldTime.toFixed(1)} s · ${s.shieldHits}×`:ready?'Bereit':`${Math.ceil(s.shieldCooldown)} s`;
    shieldButton.title=superActive?'Superschild aktiv – normaler Schild danach verfügbar, sobald geladen':ready?'Schild aktivieren (Rechtsklick / Q)':`Nächster Schild in ${Math.ceil(s.shieldCooldown)} s`;
    if(shieldStatus.textContent!==status)shieldStatus.textContent=status;
    const cooldownText=active?(ready?` · CD bereit`:` · CD ${Math.ceil(s.shieldCooldown)} s`):'';if(shieldCountdown.textContent!==cooldownText)shieldCountdown.textContent=cooldownText;
    shieldMeter.style.setProperty('--charge',`${100*(1-s.shieldCooldown/SHIELD_COOLDOWN)}%`);
    const lifeText=`${s.life} / ${MAX_LIFE}`;if(lifeNode.textContent!==lifeText)lifeNode.textContent=lifeText;
    lives.forEach((node,i)=>node.classList.toggle('is-lost',i>=s.life));
  }
  function activateShield(s) {
    if(session!==s||s.paused||s.ended||s.shieldCooldown>0||(s.superShield&&s.shieldTime>0))return;
    s.shieldTime=SHIELD_DURATION;s.shieldHits=1;s.superShield=false;s.shieldCooldown=SHIELD_COOLDOWN;syncDefense(s);s.audio?.play('shield-on');
  }
  function updateDefense(s,dt) {
    s.shieldTime=Math.max(0,s.shieldTime-dt);
    if(s.shieldTime<=0){s.shieldHits=0;s.superShield=false;}
    s.shieldCooldown=Math.max(0,s.shieldCooldown-dt);syncDefense(s);
  }
  // Drones enter from above, strafe in the upper arena, and fire aimed bolts.
  // All timing is simulation time so pause and tab switching freeze combat.
  function spawnEnemy(s,e,delay) {
    e.size=clamp(s.width*.055,42,76);
    e.x=random(e.size,Math.max(e.size,s.width-e.size));
    e.anchor=e.x; e.y=-e.size; e.hp=5; e.points=20; e.hitTime=0;
    e.age=0; e.delay=delay; e.cooldown=random(.8,1.5); e.phase=random(0,Math.PI*2);
    e.targetY=s.height*random(.16,.33); e.vy=0;
    e.node.dataset.hp='5'; e.node.style.width=`${e.size}px`;
    e.node.classList.remove('is-hit'); e.node.hidden=true; drawEnemy(e);
  }
  function drawEnemy(e) {
    e.node.style.transform=`translate3d(${e.x}px,${e.y}px,0) translate(-50%,-50%)`;
  }
  function enemyFire(s,e) {
    if(s.enemyShots.length>=maxEnemyShots)return;
    const node=document.createElement('i');node.className='game-enemy-laser';effects.append(node);
    const x=e.x,y=e.y+e.size*.25;
    const dx=ship.x-x,dy=Math.max(1,ship.y-y),length=Math.hypot(dx,dy)||1;
    const b={node,x,y,vx:dx/length*enemyShotSpeed,vy:dy/length*enemyShotSpeed};
    s.enemyShots.push(b);drawEnemyShot(b);s.audio?.play('enemy-laser');
  }
  function drawEnemyShot(b) {
    b.node.style.transform=`translate3d(${b.x}px,${b.y}px,0) translate(-50%,-50%) rotate(${-Math.atan2(b.vx,b.vy)*180/Math.PI}deg)`;
  }
  function syncBoss(s) {
    const b=s.boss;
    bossHud.hidden=!b;
    if(!b)return;
    bossMeter.value=b.hp;
    const phase=b.hp<=BOSS_HP/2?2:1;
    bossPhase.textContent=`PHASE ${phase} / 2 · ${b.hp} / ${BOSS_HP}`;
    b.node.dataset.phase=String(phase);
    b.node.dataset.hp=String(b.hp);
  }
  function sizeBoss(s,b) {
    b.size=Math.min(300,s.width*.48,s.height*.52);
    b.node.style.width=`${b.size}px`;
  }
  function startBoss(s) {
    // Replace the regular drone wave and reduce the crystal field for readable attacks.
    for(const e of s.enemies)e.node.remove();s.enemies=[];
    for(const shot of s.enemyShots)shot.node.remove();s.enemyShots=[];
    for(const f of s.fragments.splice(s.width<600?3:5))f.node.remove();
    const node=bossTemplate.content.firstElementChild.cloneNode(true);
    enemyField.append(node);
    const b={node,hp:BOSS_HP,points:BOSS_POINTS,x:s.width/2,y:0,age:0,hitTime:0,cooldown:1.5,arrived:false,attack:0};
    s.boss=b;sizeBoss(s,b);b.y=-b.size*.5;drawEnemy(b);
    levelNode.textContent='BOSS';levelNode.title='Aurora Warden';syncBoss(s);
    s.notice='Aurora Warden nähert sich';s.noticeTime=3;syncUpgrades(s);
  }
  function bossFire(s,b) {
    const x=b.x,y=b.y+b.size*.20;
    const aim=clamp(Math.atan2(ship.x-x,Math.max(1,ship.y-y)),-.85,.85);
    // Phase 1 alternates a single aimed bolt and a three-way fan.
    // Phase 2 uses a wider fan. All projectiles share the existing shield collision path.
    const phase=b.hp<=BOSS_HP/2?2:1;
    const offsets=phase===2?[-.48,-.24,0,.24,.48]:(b.attack++%2?[-.28,0,.28]:[0]);
    for(const offset of offsets){
      if(s.enemyShots.length>=maxEnemyShots)break;
      const angle=clamp(aim+offset,-1.18,1.18),node=document.createElement('i');
      node.className='game-enemy-laser game-boss-laser';effects.append(node);
      const speed=enemyShotSpeed*(phase===2?1.12:.9);
      const shot={node,x,y,vx:Math.sin(angle)*speed,vy:Math.cos(angle)*speed};
      s.enemyShots.push(shot);drawEnemyShot(shot);
    }
    s.audio?.play('enemy-laser');
  }
  function updateBoss(s,dt) {
    const b=s.boss;if(!b||!b.hp)return;
    b.age+=dt;
    const targetY=Math.max(34+b.size*.28,s.height*.20);
    b.y=Math.min(targetY,b.y+Math.max(75,s.height*.23)*dt);
    b.arrived=b.y>=targetY-.01;
    const phase=b.hp<=BOSS_HP/2?2:1;
    const range=Math.max(0,Math.min(s.width*.29,(s.width-b.size)/2-8));
    b.x=s.width/2+Math.sin(b.age*(phase===2?1.05:.65))*range;
    if(b.hitTime>0){b.hitTime-=dt;if(b.hitTime<=0)b.node.classList.remove('is-hit');}
    if(b.arrived){b.cooldown-=dt;if(b.cooldown<=0){bossFire(s,b);b.cooldown=phase===2?1.35:2.1;}}
    drawEnemy(b);
  }
  function defeatBoss(s,b) {
    setScore(s,s.score+b.points);s.audio?.play('drone-explosion');
    enemyDeath(s,b);shockwave(s,b.x,b.y,b.size*.8,'#75ffe0');b.node.remove();syncBoss(s);
    for(const shot of [...s.enemyShots,...s.lasers])shot.node.remove();
    s.enemyShots=[];s.lasers=[];
    s.won=true;s.ended=true;s.endTime=.85;clearInput(s);pauseButton.disabled=true;
    s.audio?.endMusic();showResult(s);resultTitle.textContent='Mission Complete.';syncDefense(s);
  }
  function updateEnemies(s,dt) {
    for(const e of s.enemies) {
      if(e.delay>0){e.delay-=dt;continue;}
      e.node.hidden=false; e.age+=dt;
      if(e.hitTime>0){e.hitTime-=dt;if(e.hitTime<=0)e.node.classList.remove('is-hit');}
      const oldY=e.y;
      if(e.age>12)e.y+=115*dt;
      else {
        e.y=Math.min(e.targetY,e.y+100*dt);
        e.x=clamp(e.anchor+Math.sin(e.age*1.6+e.phase)*Math.min(90,s.width*.15),e.size/2,s.width-e.size/2);
      }
      e.vy=dt?(e.y-oldY)/dt:0;
      if(e.y>s.height+e.size){spawnEnemy(s,e,random(1.5,3));continue;}
      if(e.y>e.size/2 && e.y<ship.y-e.size){e.cooldown-=dt;if(e.cooldown<=0){enemyFire(s,e);e.cooldown=random(1.5,2.4);}}
      drawEnemy(e);
    }
  }
  // Segment-circle intersection for compact drone/ship hitboxes. Unlike a
  // rectangle this ignores the transparent corners of the ship illustration.
  function segmentCircle(ax,ay,bx,by,x,y,r) {
    const dx=bx-ax,dy=by-ay,ox=ax-x,oy=ay-y;
    const c=ox*ox+oy*oy-r*r;if(c<=0)return 0;
    const a=dx*dx+dy*dy;if(a<1e-9)return Infinity;
    const b=2*(ox*dx+oy*dy),disc=b*b-4*a*c;
    if(disc<0)return Infinity;
    const t=(-b-Math.sqrt(disc))/(2*a);return t>=0&&t<=1?t:Infinity;
  }
  function crash(s) {
    if(s.invulnerable>0||s.ended)return;
    if(s.shieldTime>0) {
      s.shieldHits--;if(s.shieldHits<=0){s.shieldTime=0;s.superShield=false;}s.invulnerable=.18;s.audio?.play('shield-hit');
      shockwave(s,ship.x,ship.y,shieldNode.offsetWidth||shipNode.offsetWidth*1.45,'#68f6e2');
      burst(s,ship.x,ship.y,false);syncDefense(s);return;
    }
    s.life=Math.max(0,s.life-1);s.audio?.play('crash');
    s.invulnerable=1.0; s.crashTime=.38;
    shipNode.classList.add('is-crashed');
    crashNode.hidden=false;crashNode.style.opacity='1';crashNode.style.setProperty('--crash-scale','1');crashNode.style.transform=`translate3d(${ship.x}px,${ship.y}px,0) translate(-50%,-50%)`;
    burst(s,ship.x,ship.y,true);burst(s,ship.x,ship.y,true);syncDefense(s);
    if(!s.life) {
      s.ended=true;s.endTime=.85;clearInput(s);pauseButton.disabled=true;syncDefense(s);
      s.audio?.endMusic();showResult(s);
    }
  }
  function updateHazards(s,dt) {
    s.invulnerable=Math.max(0,s.invulnerable-dt);
    s.crashTime=Math.max(0,s.crashTime-dt);
    if(!s.crashTime){shipNode.classList.remove('is-crashed');crashNode.hidden=true;}
    else {crashNode.style.opacity=String(s.crashTime/.38);crashNode.style.setProperty('--crash-scale',String(1+(.38-s.crashTime)*3));}
    shipNode.classList.toggle('is-invulnerable',s.invulnerable>0);
    const radius=s.shieldTime>0?shieldNode.offsetWidth*.45:shipNode.offsetWidth*.23;
    for(const f of s.fragments) {
      if(s.invulnerable>0)break;
      if(Math.hypot(f.x-ship.x,f.y-ship.y)>f.size+radius)continue;
      // Circle sample plus nearest point on each rotated SVG face edge.
      const p=localPoint(f,ship.x,ship.y);
      const hit=f.polygons.some(poly=>{
        if(segmentPolygon(p,p,poly)===0)return true;
        return poly.some((q,i)=>{
          const next=poly[(i+1)%poly.length];
          const ax=(q[0]-p[0])*f.size/208,ay=(q[1]-p[1])*f.size*.54/112;
          const bx=(next[0]-p[0])*f.size/208,by=(next[1]-p[1])*f.size*.54/112;
          return segmentCircle(ax,ay,bx,by,0,0,radius)!==Infinity;
        });
      });
      if(hit){crash(s);spawn(s,f);}
    }
    for(const e of s.enemies)if(e.delay<=0&&s.invulnerable<=0&&Math.hypot(e.x-ship.x,e.y-ship.y)<radius+e.size*.35){crash(s);spawnEnemy(s,e,2);}
    for(let i=s.enemyShots.length-1;i>=0;i--) {
      const b=s.enemyShots[i],nx=b.x+b.vx*dt,ny=b.y+b.vy*dt;
      const hit=segmentCircle(b.x,b.y,nx,ny,ship.x,ship.y,(s.shieldTime>0?shieldNode.offsetWidth*.45:shipNode.offsetWidth*.23)+4)!==Infinity;
      if(hit)crash(s);
      if(hit||nx<-30||nx>s.width+30||ny>s.height+30){b.node.remove();s.enemyShots.splice(i,1);}
      else {b.x=nx;b.y=ny;drawEnemyShot(b);}
    }
  }
  function updateCombat(s,dt) {
    for(let i=s.lasers.length-1;i>=0;i--) {
      const b=s.lasers[i];let target=null,best=Infinity;
      for(const f of s.fragments) {
        if(f.y+f.size<0||f.y-f.size>s.height||Math.abs(b.x-f.x)>f.size*.8+Math.abs(b.vx*dt))continue;
        const t=hitFraction(f,b,dt);
        if(t<best){best=t;target=f;}
      }
      for(const e of s.enemies) {
        if(e.delay>0||e.y<0||e.y>s.height)continue;
        const t=segmentCircle(b.x,b.y+e.vy*dt,b.x+b.vx*dt,b.y+b.vy*dt,e.x,e.y,e.size*.36);
        if(t<best){best=t;target=e;}
      }
      for(const p of s.pickups){
        if(p.y+p.radius<0||p.y-p.radius>s.height)continue;
        const t=segmentCircle(b.x,b.y+p.speed*dt,b.x+b.vx*dt,b.y+b.vy*dt,p.x,p.y,p.radius);
        if(t<best){best=t;target=p;}
      }
      const boss=s.boss;
      if(boss?.hp>0 && boss.arrived){
        // Elliptical hull hitbox: central prism and wings, excluding empty corners.
        const ry=boss.size*.27,rx=boss.size*.43;
        const t=segmentCircle((b.x-boss.x)/rx,(b.y-boss.y)/ry,(b.x+b.vx*dt-boss.x)/rx,(b.y+b.vy*dt-boss.y)/ry,0,0,1);
        if(t<best){best=t;target=boss;}
      }
      if(target?.kind){applyPickup(s,target);}
      else if(target && target===boss){
        boss.hp--;syncBoss(s);
        if(!boss.hp){defeatBoss(s,boss);break;}
        s.audio?.play('drone-hit');burst(s,b.x+b.vx*dt*best,b.y+b.vy*dt*best,false);boss.hitTime=.12;boss.node.classList.add('is-hit');
      }
      else if(target) {
        target.hp--;target.node.dataset.hp=String(target.hp);
        if(target.hp===0){
          setScore(s,s.score+target.points);
          s.audio?.play(s.enemies.includes(target)?'drone-explosion':'glass-shatter');
          if(s.enemies.includes(target)){enemyDeath(s,target);spawnEnemy(s,target,random(1.3,2.8));}
          else {burst(s,b.x+b.vx*dt*best,b.y+b.vy*dt*best,false);shatter(s,target);spawn(s,target);}
        }
        else {s.audio?.play(s.enemies.includes(target)?'drone-hit':'glass-hit');burst(s,b.x+b.vx*dt*best,b.y+b.vy*dt*best,false);target.hitTime=.12;target.node.classList.add('is-hit');}
      } else {b.x+=b.vx*dt;b.y+=b.vy*dt;drawLaser(b);}
      if(target||b.y < -24||b.x < -24||b.x>s.width+24){b.node.remove();s.lasers.splice(i,1);}
    }
    updateEffects(s,dt);
  }
  function resize(s,initial=false) {
    const oldW=s.width,oldH=s.height;
    s.width=arena.clientWidth; s.height=arena.clientHeight;
    if (!s.width || !s.height) return;
    ship.x=oldW?ship.x*s.width/oldW:s.width*.5;

    bounds(s); drawShip();
    if (!initial && oldW && oldH && (oldW!==s.width||oldH!==s.height)) {
      s.pointer=null;
      for(const f of s.fragments) {
        f.x=clamp(f.x*s.width/oldW,0,s.width);
        f.y=f.y*s.height/oldH;drawFragment(f);
      }
      for(const p of s.pickups){sizePickup(s,p);const margin=Math.min(p.radius+8,s.width/2);p.x=clamp(p.x*s.width/oldW,margin,s.width-margin);p.y*=s.height/oldH;drawPickup(p);}
      // Remove transient shots on viewport change rather than teleport them.
      for(const e of s.enemies){e.x*=s.width/oldW;e.anchor*=s.width/oldW;e.y*=s.height/oldH;e.targetY*=s.height/oldH;drawEnemy(e);}
      if(s.boss?.hp>0){sizeBoss(s,s.boss);s.boss.x=s.width/2;s.boss.y=s.boss.arrived?Math.max(34+s.boss.size*.28,s.height*.20):Math.min(s.boss.y*s.height/oldH,s.height*.20);drawEnemy(s.boss);}
      effects.replaceChildren();s.lasers=[];s.particles=[];s.debris=[];s.enemyShots=[];crashNode.hidden=true;s.crashTime=0;
    }
  }
  function clearInput(s) {
    s.keys.clear();s.pointer=null;s.fireHeld=false;s.pointerFire=null;s.fireTimer=0;
  }
  function stopFrame(s) {if(s.frame!==null) cancelAnimationFrame(s.frame);s.frame=null;s.last=null;}
  function schedule(s) {
    if(session===s && !s.paused && (!s.ended||s.endTime>0) && !document.hidden && s.frame===null) s.frame=requestAnimationFrame(now=>tick(s,now));
  }
  function tick(s,now) {
    s.frame=null;
    if(session!==s || s.paused || document.hidden) {s.last=null;return;}
    const dt=s.last===null?0:Math.min(.05,Math.max(0,(now-s.last)/1000)); s.last=now;
    if(s.ended){
      s.endTime=Math.max(0,s.endTime-dt);updateEffects(s,dt);
      if(!s.won){crashNode.style.opacity=String(Math.max(0,s.endTime/.85));
      crashNode.style.setProperty('--crash-scale',String(1+(.85-s.endTime)*3));
      shipNode.style.opacity=String(Math.max(0,s.endTime/.85));}
      if(!s.endTime){crashNode.hidden=true;gameOver.hidden=false;restartButton.focus({preventScroll:true});}
      schedule(s);return;
    }
    updateDifficulty(s,dt);
    updateDefense(s,dt);
    updatePickups(s,dt);
    const held=new Set([...s.keys].map(key=>directions.get(key)));
    let dx=Number(held.has('right'))-Number(held.has('left'));
    const speed=clamp(Math.min(s.width,s.height)*.72,210,520);
    if(s.pointer && !dx) {
      dx=clamp((s.pointer.x-ship.x)/Math.max(1,speed*dt),-1,1);
      ship.x=s.pointer.x;
    } else ship.x+=dx*speed*dt;
    ship.bank+=(dx*12-ship.bank)*(1-Math.exp(-11*dt));
    bounds(s);drawShip();
    for(const f of s.fragments) {
      f.speed=f.baseSpeed*s.shardSpeed;
      f.y+=f.speed*dt;f.angle+=f.spin*dt;
      if(f.hitTime>0){f.hitTime-=dt;if(f.hitTime<=0)f.node.classList.remove('is-hit');}
      if(f.y>s.height+f.size)spawn(s,f);else drawFragment(f);
    }
    updateEnemies(s,dt);updateBoss(s,dt);
    updateCombat(s,dt);
    if(!s.ended){
      updateHazards(s,dt);
      s.fireTimer=Math.max(0,s.fireTimer-dt);
      if(!s.ended&&(s.fireHeld||s.pointerFire!==null)&&s.fireTimer<=0){fire(s);s.fireTimer=.16;}
    }
    schedule(s);
  }
  function setPaused(s,value) {
    if(session!==s||s.ended)return;
    s.paused=value;clearInput(s);stopFrame(s);s.audio?.setPaused(value);
    pauseButton.textContent=value?'▶ Weiter':'Ⅱ Pause';
    pauseButton.setAttribute('aria-pressed',String(value));pausedLabel.hidden=!value;syncDefense(s);
    if(!value) schedule(s);
  }
  function signalMode(active) {
    body.classList.toggle('aurora-game-active',active);
    root.classList.toggle('aurora-game-lock',active);
    document.dispatchEvent(new CustomEvent('portfolio:game-mode',{detail:active}));
  }
  function finish() {
    const s=session;
    if(!s)return;
    session=null;stopFrame(s);s.audio?.dispose();s.controller.abort();s.observer?.disconnect();
    clearInput(s);field.replaceChildren();enemyField.replaceChildren();pickupField.replaceChildren();bossHud.hidden=true;upgradeNode.hidden=true;noticeNode.hidden=true;effects.replaceChildren();crashNode.hidden=true;shipNode.classList.remove('is-crashed','is-invulnerable');shipNode.style.removeProperty('opacity');shieldNode.hidden=true;gameOver.hidden=true;pauseButton.disabled=false;signalMode(false);
    if(dialog.open)dialog.close();
    window.scrollTo({left:s.scrollX,top:s.scrollY,behavior:'instant'});
    if(s.returnFocus?.isConnected)s.returnFocus.focus({preventScroll:true});
  }
  function enter() {
    if(session || dialog.open || body.dataset.focus!=='interactive')return;
    const sources=[...document.querySelectorAll('.aurora-viewport .hero-prism')];
    if(!sources.length)return;
    const s={controller:new AbortController(),frame:null,last:null,paused:false,elapsed:0,level:-1,shardSpeed:.85,keys:new Set(),pointer:null,fragments:[],enemies:[],enemyShots:[],invulnerable:0,crashTime:0,life:MAX_LIFE,shieldTime:0,shieldCooldown:0,shieldHits:0,superShield:false,tripleTime:0,pickups:[],pickupTimer:12,pickupIndex:0,notice:"",noticeTime:0,ended:false,won:false,boss:null,endTime:0,lasers:[],particles:[],debris:[],score:0,fireHeld:false,pointerFire:null,fireTimer:0,width:0,height:0,returnFocus:start,scrollX:window.scrollX,scrollY:window.scrollY};
    best=Math.max(best,readStored(BEST_KEY,0,Number.MAX_SAFE_INTEGER));s.startBest=best;session=s;
    const listen=(target,type,fn,options={})=>target.addEventListener(type,fn,{...options,signal:s.controller.signal});
    try {
      dialog.showModal(); signalMode(true);
      s.audio=window.createAuroraAudio?.(syncSound,syncMusicStatus);
      musicSlider.value=String(musicVolume);syncMusicStatus('loading');
      if(s.audio){s.audio.setMuted(soundMuted);s.audio.setMusicVolume(musicVolume);s.audio.start();}else {syncSound('unavailable');syncMusicStatus('unavailable');}
      resultTitle.textContent="Game Over.";bossHud.hidden=true;resize(s,true);ship.bank=0;drawShip();setScore(s,0);syncDefense(s);syncUpgrades(s);updateDifficulty(s,0);
      const count=s.width<600?7:clamp(Math.round(s.width/105),9,16);
      for(let i=0;i<count;i++) {
        const node=document.createElement('div');node.className='game-fragment';
        node.append(copyPrism(sources[(i+2)%sources.length]));field.append(node);
        const f={node,polygons:prismPolygons(node.querySelector("svg"))};s.fragments.push(f);spawn(s,f,true,i);
      }
      if('ResizeObserver' in window) {s.observer=new ResizeObserver(()=>{if(session===s)resize(s);});s.observer.observe(arena);}
      else listen(window,'resize',()=>resize(s));
      listen(window,'keydown',e=>{
        if(e.key==='Escape'){e.preventDefault();finish();return;}
        if(e.key.toLowerCase()==='m'&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey){e.preventDefault();toggleSound(s);return;}
        if(e.target===musicSlider)return;
        if(s.ended)return;
        if(e.key.toLowerCase()==='p' && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey){e.preventDefault();setPaused(s,!s.paused);return;}
        const key=e.key.toLowerCase();
        if(e.altKey||e.ctrlKey||e.metaKey)return;
        if(key==='q'&&!e.repeat){e.preventDefault();activateShield(s);return;}
        if(['arrowup','arrowdown','w','s'].includes(key) && !e.target.closest?.('button')){e.preventDefault();return;}
        if(directions.has(key)){e.preventDefault();if(!s.paused){s.pointer=null;s.keys.add(key);}}
        if(e.code==='Space' && !e.target.closest?.('button')){e.preventDefault();if(!s.paused&&!e.repeat){s.fireHeld=true;if(s.fireTimer<=0){fire(s);s.fireTimer=.16;}}}
      });
      listen(window,'keyup',e=>{s.keys.delete(e.key.toLowerCase());if(e.code==='Space')s.fireHeld=false;});
      listen(window,'blur',()=>setPaused(s,true));
      listen(document,'visibilitychange',()=>{if(document.hidden){s.audio?.setPaused(true);if(s.ended)stopFrame(s);else setPaused(s,true);}else if(s.ended)schedule(s);});
      listen(reduced,'change',e=>{if(e.matches)setPaused(s,true);});
      const point=e=>{const r=arena.getBoundingClientRect();return {id:e.pointerId,x:e.clientX-r.left};};
      function follow(e) {
        s.pointer=point(e);s.keys.clear();
        const oldX=ship.x;ship.x=s.pointer.x;bounds(s);
        ship.bank=clamp((ship.x-oldX)*.55,-12,12);drawShip();
      }
      listen(arena,'pointerdown',e=>{
        if(s.paused||s.ended||!e.isPrimary||e.pointerType==='mouse')return;
        s.audio?.unlock();
        if(e.button===2){e.preventDefault();activateShield(s);return;}
        if(e.button!==0)return;
        e.preventDefault();arena.focus({preventScroll:true});follow(e);
        s.pointerFire=e.pointerId;if(s.fireTimer<=0){fire(s);s.fireTimer=.16;}
        arena.setPointerCapture(e.pointerId);
      });
      // Mouse buttons are independent: right click also works while left is held.
      listen(arena,'mousedown',e=>{
        if(s.paused||s.ended||e.sourceCapabilities?.firesTouchEvents)return;
        if(e.button!==0&&e.button!==2)return;
        e.preventDefault();s.audio?.unlock();
        if(e.button===2){activateShield(s);return;}
        arena.focus({preventScroll:true});follow(e);s.pointerFire='mouse';
        if(s.fireTimer<=0){fire(s);s.fireTimer=.16;}
      });
      listen(arena,'pointermove',e=>{
        if(e.pointerType==='mouse'&&!(e.buttons&1)&&s.pointerFire==='mouse')s.pointerFire=null;
        if(!s.paused&&!s.ended&&e.isPrimary&&(e.pointerType==='mouse'||s.pointer?.id===e.pointerId))follow(e);
      });
      listen(arena,'contextmenu',e=>e.preventDefault());
      listen(arena,'pointerleave',e=>{if(e.pointerType==='mouse')s.pointer=null;});
      const release=e=>{
        if(e.pointerType==='mouse'&&s.pointerFire==='mouse'&&(e.type==='pointercancel'||(e.type==='pointerup'&&!(e.buttons&1))))s.pointerFire=null;
        if(s.pointerFire===e.pointerId&&(e.type!=='pointerup'||e.button===0||!(e.buttons&1)))s.pointerFire=null;
        if(e.pointerType!=='mouse'&&s.pointer?.id===e.pointerId)s.pointer=null;
      };
      for(const type of ['pointerup','pointercancel'])listen(window,type,release);
      listen(arena,'lostpointercapture',release);
      // Mouseup also covers releasing left while right is still held (pointerup only fires on the last button).
      listen(window,'mouseup',e=>{if(e.button===0&&s.pointerFire==='mouse')s.pointerFire=null;});
      setPaused(s,reduced.matches);arena.focus({preventScroll:true});
    } catch(error) {finish();console.error('Aurora Assault could not start',error);}
  }
  musicSlider.addEventListener('input',()=>{musicVolume=Number(musicSlider.value);store(MUSIC_KEY,musicVolume);session?.audio?.setMusicVolume(musicVolume);});
  start.addEventListener('click',enter);
  soundButton.addEventListener('click',()=>{if(session){toggleSound(session);if(!session.ended)arena.focus({preventScroll:true});}});
  shieldButton.addEventListener('click',()=>{if(session){activateShield(session);arena.focus({preventScroll:true});}});
  restartButton.addEventListener('click',()=>{if(session?.ended){finish();enter();}});
  exitButton.addEventListener('click',finish);
  pauseButton.addEventListener('click',()=>{if(session)setPaused(session,!session.paused);});
  dialog.addEventListener('cancel',e=>{e.preventDefault();finish();});
  dialog.addEventListener('close',()=>{if(!dialog.open)finish();});
})();
