(() => {
  "use strict";
  const hero = document.querySelector(".hero");
  if (!hero || hero.classList.contains("has-free-drift")) return;
  // Motion tuning: pixels per second, independent of the slideshow.
  const MIN_SPEED = 8;
  const MAX_SPEED = 16;
  const TURN_RESPONSE = 0.85;
  const random = (min, max) => min + Math.random() * (max - min);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = matchMedia("(max-width: 900px)");
  const layer = document.createElement("div");
  layer.className = "hero-drift-layer";
  layer.setAttribute("aria-hidden", "true");
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "hero-drift-toggle";
  toggle.textContent = "II Hintergrund pausieren";
  toggle.setAttribute("aria-label", "Hintergrundanimation pausieren");
  toggle.title = toggle.getAttribute("aria-label");
  // Six flat glass sheets and four faceted pieces, clustered at the edges.
  // Overlapping motion regions create layered glass without crowding the center.
  const specs = [
    { kind: "flat", w: "clamp(310px, 43vw, 744px)", h: "clamp(141px, 19.3vw, 342px)", x: .025, y: .045, opacity: .53, depth: .68, zone: [0, .16, 0, .18], angle: -12, outer: true },
    { kind: "fold", w: "clamp(328px, 42vw, 750px)", h: "clamp(156px, 21.8vw, 374px)", x: .96, y: .98, opacity: .55, depth: .63, zone: [.83, 1, .82, 1], angle: -9, outer: true },
    { kind: "shard", w: "clamp(95px, 12vw, 205px)", h: "clamp(45px, 6vw, 100px)", x: .105, y: .13, opacity: .62, depth: 1.12, zone: [0, .24, 0, .25], angle: -18 },
    { kind: "flatTip", w: "clamp(156px, 24vw, 396px)", h: "clamp(71px, 10vw, 163px)", x: .95, y: .055, opacity: .51, depth: .76, zone: [.78, 1, 0, .18], angle: -8, outer: true },
    { kind: "flat", w: "clamp(205px, 29.3vw, 498px)", h: "clamp(95px, 13.2vw, 227px)", x: .89, y: .96, opacity: .45, depth: .78, zone: [.76, 1, .84, 1], angle: -22, outer: true },
    { kind: "flatTip", w: "clamp(85px, 12vw, 205px)", h: "clamp(36px, 5vw, 80px)", x: .17, y: .94, opacity: .57, depth: 1.1, zone: [.04, .38, .82, 1], angle: -15 },
    { kind: "plane", w: "clamp(76px, 9vw, 155px)", h: "clamp(34px, 4vw, 72px)", x: .47, y: .065, opacity: .67, depth: .9, zone: [.27, .66, 0, .15], angle: -12 },
    { kind: "flat", w: "clamp(235px, 32vw, 560px)", h: "clamp(100px, 14vw, 250px)", x: .055, y: .98, opacity: .40, depth: .69, zone: [0, .19, .88, 1], angle: 16, outer: true },
    { kind: "plane", w: "clamp(185px, 25vw, 440px)", h: "clamp(85px, 12vw, 208px)", x: .985, y: .14, opacity: .40, depth: .73, zone: [.88, 1, 0, .27], angle: -25, outer: true },
    { kind: "flatTip", w: "clamp(145px, 20vw, 350px)", h: "clamp(58px, 8vw, 138px)", x: .095, y: .015, opacity: .36, depth: .83, zone: [0, .22, 0, .13], angle: 8, outer: true }
  ];
  const geometry = {
    flat: { front: "37,4 204,4 168,106 3,106", edge: "3,106 37,4 204,4", glint: [168,106] },
    flatTip: { front: "55,8 205,1 148,103 3,110", edge: "3,110 55,8 205,1", glint: [55,8] },
    plane: { front: "18,13 194,3 165,83 3,96", side: "3,96 165,83 175,94 12,108", bevel: "194,3 201,12 175,94 165,83", edge: "3,96 18,13 194,3", glint: [18,13] },
    fold: { front: "3,16 184,3 141,61 22,94", side: "22,94 141,61 189,39 159,108", bevel: "184,3 201,14 189,39 141,61", edge: "3,16 184,3 141,61", glint: [141,61] },
    shard: { front: "38,20 199,3 151,76 3,100", side: "3,100 151,76 163,86 13,108", bevel: "199,3 204,13 163,86 151,76", edge: "3,100 38,20 199,3", glint: [38,20] }
  };
  // Spectral glass: material only. Motion, sizes and positions stay untouched.
  const palettes = {
    cyan: ["#53d9ff", "#3488d9", "#8f9cff", "#c9f6ff"],
    violet: ["#7899ff", "#5445b7", "#e37be9", "#d8bbff"],
    rose: ["#9a8cff", "#733b9a", "#ff8ade", "#ffe0fa"],
    blue: ["#6ebcff", "#285bba", "#a393ff", "#bceaff"]
  };
  const materialOrder = ["cyan", "cyan", "violet", "rose", "violet", "blue", "violet", "violet", "blue", "cyan"];
  function makeGlass(kind, i) {
    const g = geometry[kind], id = `hero-prism-${i}`;
    const flat = !g.side;
    const [cool, body, warm, shine] = palettes[materialOrder[i]];
    const [gx, gy] = g.glint;
    const vertices = g.front.split(" ").map(point => point.split(",").map(Number));
    const corner = vertices.reduce((best, point, j) => Math.hypot(point[0]-gx, point[1]-gy) < best.distance ? {j, distance: Math.hypot(point[0]-gx, point[1]-gy)} : best, {j:0, distance:Infinity}).j;
    const p = vertices[corner], prev = vertices[(corner + vertices.length - 1) % vertices.length], next = vertices[(corner + 1) % vertices.length];
    const toward = (q, t) => `${p[0]+(q[0]-p[0])*t},${p[1]+(q[1]-p[1])*t}`;
    const highlight = `${toward(prev,.63)} ${p.join(",")} ${toward(next,.72)}`;
    return `<svg class="hero-prism" viewBox="0 0 208 112" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" focusable="false" aria-hidden="true">
      <defs>
        <linearGradient id="${id}-front" x1="0%" y1="0%" x2="100%" y2="100%"><stop stop-color="${cool}" stop-opacity=".64"/><stop offset=".37" stop-color="${body}" stop-opacity=".32"/><stop offset=".68" stop-color="#111b35" stop-opacity=".24"/><stop offset="1" stop-color="${warm}" stop-opacity=".38"/></linearGradient>
        <linearGradient id="${id}-side" x1="0%" y1="0%" x2="100%" y2="100%"><stop stop-color="${cool}" stop-opacity=".5"/><stop offset=".55" stop-color="${body}" stop-opacity=".22"/><stop offset="1" stop-color="${warm}" stop-opacity=".37"/></linearGradient>
        <linearGradient id="${id}-edge" x1="0%" y1="0%" x2="100%" y2="100%"><stop stop-color="${cool}" stop-opacity=".92"/><stop offset=".39" stop-color="${shine}" stop-opacity=".58"/><stop offset=".63" stop-color="${body}" stop-opacity=".35"/><stop offset="1" stop-color="${warm}" stop-opacity=".98"/></linearGradient>
        <radialGradient id="${id}-light" gradientUnits="userSpaceOnUse" cx="${gx}" cy="${gy}" r="76"><stop stop-color="${shine}" stop-opacity=".68"/><stop offset=".2" stop-color="${cool}" stop-opacity=".60"/><stop offset=".64" stop-color="${body}" stop-opacity=".16"/><stop offset="1" stop-color="${body}" stop-opacity="0"/></radialGradient>
        <radialGradient id="${id}-bounce" gradientUnits="userSpaceOnUse" cx="${208-gx}" cy="${112-gy}" r="105"><stop stop-color="${warm}" stop-opacity=".50"/><stop offset=".48" stop-color="${warm}" stop-opacity=".16"/><stop offset="1" stop-color="${warm}" stop-opacity="0"/></radialGradient>
        <linearGradient id="${id}-rim" gradientUnits="userSpaceOnUse" x1="${p[0]}" y1="${p[1]}" x2="${(prev[0]+next[0])/2}" y2="${(prev[1]+next[1])/2}"><stop stop-color="${shine}" stop-opacity="1"/><stop offset=".38" stop-color="${cool}" stop-opacity=".85"/><stop offset="1" stop-color="${cool}" stop-opacity="0"/></linearGradient>
        <filter id="${id}-halo" x="-30%" y="-45%" width="160%" height="190%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="3.1"/></filter>
      </defs>
      <polygon points="${g.front}" fill="url(#${id}-front)"/>
      ${flat ? "" : `<polygon points="${g.side}" fill="url(#${id}-side)" stroke="${cool}" stroke-opacity=".34" stroke-width=".65" vector-effect="non-scaling-stroke"/>
      <polygon points="${g.bevel}" fill="url(#${id}-side)" stroke="${warm}" stroke-opacity=".49" stroke-width=".75" vector-effect="non-scaling-stroke"/>`}
      <polygon points="${g.front}" fill="url(#${id}-light)"/>
      <polygon points="${g.front}" fill="url(#${id}-bounce)"/>
      <polygon points="${g.front}" fill="none" stroke="url(#${id}-edge)" stroke-width="1.1" vector-effect="non-scaling-stroke"/>
      <polyline points="${highlight}" fill="none" stroke="url(#${id}-rim)" stroke-width="4.6" stroke-linejoin="bevel" filter="url(#${id}-halo)"/>
      <polyline points="${highlight}" fill="none" stroke="url(#${id}-rim)" stroke-width="2.0" stroke-linejoin="bevel" vector-effect="non-scaling-stroke"/>
    </svg>`;
  }
  let width = 0, height = 0, frame = null, last = 0;
  let visible = true, paused = false;
  const shapes = specs.map((spec, i) => {
    const node = document.createElement("div");
    node.className = "hero-drift-shape";
    node.dataset.dimension = geometry[spec.kind].side ? "3d" : "2d";
    node.style.setProperty("--drift-width", spec.w);
    node.style.setProperty("--drift-height", spec.h);
    node.style.setProperty("--drift-opacity", spec.opacity);
    node.innerHTML = makeGlass(spec.kind, i);
    layer.append(node);
    const spatial = node.dataset.dimension === "3d";
    const outer = Boolean(spec.outer);
    // Independent smooth oscillations; larger outer pieces rotate more slowly.
    return { node, spec, x: 0, y: 0, vx: 0, vy: 0,
      phase: random(0, Math.PI * 2), rotationPhase: random(0, Math.PI * 2),
      rotationRate: random(outer ? .12 : .16, outer ? .19 : .25),
      rotationAmplitude: spatial ? random(7, 10) : random(4, 7),
      tiltRate: random(.11, .19), speed: random(MIN_SPEED, MAX_SPEED), tx: 0, ty: 0 };
  });
  // Random destinations mostly stay in each object's edge region.
  // Regions overlap by design; there is no collision avoidance.
  function pickTarget(s) {
    const [xmin, xmax, ymin, ymax] = s.spec.zone;
    let tx, ty;
    for (let attempt = 0; attempt < 8; attempt++) {
      tx = width * random(xmin, xmax);
      ty = height * random(ymin, ymax);
      if (Math.hypot(tx - s.x, ty - s.y) > Math.min(width, height) * .10) break;
    }
    s.tx = tx; s.ty = ty;
    // Retain individual speed and rotation phase across each trip.
  }
  function draw(s) {
    const angle = s.spec.angle + Math.sin(s.rotationPhase) * s.rotationAmplitude;
    s.node.style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0) translate(-50%, -50%) rotate(${angle.toFixed(2)}deg)`;
    s.node.firstElementChild.style.transform = s.node.dataset.dimension === "3d"
      ? `perspective(900px) rotateX(${(Math.sin(s.phase) * 11).toFixed(2)}deg) rotateY(${(Math.cos(s.phase * .8) * 14).toFixed(2)}deg)`
      : "none";
  }
  function resize() {
    const w = hero.clientWidth, h = hero.clientHeight;
    if (!w || !h || (w === width && h === height)) return;
    const oldW = width, oldH = height;
    width = w; height = h;
    shapes.forEach(s => {
      s.x = oldW ? s.x / oldW * width : s.spec.x * width;
      s.y = oldH ? s.y / oldH * height : s.spec.y * height;
      pickTarget(s); draw(s);
    });
  }
  function tick(now) {
    frame = null;
    if (!canRun()) { last = 0; return; }
    const dt = last ? Math.min((now - last) / 1000, .05) : 0;
    last = now;
    const count = mobile.matches ? 2 : shapes.length;
    for (const s of shapes.slice(0, count)) {
      let dx = s.tx - s.x, dy = s.ty - s.y, distance = Math.hypot(dx, dy);
      if (distance < 15) { pickTarget(s); dx = s.tx - s.x; dy = s.ty - s.y; distance = Math.hypot(dx, dy); }
      const speed = s.speed * s.spec.depth * (mobile.matches ? .7 : 1);
      const response = 1 - Math.exp(-TURN_RESPONSE * dt);
      s.vx += (dx / Math.max(distance, 1) * speed - s.vx) * response;
      s.vy += (dy / Math.max(distance, 1) * speed - s.vy) * response;
      s.x = clamp(s.x + s.vx * dt, 0, width);
      s.y = clamp(s.y + s.vy * dt, 0, height);
      s.rotationPhase += dt * s.rotationRate;
      s.phase += dt * s.tiltRate;
      draw(s);
    }
    frame = requestAnimationFrame(tick);
  }
  function canRun() { return !paused && !reduced.matches && visible && !document.hidden && width > 0 && height > 0; }
  function sync() {
    if (canRun()) { if (frame === null) { last = 0; frame = requestAnimationFrame(tick); } }
    else if (frame !== null) { cancelAnimationFrame(frame); frame = null; last = 0; }
  }
  toggle.addEventListener("click", () => {
    paused = !paused;
    toggle.textContent = paused ? "> Hintergrund abspielen" : "II Hintergrund pausieren";
    toggle.setAttribute("aria-label", paused ? "Hintergrundanimation abspielen" : "Hintergrundanimation pausieren");
    toggle.title = toggle.getAttribute("aria-label");
    sync();
  });
  hero.prepend(layer);
  hero.append(toggle);
  hero.classList.add("has-free-drift");
  resize();
  if ("ResizeObserver" in window) new ResizeObserver(() => { resize(); sync(); }).observe(hero);
  else window.addEventListener("resize", () => { resize(); sync(); });
  if ("IntersectionObserver" in window) new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(hero);
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
  mobile.addEventListener("change", sync);
  sync();
})();
