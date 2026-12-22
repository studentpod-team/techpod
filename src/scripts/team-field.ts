// "Grow with us" particle field: a bright core (professional) and three teal clusters (newcomers) orbiting it,
// drawn with Canvas 2D and a small perspective projection so it reads as 3D. Decorative only (aria-hidden).
// The active step is read from stage.dataset.active and tweened, so state changes glide instead of jumping.
// Scroll drives the assembly via getProgress(): `enter` (0..1 while the section scrolls into view: particles gather, so the
// scene is already formed when it pins) and `pin` (0..1 through the pinned track: hold, then spread). The eased value is
// written to stage as --v (1 = formed) so the DOM text animates in lockstep, and data-formed marks the idle state.

// ox/oy/oz = where the particle drifts in from / out to as the section enters / leaves; d = its arrival stagger (0..1).
type P = { g: number; lx: number; ly: number; lz: number; s: number; a: number; ph: number; ox: number; oy: number; oz: number; d: number };
type State = { core: number; coreA: number; orbit: number; clusterA: number; links: number };

const STATES: State[] = [
  { core: 0.78, coreA: 1, orbit: 1, clusterA: 0.45, links: 0 }, // 0 Experience leads: tight, bright core
  { core: 1.15, coreA: 0.5, orbit: 1.25, clusterA: 1, links: 0 }, // 1 Fresh talent: clusters open up
  { core: 1, coreA: 0.9, orbit: 1, clusterA: 0.9, links: 1 }, // 2 Better for you: everything joined up
];
const TEAL = '45, 212, 191'; // --color-accent-on-dark
const CLUSTERS = 3;

// Soft glow sprites, rendered once and reused every frame.
const makeSprite = (rgb: string) => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, `rgba(${rgb},0.55)`);
  grad.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return c;
};
const SPRITE_WHITE = makeSprite('255,255,255');
const SPRITE_TEAL = makeSprite(TEAL);

const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5; // cheap bell curve in [-1, 1]
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (v: number) => 1 - Math.pow(1 - v, 3);
const smooth = (a: number, b: number, v: number) => { const x = clamp01((v - a) / (b - a)); return x * x * (3 - 2 * x); };
// Gather while entering, hold through the first ~70% of the pinned track, spread over the rest.
const assembly = (enter: number, pin: number) => smooth(0.05, 1, enter) * (1 - smooth(0.72, 1, pin));
// Random point in a sphere: the scatter offset a particle drifts in from.
const scatter = () => {
  const u = Math.random() * 2 - 1, t = Math.random() * 6.2832, r = 0.6 + Math.random() * 1.1, s = Math.sqrt(1 - u * u);
  return { ox: s * Math.cos(t) * r * 1.5, oy: u * r * 0.8, oz: s * Math.sin(t) * r }; // wider than tall: dust spans the screen
};

