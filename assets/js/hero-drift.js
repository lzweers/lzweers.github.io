(() => {
  "use strict";
  const hero = document.querySelector(".hero");
  if (!hero || hero.classList.contains("has-free-drift")) return;
  const continuum = document.body.classList.contains("aurora-continuum");
  // Motion tuning: pixels per second, independent of the slideshow.
  const DRIFT_SPEED_SCALE = 0.82;
  const ROTATION_RATE_SCALE = 1.15;
  const ROTATION_AMPLITUDE_SCALE = 1.15;
  // v2.10.3: tune only Z rotation, relative to Soft Motion.
  const OUTER_ROTATION_RATE_SCALE = 0.85;
  const INNER_ROTATION_RATE_SCALE = 1.15;
  const INNER_ROTATION_AMPLITUDE_SCALE = 1.12;
  const MIN_SPEED = 8 * DRIFT_SPEED_SCALE;
  const MAX_SPEED = 16 * DRIFT_SPEED_SCALE;
  const TURN_RESPONSE = 0.85;
  const random = (min, max) => min + Math.random() * (max - min);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = matchMedia("(max-width: 900px)");
  const layer = document.createElement("div");
  layer.className = "hero-drift-layer";
  if (continuum) layer.classList.add("aurora-viewport");
  layer.setAttribute("aria-hidden", "true");
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "hero-drift-toggle";
  toggle.textContent = "II Hintergrund pausieren";
  toggle.setAttribute("aria-label", "Hintergrundanimation pausieren");
  toggle.title = toggle.getAttribute("aria-label");
  // v2.10.1: original motion coordinates and ranges, v2.10 visual material.
  // Geometry, size and opacity are visual properties and remain unchanged.
  const specs = [
    { kind: "flat", w: "clamp(245px, 29vw, 520px)", h: "clamp(106px, 13vw, 235px)", x: .025, y: .045, opacity: .76, depth: .68, zone: [0, .16, 0, .18], angle: -12, outer: true },
    { kind: "fold", w: "clamp(315px, 40vw, 710px)", h: "clamp(156px, 21vw, 355px)", x: .96, y: .98, opacity: .70, depth: .63, zone: [.83, 1, .82, 1], angle: -9, outer: true },
    { kind: "shard", w: "clamp(95px, 12vw, 205px)", h: "clamp(45px, 6vw, 100px)", x: .105, y: .13, opacity: .94, depth: 1.12, zone: [0, .24, 0, .25], angle: -18 },
    { kind: "flatTip", w: "clamp(156px, 24vw, 396px)", h: "clamp(71px, 10vw, 163px)", x: .95, y: .055, opacity: .83, depth: .76, zone: [.78, 1, 0, .18], angle: -8, outer: true },
    { kind: "flat", w: "clamp(205px, 29.3vw, 498px)", h: "clamp(95px, 13.2vw, 227px)", x: .89, y: .96, opacity: .79, depth: .78, zone: [.76, 1, .84, 1], angle: -22, outer: true },
    { kind: "shard", w: "clamp(85px, 12vw, 205px)", h: "clamp(36px, 5vw, 88px)", x: .17, y: .94, opacity: .94, depth: 1.1, zone: [.04, .38, .82, 1], angle: -15 },
    { kind: "plane", w: "clamp(76px, 9vw, 155px)", h: "clamp(34px, 4vw, 72px)", x: .47, y: .065, opacity: .94, depth: .9, zone: [.27, .66, 0, .15], angle: -12 },
    { kind: "flat", w: "clamp(235px, 32vw, 560px)", h: "clamp(100px, 14vw, 250px)", x: .055, y: .98, opacity: .68, depth: .69, zone: [0, .19, .88, 1], angle: 16, outer: true },
    { kind: "plane", w: "clamp(185px, 25vw, 440px)", h: "clamp(85px, 12vw, 208px)", x: .985, y: .14, opacity: .19, depth: .73, zone: [.88, 1, 0, .27], angle: -25, outer: true },
    { kind: "flatTip", w: "clamp(145px, 17vw, 300px)", h: "clamp(50px, 7vw, 114px)", x: .095, y: .015, opacity: .16, depth: .83, zone: [0, .22, 0, .13], angle: 8, outer: true }
  ];
  // Four additional edge fragments; original ten and motion scales retained.
  if (continuum) specs.push(
    { kind: "flatTip", w: "clamp(120px, 22vw, 350px)", h: "clamp(65px, 12vw, 175px)", x: .018, y: .57, opacity: .46, depth: .72, zone: [0,.08,.42,.70], angle: -14, outer: true },
    { kind: "shard", w: "clamp(90px, 14vw, 215px)", h: "clamp(45px, 7vw, 103px)", x: .96, y: .57, opacity: .52, depth: 1.04, zone: [.91,1,.43,.70], angle: -17 },
    { kind: "flat", w: "clamp(110px, 18vw, 300px)", h: "clamp(54px, 9vw, 145px)", x: .015, y: .33, opacity: .29, depth: .66, zone: [0,.06,.25,.42], angle: -16, outer: true },
    { kind: "plane", w: "clamp(85px, 11vw, 165px)", h: "clamp(38px, 5vw, 76px)", x: .985, y: .76, opacity: .30, depth: .94, zone: [.95,1,.71,.82], angle: -15 }
  );
  const geometry = {
    flat: { front: "37,4 204,4 168,106 3,106", edge: "3,106 37,4 204,4", glint: [168,106] },
    flatTip: { front: "55,8 205,1 148,103 3,110", edge: "3,110 55,8 205,1", glint: [55,8] },
    plane: { front: "18,13 194,3 165,83 3,96", side: "3,96 165,83 175,94 12,108", bevel: "194,3 201,12 175,94 165,83", edge: "3,96 18,13 194,3", glint: [18,13] },
    fold: { front: "3,16 184,3 141,61 22,94", side: "22,94 141,61 189,39 159,108", bevel: "184,3 201,14 189,39 141,61", edge: "3,16 184,3 141,61", glint: [141,61] },
    shard: { front: "38,20 199,3 151,76 3,100", side: "3,100 151,76 163,86 13,108", bevel: "199,3 204,13 163,86 151,76", edge: "3,100 38,20 199,3", glint: [38,20] }
  };
  // Prismatic glass: separate face, bevel, and corner lighting.
  const palettes = {
    cyan: ["#25bfff", "#245caa", "#657aff", "#d8f6ff"],
    violet: ["#657aff", "#39308e", "#9256ff", "#eee5ff"],
    rose: ["#8860ff", "#57267d", "#b44bfa", "#f5e5ff"],
    blue: ["#3d9dff", "#244eaa", "#9271ff", "#e0f0ff"]
  };
  const materialOrder = ["cyan", "blue", "blue", "rose", "cyan", "blue", "violet", "rose", "blue", "cyan", "violet", "blue", "rose", "cyan"];
  // Emerald reflections on selected pieces only; the original blue/violet light
  // stays on the primary corner. Stable across all three portfolio focuses.
  const emeraldPieces = new Set([1, 2, 3, 5, 11, 13]);
  const emerald = { rim: "#28ff9c", glint: "#d8ffec" };
  function makeGlass(kind, i) {
    const g = geometry[kind], id = `hero-prism-${i}`;
    const flat = !g.side;
    const [cool, body, warm, shine] = palettes[materialOrder[i]];
    const [gx, gy] = g.glint;
    const vertices = g.front.split(" ").map(point => point.split(",").map(Number));
    const corner = vertices.reduce((best, point, j) => Math.hypot(point[0]-gx, point[1]-gy) < best.distance ? {j, distance: Math.hypot(point[0]-gx, point[1]-gy)} : best, {j:0, distance:Infinity}).j;
    const p = vertices[corner], prev = vertices[(corner + vertices.length - 1) % vertices.length], next = vertices[(corner + 1) % vertices.length];
    const green = emeraldPieces.has(i);
    const opposite = (corner + 2) % vertices.length;
    const e = vertices[opposite];
    const ePrev = vertices[(opposite + vertices.length - 1) % vertices.length];
    const eNext = vertices[(opposite + 1) % vertices.length];
    const secondary = green ? emerald.rim : (i === 0 || i === 4 || i === 9 ? cool : warm);
    const outer = Boolean(specs[i].outer);
    const pointAlong = (v, q, t) => `${v[0]+(q[0]-v[0])*t},${v[1]+(q[1]-v[1])*t}`;
    // Elliptical reflections aligned with the actual adjacent edges. The longer
    // axis follows the crystal, while the shorter axis fades into its face.
    // This prevents a circular hotspot from reading as a glowing dot.
    const reflectionMatrix = (v, a, b, long, short) => {
      let u = [a[0]-v[0], a[1]-v[1]], w = [b[0]-v[0], b[1]-v[1]];
      if (Math.hypot(...u) < Math.hypot(...w)) [u,w] = [w,u];
      const scale = (vec,len) => vec.map(n=>n*len/Math.hypot(...vec));
      u=scale(u,long); w=scale(w,short);
      return `matrix(${[...u,...w,...v].map(n=>n.toFixed(3)).join(" ")})`;
    };
    const primaryMatrix = reflectionMatrix(p,prev,next,outer?107:105,outer?53:58);
    const secondaryMatrix = reflectionMatrix(e,ePrev,eNext,outer?105:110,outer?56:60);
    const cornerPath = (v,a,b,t) => `${pointAlong(v,a,t)} ${v.join(",")} ${pointAlong(v,b,t)}`;
    const highlight = cornerPath(p,prev,next,.70);
    const emeraldEdge = cornerPath(e,ePrev,eNext,.70);
    const secondRim = `${id}-${green ? "emerald-rim" : "secondary-rim"}`;
    // The tinted glass face is independent of the bright rim. Large panes
    // retain a broad, low-frequency blue/purple wash as in the reference.
    const faceOpacity = outer ? .52 : .33;
    // A colored glint instead of a hard white peak. Preserve hue and base glass.
    const tintGlint = (white, color) => {
      const channel = (hex, offset) => parseInt(hex.slice(offset, offset + 2), 16);
      return "#" + [1, 3, 5].map(offset => Math.round(channel(white, offset) * .68 + channel(color, offset) * .32).toString(16).padStart(2, "0")).join("");
    };
    const glassLight = (name,matrix,color,white) => `<radialGradient id="${name}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="${matrix}" color-interpolation="sRGB"><stop offset="0" stop-color="${tintGlint(white,color)}" stop-opacity=".76"/><stop offset=".035" stop-color="${tintGlint(white,color)}" stop-opacity=".70"/><stop offset=".12" stop-color="${color}" stop-opacity=".69"/><stop offset=".30" stop-color="${color}" stop-opacity=".39"/><stop offset=".58" stop-color="${color}" stop-opacity=".13"/><stop offset=".83" stop-color="${color}" stop-opacity=".035"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
    const rimLight = (name,matrix,color,white) => `<radialGradient id="${name}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="${matrix}"><stop offset="0" stop-color="${tintGlint(white,color)}" stop-opacity=".82"/><stop offset=".045" stop-color="${tintGlint(white,color)}" stop-opacity=".78"/><stop offset=".18" stop-color="${color}" stop-opacity=".86"/><stop offset=".47" stop-color="${color}" stop-opacity=".53"/><stop offset=".82" stop-color="${color}" stop-opacity=".13"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>`;
    return `<svg class="hero-prism" viewBox="0 0 208 112" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" focusable="false" aria-hidden="true">
      <defs>
        <linearGradient id="${id}-front" gradientUnits="userSpaceOnUse" x1="${p[0]}" y1="${p[1]}" x2="${e[0]}" y2="${e[1]}"><stop offset="0" stop-color="${cool}" stop-opacity="${faceOpacity}"/><stop offset=".29" stop-color="${body}" stop-opacity="${outer?.43:.31}"/><stop offset=".61" stop-color="#15243c" stop-opacity=".36"/><stop offset="1" stop-color="${green?'#124c39':body}" stop-opacity="${outer?.36:.24}"/></linearGradient>
        <linearGradient id="${id}-side" gradientUnits="userSpaceOnUse" x1="${p[0]}" y1="${p[1]}" x2="${e[0]}" y2="${e[1]}"><stop offset="0" stop-color="${body}" stop-opacity=".44"/><stop offset=".45" stop-color="#09152b" stop-opacity=".76"/><stop offset="1" stop-color="${secondary}" stop-opacity=".22"/></linearGradient>
        <linearGradient id="${id}-edge" gradientUnits="userSpaceOnUse" x1="${p[0]}" y1="${p[1]}" x2="${e[0]}" y2="${e[1]}"><stop offset="0" stop-color="${cool}" stop-opacity=".52"/><stop offset=".48" stop-color="${body}" stop-opacity=".23"/><stop offset="1" stop-color="${secondary}" stop-opacity=".48"/></linearGradient>
        ${glassLight(`${id}-light`,primaryMatrix,cool,shine)}
        ${glassLight(`${id}-bounce`,secondaryMatrix,secondary,green?emerald.glint:shine)}
        ${rimLight(`${id}-rim`,primaryMatrix,cool,shine)}
        ${rimLight(secondRim,secondaryMatrix,secondary,green?emerald.glint:shine)}
        <filter id="${id}-halo" x="-45%" y="-65%" width="190%" height="230%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="1.6"/></filter>
      </defs>
      <g class="hero-prism-material">
      <polygon points="${g.front}" fill="url(#${id}-front)"/>
      ${flat ? "" : `<polygon points="${g.side}" fill="url(#${id}-side)" stroke="${cool}" stroke-opacity=".18" stroke-width=".6" vector-effect="non-scaling-stroke"/>
      <polygon points="${g.bevel}" fill="url(#${id}-side)" stroke="${warm}" stroke-opacity=".19" stroke-width=".65" vector-effect="non-scaling-stroke"/>`}
      <polygon points="${g.front}" fill="none" stroke="url(#${id}-edge)" stroke-width=".8" vector-effect="non-scaling-stroke"/>
      </g>
      <g class="hero-prism-reflection">
        <polygon class="hero-prism-corner" points="${g.front}" fill="url(#${id}-light)"/>
        <polygon class="hero-prism-corner" points="${g.front}" fill="url(#${id}-bounce)"/>
        <g filter="url(#${id}-halo)" opacity=".36">
          <polyline points="${highlight}" fill="none" stroke="url(#${id}-rim)" stroke-width="3.2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
          <polyline points="${emeraldEdge}" fill="none" stroke="url(#${secondRim})" stroke-width="3.2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
        </g>
        <g class="hero-prism-tip">
          <polyline points="${highlight}" fill="none" stroke="url(#${id}-rim)" stroke-width="1.35" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
          <polyline points="${emeraldEdge}" fill="none" stroke="url(#${secondRim})" stroke-width="1.35" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
        </g>
        <g class="hero-prism-core" fill="none" stroke-width=".95" stroke-linejoin="round" stroke-linecap="round">
          <polyline points="${cornerPath(p,prev,next,.045)}" stroke="url(#${id}-rim)" vector-effect="non-scaling-stroke"/>
          <polyline points="${cornerPath(e,ePrev,eNext,.045)}" stroke="url(#${secondRim})" vector-effect="non-scaling-stroke"/>
        </g>
      </g>
    </svg>`;
  }
  let width = 0, height = 0, frame = null, last = 0;
  let visible = true, paused = false;
  const shapes = specs.map((spec, i) => {
    const node = document.createElement("div");
    node.className = "hero-drift-shape";
    node.dataset.dimension = geometry[spec.kind].side ? "3d" : "2d";
    node.dataset.prismDepth = spec.outer ? "outer" : "foreground";
    if (i >= 8) node.dataset.prismDepth = "ambient";
    if (continuum && [0, 1, 11].includes(i)) node.dataset.mobileDrift = "true";
    node.style.setProperty("--drift-width", spec.w);
    node.style.setProperty("--drift-height", spec.h);
    node.style.setProperty("--drift-opacity", spec.opacity);
    node.innerHTML = makeGlass(spec.kind, i);
    layer.append(node);
    const reflection = node.querySelector(".hero-prism-reflection");
    const spatial = i !== 5 && node.dataset.dimension === "3d"; // Original sixth piece had 2D motion.
    const outer = Boolean(spec.outer);
    // Independent smooth oscillations; larger outer pieces rotate more slowly.
    return { node, reflection, spatial, spec, x: 0, y: 0, vx: 0, vy: 0,
      phase: random(0, Math.PI * 2), rotationPhase: random(0, Math.PI * 2),
      rotationRate: random(outer ? .12 : .16, outer ? .19 : .25) * ROTATION_RATE_SCALE * (outer ? OUTER_ROTATION_RATE_SCALE : INNER_ROTATION_RATE_SCALE),
      rotationAmplitude: (spatial ? random(7, 10) : random(4, 7)) * ROTATION_AMPLITUDE_SCALE * (outer ? 1 : INNER_ROTATION_AMPLITUDE_SCALE),
      tiltRate: random(.11, .19), speed: random(MIN_SPEED, MAX_SPEED), tx: 0, ty: 0 };
  });
  // Original overlapping edge regions; no collision avoidance.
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
    // The existing motion clock also drives a restrained reflection shift.
    s.reflection.setAttribute("opacity", (.95 + .05 * Math.sin(s.phase)).toFixed(3));
    const angle = s.spec.angle + Math.sin(s.rotationPhase) * s.rotationAmplitude;
    s.node.style.transform = `translate3d(${s.x.toFixed(2)}px, ${s.y.toFixed(2)}px, 0) translate(-50%, -50%) rotate(${angle.toFixed(2)}deg)`;
    s.node.firstElementChild.style.transform = s.spatial
      ? `perspective(900px) rotateX(${(Math.sin(s.phase) * 11).toFixed(2)}deg) rotateY(${(Math.cos(s.phase * .8) * 14).toFixed(2)}deg)`
      : "none";
  }
  function resize() {
    const w = continuum ? layer.clientWidth : hero.clientWidth, h = continuum ? layer.clientHeight : hero.clientHeight;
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
    const activeShapes = mobile.matches ? (continuum ? shapes.filter(s => s.node.dataset.mobileDrift === "true") : shapes.slice(0, 2)) : shapes;
    for (const s of activeShapes) {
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
  function canRun() { return !document.body.classList.contains("aurora-game-active") && !paused && !reduced.matches && visible && !document.hidden && width > 0 && height > 0; }
  function sync() {
    if (canRun()) { if (frame === null) { last = 0; frame = requestAnimationFrame(tick); } }
    else if (frame !== null) { cancelAnimationFrame(frame); frame = null; last = 0; }
  }
  toggle.addEventListener("click", () => {
    paused = !paused;
    toggle.textContent = toggle.classList.contains("aurora-motion-link")
      ? (paused ? "Hintergrundanimation abspielen" : "Hintergrundanimation pausieren")
      : (paused ? "> Hintergrund abspielen" : "II Hintergrund pausieren");
    toggle.setAttribute("aria-label", paused ? "Hintergrundanimation abspielen" : "Hintergrundanimation pausieren");
    toggle.title = toggle.getAttribute("aria-label");
    sync();
  });
  if (continuum) {
    document.body.prepend(layer);
    const settings = document.querySelector("[data-aurora-motion-settings]");
    if (settings) {
      toggle.classList.add("aurora-motion-link");
      toggle.textContent = "Hintergrundanimation pausieren";
      settings.append(toggle);
    } else document.body.append(toggle);
  } else {
    hero.prepend(layer);
    hero.append(toggle);
  }
  hero.classList.add("has-free-drift");
  resize();
  if ("ResizeObserver" in window) new ResizeObserver(() => { resize(); sync(); }).observe(continuum ? layer : hero);
  else window.addEventListener("resize", () => { resize(); sync(); });
  if (!continuum && "IntersectionObserver" in window) new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(hero);
  document.addEventListener("visibilitychange", sync);
  document.addEventListener("portfolio:game-mode", sync);
  reduced.addEventListener("change", sync);
  mobile.addEventListener("change", sync);
  sync();
})();