export function initTeamField(canvas: HTMLCanvasElement, stage: HTMLElement, getProgress: () => { enter: number; pin: number }) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Build particles once (group 0 = core, 1..3 = clusters, 4 = dust) ----
  const narrow = innerWidth < 700;
  const counts = { core: narrow ? 90 : 170, cluster: narrow ? 50 : 105, dust: narrow ? 70 : 150 };
  const ps: P[] = [];
  const add = (g: number, n: number, spread: number, flat: number) => {
    for (let i = 0; i < n; i++) {
      ps.push({ g, lx: gauss() * spread, ly: gauss() * spread * flat, lz: gauss() * spread, s: 0.6 + Math.random() * 1.5, a: 0.35 + Math.random() * 0.65, ph: Math.random() * 6.28, ...scatter(), d: Math.random() });
    }
  };
  add(0, counts.core, 0.3, 0.7);
  for (let k = 1; k <= CLUSTERS; k++) add(k, counts.cluster, 0.13, 0.8);
  for (let i = 0; i < counts.dust; i++) {
    const r = 0.45 + Math.random() * 1.15, t = Math.random() * 6.28;
    ps.push({ g: 4, lx: Math.cos(t) * r, ly: gauss() * 0.12, lz: Math.sin(t) * r, s: 0.5 + Math.random(), a: 0.12 + Math.random() * 0.3, ph: Math.random() * 6.28, ...scatter(), d: Math.random() });
  }
  // Fixed particle pairs for the "joined up" lines (cluster particle -> core particle).
  const coreIdx = ps.map((p, i) => (p.g === 0 ? i : -1)).filter((i) => i >= 0);
  const pairs: [number, number][] = [];
  ps.forEach((p, i) => { if (p.g >= 1 && p.g <= CLUSTERS && Math.random() < 0.26) pairs.push([i, coreIdx[(Math.random() * coreIdx.length) | 0]]); });

  // ---- Sizing ----
  let w = 0, h = 0, dpr = 1, cx = 0, cy = 0, R = 0;
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 1.5); // a full-screen canvas at 2x is costly on laptops
    w = r.width; h = r.height;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    const wide = w >= 832;
    cx = wide ? w * 0.7 : w * 0.5; // desktop: the field sits right of the text column
    cy = wide ? h * 0.5 : h * 0.27; // phones: above the copy
    R = wide ? Math.min(h * 0.4, w * 0.26) : Math.min(w * 0.36, h * 0.2);
  };
  new ResizeObserver(() => { resize(); if (reduce) frame(0, true); }).observe(canvas);

  // ---- Pointer parallax (eased) ----
  let ty = 0, tp = 0, yaw = 0, pitch = 0;
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = canvas.getBoundingClientRect();
    ty = ((e.clientX - r.left) / r.width - 0.5) * 0.7;
    tp = ((e.clientY - r.top) / r.height - 0.5) * 0.4;
  });
  stage.addEventListener('pointerleave', () => { ty = 0; tp = 0; });

  // ---- Tweened state ----
  const cur: State = { ...STATES[0] };
  const project = (x: number, y: number, z: number, cyaw: number, syaw: number, cp: number, sp: number) => {
    const x1 = x * cyaw + z * syaw, z1 = -x * syaw + z * cyaw; // yaw
    const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp; // pitch
    const f = 2.4 / (2.4 + z2 * 1.1); // perspective
    return { x: cx + x1 * R * f, y: cy + y2 * R * f, f, z: z2 };
  };

  let t = 0, last = 0, raf = 0, vis = 0, primed = false, formed = false, written = -1;
  function frame(now: number, still = false) {
    const dt = still ? 1 : Math.min((now - last) / 1000 || 0.016, 0.05);
    last = now;

    // Scroll-scrubbed assembly 0..1, eased so a fast flick never looks jumpy. Snap on the first frame (e.g. reload mid-section).
    const { enter, pin } = getProgress();
    const present = still ? 1 : assembly(enter, pin);
    // Light smoothing only (fast response): too much easing reads as lag / "stuck" when scrolling.
    vis = primed && !still ? vis + (present - vis) * (1 - Math.exp(-dt * 12)) : present;
    primed = true;
    if (Math.abs(vis - written) > 0.0008 || (vis === 1) !== (written === 1)) { written = vis; stage.style.setProperty('--v', vis.toFixed(3)); } // the DOM text reads this
    const isFormed = vis > 0.995;
    if (isFormed !== formed) { formed = isFormed; stage.toggleAttribute('data-formed', formed); }
    const dirY = pin > 0.3 ? -1 : 1; // gathering: rise up into place; spreading: float away upward
    const swirl = (1 - vis) * 1.1 * dirY + (still ? 0 : pin * 1.8); // turns while assembling, and keeps turning as you scroll the hold (so scrolling never feels stuck)
    const target = STATES[Number(stage.dataset.active) || 0];
    const k = still ? 1 : 1 - Math.exp(-dt * 3.2);
    (Object.keys(cur) as (keyof State)[]).forEach((key) => { cur[key] += (target[key] - cur[key]) * k; });
    yaw += (ty - yaw) * (still ? 1 : 1 - Math.exp(-dt * 4));
    pitch += (tp - pitch) * (still ? 1 : 1 - Math.exp(-dt * 4));
    if (!still && !reduce) t += dt * (target === STATES[1] ? 1.5 : 1);

    const ay = t * 0.12 + yaw + swirl, ap = 0.42 + pitch;
    const cyaw = Math.cos(ay), syaw = Math.sin(ay), cp = Math.cos(ap), sp = Math.sin(ap);
    const orbitR = 0.95 * cur.orbit;

    ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx!.clearRect(0, 0, w, h);
    ctx!.globalCompositeOperation = 'lighter';

    // Faint orbit rings: give the scene structure.
    ctx!.lineWidth = 1;
    for (const rr of [orbitR, orbitR * 1.55]) {
      ctx!.strokeStyle = `rgba(255,255,255,${(rr === orbitR ? 0.1 : 0.05) * vis})`;
      ctx!.beginPath();
      for (let i = 0; i <= 72; i++) {
        const a = (i / 72) * 6.2832, p = project(Math.cos(a) * rr, 0, Math.sin(a) * rr, cyaw, syaw, cp, sp);
        i ? ctx!.lineTo(p.x, p.y) : ctx!.moveTo(p.x, p.y);
      }
      ctx!.stroke();
    }

    // Cluster centres orbit the core.
    const centres = Array.from({ length: CLUSTERS }, (_, i) => {
      const a = (i / CLUSTERS) * 6.2832 + t * 0.32;
      return { x: Math.cos(a) * orbitR, y: Math.sin(a * 1.7) * 0.08, z: Math.sin(a) * orbitR };
    });

    // Core and cluster glows.
    const glow = (x: number, y: number, r: number, sprite: HTMLCanvasElement, a: number) => {
      ctx!.globalAlpha = Math.min(1, a / 0.16 * 0.55); // sprites are pre-rendered once; drawImage is far cheaper than a gradient fill per frame
      ctx!.drawImage(sprite, x - r, y - r, r * 2, r * 2);
      ctx!.globalAlpha = 1;
    };
    const c0 = project(0, 0, 0, cyaw, syaw, cp, sp);
    glow(c0.x, c0.y, R * 0.55, SPRITE_WHITE, 0.16 * cur.coreA * vis);
    centres.forEach((c) => { const p = project(c.x, c.y, c.z, cyaw, syaw, cp, sp); glow(p.x, p.y, R * 0.3, SPRITE_TEAL, 0.16 * cur.clusterA * p.f * vis); });

    // Particles, projected once (also reused by the link pass).
    const pos: { x: number; y: number; f: number; a: number }[] = new Array(ps.length);
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      const sway = still || reduce ? 0 : Math.sin(t * 0.9 + p.ph) * 0.012;
      let x: number, y: number, z: number, a: number;
      if (p.g === 0) { x = p.lx * cur.core + sway; y = p.ly * cur.core; z = p.lz * cur.core; a = p.a * cur.coreA; }
      else if (p.g <= CLUSTERS) { const c = centres[p.g - 1]; x = c.x + p.lx + sway; y = c.y + p.ly; z = c.z + p.lz; a = p.a * cur.clusterA; }
      else { x = p.lx; y = p.ly + sway; z = p.lz; a = p.a * 0.55; }
      // Staggered arrival: each particle has its own moment to travel from its scatter point to its place.
      const e = easeOut(clamp01(vis * 1.6 - p.d * 0.6));
      x += p.ox * (1 - e); y += (p.oy + dirY * 1.4) * (1 - e); z += p.oz * (1 - e);
      a *= 0.4 + 0.6 * e; // scattered particles stay clearly visible while you scroll (never a black screen)
      const q = project(x, y, z, cyaw, syaw, cp, sp);
      const depth = Math.max(0.25, Math.min(1.4, q.f)); // nearer = bigger and brighter
      pos[i] = { x: q.x, y: q.y, f: depth * e, a: a * depth };
      ctx!.fillStyle = p.g >= 1 && p.g <= CLUSTERS ? `rgba(${TEAL},${Math.min(1, a * depth)})` : `rgba(255,255,255,${Math.min(1, a * depth)})`;
      ctx!.beginPath();
      ctx!.arc(q.x, q.y, p.s * depth * (dpr > 1 ? 1 : 1.1), 0, 6.2832);
      ctx!.fill();
    }

    // "Joined up" lines (state 3 only).
    if (cur.links > 0.02) {
      ctx!.lineWidth = 0.8;
      for (const [a, b] of pairs) {
        const pa = pos[a], pb = pos[b];
        ctx!.strokeStyle = `rgba(${TEAL},${0.2 * cur.links * vis * vis * Math.min(pa.f, pb.f)})`;
        ctx!.beginPath(); ctx!.moveTo(pa.x, pa.y); ctx!.lineTo(pb.x, pb.y); ctx!.stroke();
      }
    }
    ctx!.globalCompositeOperation = 'source-over';
  }

  // ---- Run loop: only while on screen and the tab is visible; reduced motion draws one still frame ----
  resize();
  if (reduce) {
    frame(0, true);
    new MutationObserver(() => frame(0, true)).observe(stage, { attributes: true, attributeFilter: ['data-active'] });
    return;
  }
  let onScreen = false;
  const loop = (now: number) => { frame(now); raf = requestAnimationFrame(loop); };
  const sync = () => {
    const run = onScreen && !document.hidden;
    if (run && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); }
    else if (!run && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; sync(); }, { rootMargin: '80px' }).observe(stage);
  document.addEventListener('visibilitychange', sync);
}
