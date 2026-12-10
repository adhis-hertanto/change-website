/* Change website: glass fragments that become the Change iconmark (Three.js, real time, no video).

   One engine for three uses:
     hero      a close, abstract crop of the C that assembles from glass slices, then drifts and breathes
     scroll    a pinned section where scroll position drives fragments -> full logo
     icons     pillar marks (rings, discs, squares) built from the same glass slices

   How it is made
     The C comes straight from the brand SVG (assets/brand/change-icon-on-dark.svg). Its outline is cut into thin
     radial slices around the C's centre with straight, even slits between them, and every slice is extruded into a
     bevelled glass plate. Assembled, the plates read as the exact logo seen through fluted glass; scattered, they
     turn edge-on like fins (the language of the reference renders). The square is its own glass block and lands last.

   One value drives everything: progress, 0 = scattered fragments, 1 = the full logo. A spring smooths it, so any
   source (a timeline, scroll position, a slider) feels physical. Pointer: the mark tilts towards it and slices near
   it are pushed apart a little.

   Palette: neutral only (gray-950 ... white from css/change.css). No accent colour.

   Fallbacks: no WebGL or any error -> the element keeps whatever is under the canvas (the hero keeps its JPG).
   prefers-reduced-motion -> one still frame of the assembled logo, no motion, no pointer response.
   Rendering stops when the element is off screen or the tab is hidden, and when nothing is moving.

   Usage (ES module):
     import { createGlassMark, PRESETS } from './glass-mark.js';
     const mark = createGlassMark(element, { ...PRESETS.hero, mode: 'loop' });
     mark.setProgress(0.5); mark.set({ roughness: 0.2 }); mark.dispose();
*/
import * as THREE from './vendor/three.min.js';

/* ---- brand geometry ------------------------------------------------------------------------------------------ */
// The C of the iconmark, 32 x 32 viewBox, y down (from assets/brand/change-icon-on-dark.svg).
const C_PATH = 'M12.09,10.59c.92-.52,2-.78,3.24-.78s2.26.27,3.2.8c.95.53,1.68,1.37,2.19,2.53h2v-5.16h-2.08v2.74c-.44-.72-1-1.31-1.71-1.75-1.07-.66-2.39-1-3.95-1s-2.97.35-4.19,1.04c-1.21.69-2.16,1.64-2.84,2.86-.68,1.21-1.02,2.61-1.02,4.19s.35,2.92,1.04,4.12c.69,1.21,1.67,2.15,2.92,2.83,1.26.68,2.73,1.02,4.41,1.02s3.15-.36,4.31-1.09c1.15-.73,2.05-1.8,2.69-3.22l-1.67-.88c-.57,1.17-1.28,2.02-2.14,2.55-.86.53-1.92.8-3.18.8s-2.32-.26-3.24-.77c-.92-.51-1.63-1.23-2.13-2.15-.5-.92-.74-2-.74-3.24s.25-2.3.76-3.24,1.22-1.67,2.14-2.19Z';
// The square (a hair off axis in the source art; drawn true here).
const SQ = { x: 24.44, y: 21.87, s: 2.07 };
// Centre of the C's counter, in SVG units: slices fan out from here.
const C_CENTRE = { x: 15.15, y: 16.1 };

/* ---- palette (css/change.css) -------------------------------------------------------------------------------- */
const GRAY = {
  950: '#030712', 900: '#111827', 800: '#1f2937', 700: '#374151', 600: '#4b5563',
  500: '#6b7280', 400: '#9ca3af', 300: '#d1d5db', 200: '#e5e7eb', 100: '#f3f4f6', 50: '#f9fafb', white: '#ffffff',
};

/* ---- defaults and presets ------------------------------------------------------------------------------------ */
const DEFAULTS = {
  shape: 'logo',        // logo | activation | culture | brand (pillar marks), or a function returning parts
  slices: 60,           // radial cuts around a full turn (the C uses about 80% of them)
  gap: 0.12,            // slit width between plates, logo units (the logo is 32 units across)
  depth: 2.6,           // plate depth, logo units
  bevel: 0.09,
  theme: 'dark',        // dark (gray-950 field) | light (gray-100 field)

  // framing
  zoom: 1,              // 1 = the whole mark fits with a margin
  focusX: 0, focusY: 0, // point at the frame centre, logo units from the C's centre (x right, y up)
  rotX: 0, rotY: 0, roll: 0, // pose of the mark, degrees
  fov: 28,

  // glass
  roughness: 0.16,
  transmission: 1,
  thickness: 2.2,
  rim: 0.55,            // Fresnel edge light: on a near-black field clear glass shows itself by its edges
  absorb: 9,            // attenuation distance: lower = denser, darker glass (the light field uses 2.6)
  ior: 1.45,
  tint: GRAY[300],      // attenuation colour: a cool neutral from the palette
  envIntensity: 1.6,
  glow: 0.55,           // strength of the soft light on the field behind the glass

  // motion
  mode: 'loop',         // loop | intro | scroll | manual
  progress: 0,          // starting progress (manual mode reads this)
  spread: 1,            // how far fragments fly apart
  finTurn: 82,          // degrees each plate turns edge-on when scattered
  stagger: 0.5,         // share of the timeline used to stagger plates along the arc
  stiffness: 38,        // spring
  damping: 12,
  drift: 1,             // idle sway and float
  hover: 1,             // pointer tilt and push
  scrollTrack: null,    // scroll mode: the tall element whose scroll drives progress (default: the element itself)
  scrollFrom: 0.08,     // scroll mode: track progress where assembly starts ...
  scrollTo: 0.72,       // ... and where it is complete
  loopLow: 0.45,        // loop mode: how far it breaks apart again between holds
  dprCap: 1.5,
  onReady: null,
};

// On the light field the glass needs to be denser and the edge light softer, or it washes out.
const LIGHT = { tint: GRAY[600], absorb: 2.6, rim: 0.12, envIntensity: 1.1, glow: 0.7 };

export const PRESETS = {
  // Close crop on the upper arc and serif: abstract, but the C reads to anyone who knows it.
  hero: { zoom: 2.35, focusX: -2.2, focusY: 2.4, rotX: 18, rotY: -32, roll: -8, mode: 'loop', glow: 0.6 },
  // Full mark, front on with a little perspective, for the scroll section.
  scroll: { zoom: 0.95, focusX: -4.6, focusY: 3.4, rotX: 8, rotY: -14, roll: 0, mode: 'scroll', spread: 1.25 },
  // Pillar marks.
  icon: { zoom: 1.05, rotX: 14, rotY: -22, mode: 'loop', slices: 44, depth: 2.2, spread: 0.7, loopLow: 0.55, drift: 0.8, glow: 0.5 },
};

/* ---- 2D helpers ---------------------------------------------------------------------------------------------- */
// Sutherland-Hodgman: keep the part of poly where n . p >= d. Works for any simple polygon as long as the kept part
// stays in one piece, which holds for thin slices through a stroke.
function clipHalf(poly, nx, ny, d) {
  const out = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n];
    const da = nx * a.x + ny * a.y - d, db = nx * b.x + ny * b.y - d;
    if (da >= 0) out.push(a);
    if ((da >= 0) !== (db >= 0)) {
      const t = da / (da - db);
      out.push(new THREE.Vector2(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t));
    }
  }
  return out;
}
function area(poly) {
  let s = 0;
  for (let i = 0, n = poly.length; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; s += a.x * b.y - b.x * a.y; }
  return s / 2;
}
function centroid(poly) {
  let cx = 0, cy = 0, s = 0;
  for (let i = 0, n = poly.length; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n], k = a.x * b.y - b.x * a.y;
    s += k; cx += (a.x + b.x) * k; cy += (a.y + b.y) * k;
  }
  s *= 3;
  return Math.abs(s) < 1e-9 ? poly[0].clone() : new THREE.Vector2(cx / s, cy / s);
}
function dedupe(poly) {
  let out = [];
  for (const p of poly) if (!out.length || out[out.length - 1].distanceToSquared(p) > 1e-8) out.push(p);
  if (out.length > 1 && out[0].distanceToSquared(out[out.length - 1]) < 1e-8) out.pop();
  // Remove zero-width spikes: clipping a concave outline that is briefly split in two leaves "bridges" that run
  // out along a cut line and straight back. A vertex whose neighbours sit on one line, going back the way it came,
  // is one of those.
  let changed = true;
  while (changed && out.length > 3) {
    changed = false;
    for (let i = 0; i < out.length; i++) {
      const a = out[(i - 1 + out.length) % out.length], b = out[i], c = out[(i + 1) % out.length];
      const abx = b.x - a.x, aby = b.y - a.y, bcx = c.x - b.x, bcy = c.y - b.y;
      const cross = abx * bcy - aby * bcx, dot = abx * bcx + aby * bcy;
      const len = Math.hypot(abx, aby) * Math.hypot(bcx, bcy);
      if (len < 1e-12 || (Math.abs(cross) < 1e-6 * Math.max(1, len) && dot < 0)) { out.splice(i, 1); changed = true; break; }
    }
    if (changed) {
      const d = [];
      for (const p of out) if (!d.length || d[d.length - 1].distanceToSquared(p) > 1e-8) d.push(p);
      if (d.length > 1 && d[0].distanceToSquared(d[d.length - 1]) < 1e-8) d.pop();
      out = d;
    }
  }
  return out;
}
// A wedge between angles a0 and a1 around (cx, cy), with an even slit of `gap` on each cut.
function wedgeClip(poly, cx, cy, a0, a1, gap) {
  const u0x = Math.cos(a0), u0y = Math.sin(a0), u1x = Math.cos(a1), u1y = Math.sin(a1);
  let p = poly.map(v => new THREE.Vector2(v.x - cx, v.y - cy));
  p = clipHalf(p, -u0y, u0x, gap / 2); // left of the a0 ray
  if (p.length < 3) return null;
  p = clipHalf(p, u1y, -u1x, gap / 2); // right of the a1 ray
  if (p.length < 3) return null;
  p = dedupe(p).map(v => new THREE.Vector2(v.x + cx, v.y + cy));
  return Math.abs(area(p)) > 0.02 ? p : null;
}
function stripClip(poly, x0, x1, gap) {
  let p = clipHalf(poly, 1, 0, x0 + gap / 2);
  if (p.length < 3) return null;
  p = clipHalf(p, -1, 0, -(x1 - gap / 2));
  if (p.length < 3) return null;
  p = dedupe(p);
  return Math.abs(area(p)) > 0.02 ? p : null;
}
function circlePoly(cx, cy, r, seg = 96) {
  const out = [];
  for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2; out.push(new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r)); }
  return out;
}
// An annular sector (rIn may be 0 for a pie slice), slightly wider than [a0, a1] so wedgeClip makes the slits.
function sectorPoly(cx, cy, rIn, rOut, a0, a1) {
  const pad = 0.04, seg = Math.max(4, Math.ceil(((a1 - a0) / (Math.PI * 2)) * 160));
  const out = [];
  for (let i = 0; i <= seg; i++) { const a = a0 - pad + ((a1 - a0 + 2 * pad) * i) / seg; out.push(new THREE.Vector2(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut)); }
  if (rIn > 0) for (let i = seg; i >= 0; i--) { const a = a0 - pad + ((a1 - a0 + 2 * pad) * i) / seg; out.push(new THREE.Vector2(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn)); }
  else out.push(new THREE.Vector2(cx, cy));
  return out;
}

/* ---- shapes: each returns fragments { poly, axis (unit vec2 in the plane), order 0..1, z } ---------------------- */
function logoOutline() {
  // Parse the C path with a tiny SVG path reader (M, c, s, h, v, l, Z; relative and absolute) via THREE.ShapePath.
  const sp = new THREE.ShapePath();
  const tok = C_PATH.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+\.?)(?:e-?\d+)?/g);
  let i = 0, cmd = '', x = 0, y = 0, lcx = 0, lcy = 0;
  const num = () => parseFloat(tok[i++]);
  while (i < tok.length) {
    if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++];
    const rel = cmd === cmd.toLowerCase();
    const ox = rel ? x : 0, oy = rel ? y : 0;
    switch (cmd.toLowerCase()) {
      case 'm': x = ox + num(); y = oy + num(); sp.moveTo(x, y); lcx = x; lcy = y; cmd = rel ? 'l' : 'L'; break;
      case 'l': x = ox + num(); y = oy + num(); sp.lineTo(x, y); lcx = x; lcy = y; break;
      case 'h': x = ox + num(); sp.lineTo(x, y); lcx = x; lcy = y; break;
      case 'v': y = oy + num(); sp.lineTo(x, y); lcx = x; lcy = y; break;
      case 'c': { const x1 = ox + num(), y1 = oy + num(), x2 = ox + num(), y2 = oy + num(); x = ox + num(); y = oy + num(); sp.bezierCurveTo(x1, y1, x2, y2, x, y); lcx = x2; lcy = y2; break; }
      case 's': { const x1 = 2 * x - lcx, y1 = 2 * y - lcy, x2 = ox + num(), y2 = oy + num(); x = ox + num(); y = oy + num(); sp.bezierCurveTo(x1, y1, x2, y2, x, y); lcx = x2; lcy = y2; break; }
      case 'z': break;
      default: i++; // unsupported command: skip a token
    }
  }
  const pts = sp.subPaths[0].getPoints(24);
  // to centred, y-up logo units
  return dedupe(pts.map(p => new THREE.Vector2(p.x - C_CENTRE.x, -(p.y - C_CENTRE.y))));
}

function logoParts(o) {
  const outline = logoOutline();
  const frags = [];
  const n = o.slices, step = (Math.PI * 2) / n;
  const startA = THREE.MathUtils.degToRad(34); // the upper terminal: plates are ordered from here, round the arc
  for (let k = 0; k < n; k++) {
    const a0 = startA + k * step, a1 = a0 + step;
    const poly = wedgeClip(outline, 0, 0, a0, a1, o.gap);
    if (!poly) continue;
    const am = (a0 + a1) / 2;
    frags.push({ poly, axis: new THREE.Vector2(Math.cos(am), Math.sin(am)), order: k / n });
  }
  // the square: one block, last to land
  const sx = SQ.x - C_CENTRE.x, sy = -(SQ.y - C_CENTRE.y);
  const sq = [new THREE.Vector2(sx, sy), new THREE.Vector2(sx + SQ.s, sy), new THREE.Vector2(sx + SQ.s, sy - SQ.s), new THREE.Vector2(sx, sy - SQ.s)];
  frags.push({ poly: sq, axis: new THREE.Vector2(0.7071, -0.7071), order: 1, isSquare: true });
  return { frags, radius: 10.2 };
}

function ringParts(cx, cy, rIn, rOut, o, orderOffset = 0, orderScale = 1, z = 0, start = 90) {
  const out = [], n = o.slices, step = (Math.PI * 2) / n, s0 = THREE.MathUtils.degToRad(start);
  for (let k = 0; k < n; k++) {
    const a0 = s0 + k * step, a1 = a0 + step;
    const poly = wedgeClip(sectorPoly(cx, cy, rIn, rOut, a0, a1), cx, cy, a0, a1, o.gap);
    if (!poly) continue;
    const am = (a0 + a1) / 2;
    out.push({ poly, axis: new THREE.Vector2(Math.cos(am), Math.sin(am)), order: orderOffset + (k / n) * orderScale, z });
  }
  return out;
}
function squareParts(cx, cy, size, strips, o, orderOffset = 0, orderScale = 1, z = 0) {
  const h = size / 2;
  const sq = [new THREE.Vector2(cx - h, cy - h), new THREE.Vector2(cx + h, cy - h), new THREE.Vector2(cx + h, cy + h), new THREE.Vector2(cx - h, cy + h)];
  const out = [], w = size / strips;
  for (let k = 0; k < strips; k++) {
    const poly = stripClip(sq, cx - h + k * w, cx - h + (k + 1) * w, o.gap);
    if (poly) out.push({ poly, axis: new THREE.Vector2(0, 1), order: orderOffset + (k / strips) * orderScale, z });
  }
  return out;
}

// Pillar marks. Each speaks the same glass language as the C.
const SHAPES = {
  logo: logoParts,
  // Change Activation: structure meets momentum. A ring (the C, closed) with the square set against it.
  activation: o => ({
    frags: [...ringParts(-1.6, 1.2, 4.6, 7.6, o, 0, 0.8), ...squareParts(5.4, -5.0, 5.4, 6, o, 0.75, 0.25, 1.2)],
    radius: 10.5,
  }),
  // Culture Transformation: three discs stacked (each with a small core, so the slices do not meet in a point), layers of people moving as one.
  culture: o => ({
    frags: [
      ...ringParts(0, 5.4, 1.3, 4.4, { ...o, slices: Math.round(o.slices * 0.75) }, 0, 0.34, -1.4),
      ...ringParts(0, 0, 1.3, 4.4, { ...o, slices: Math.round(o.slices * 0.75) }, 0.33, 0.34, 0),
      ...ringParts(0, -5.4, 1.3, 4.4, { ...o, slices: Math.round(o.slices * 0.75) }, 0.66, 0.34, 1.4),
    ],
    radius: 10.5,
  }),
  // Brand Shared Expression: two rings overlapping, one voice made of many.
  brand: o => ({
    frags: [...ringParts(-3, 0, 3.6, 6.4, o, 0, 0.55, -0.9, 0), ...ringParts(3, 0, 3.6, 6.4, o, 0.45, 0.55, 0.9, 180)],
    radius: 10.5,
  }),
};

/* ---- environment: a dark studio with soft boxes, neutral only ------------------------------------------------ */
function buildEnvironment(renderer, theme) {
  const light = theme === 'light';
  const env = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(light ? GRAY[400] : GRAY[800]).multiplyScalar(light ? 1 : 0.55), side: THREE.BackSide }));
  env.add(room);
  // soft boxes are plain white planes brighter than 1: they become the highlights in the glass
  const box = (w, h, x, y, z, v) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(v), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
  };
  box(22, 9, -9, 16, 6, 6);     // key: big soft box above left
  box(2.4, 30, 19, 2, 2, 9);    // strip right: long bright edge lines
  box(2.4, 30, -19, -2, 4, 3);  // fill strip left
  box(24, 2.4, 0, -10, -18, 4); // rim behind, low
  box(30, 18, 2, 4, 19, 2.2);   // big front panel: what the faces turned to camera reflect (a soft sheen)
  box(3, 18, -7, 0, 19, 5);     // a narrow bright bar in the front panel: a moving glint across the faces
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0.03);
  pm.dispose();
  env.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  return rt;
}

// The field behind the glass: near black with a soft light (refracted by the plates), faint grain against banding.
function buildBackdrop(theme) {
  const dark = theme !== 'light';
  return new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      toneMapped: false,
      depthWrite: false,
      uniforms: {
        uBase: { value: new THREE.Color(dark ? GRAY[950] : GRAY[100]) },
        uMid: { value: new THREE.Color(dark ? GRAY[800] : GRAY[50]) },
        uHi: { value: new THREE.Color(dark ? GRAY[500] : GRAY.white) },
        uGlow: { value: 0.5 },
        uLight: { value: new THREE.Vector2(0.5, 0.5) },
      },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: [
        'uniform vec3 uBase;uniform vec3 uMid;uniform vec3 uHi;uniform float uGlow;uniform vec2 uLight;varying vec2 vUv;',
        'float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}',
        'void main(){',
        '  float d=distance(vUv,uLight);',
        '  float g=exp(-d*d*9.)*uGlow;',
        '  float beam=exp(-pow((vUv.x-vUv.y*.55-.2)*4.5,2.))*.6*uGlow;', // a soft diagonal beam, like a light shaft
        '  vec3 c=mix(uBase,uMid,clamp(g+beam,0.,1.));',
        '  c=mix(c,uHi,clamp(g*g*.8,0.,1.));',
        '  c+=(h(gl_FragCoord.xy)-.5)/255.;',
        '  gl_FragColor=vec4(c,1.);',
        '  #include <colorspace_fragment>',
        '}',
      ].join('\n'),
    })
  );
}

/* ---- motion helpers ------------------------------------------------------------------------------------------ */
const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
function mulberry(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// loop mode: assemble, hold, loosen, hold, assemble ... (seconds)
function loopTarget(t, low) {
  const intro = 0.4, build = 4.2, hold = 7, out = 3.6, rest = 1.6, back = 3.6;
  if (t < intro) return 0;
  if (t < intro + build) return easeInOut((t - intro) / build);
  const cyc = hold + out + rest + back;
  const u = (t - intro - build) % cyc;
  if (u < hold) return 1;
  if (u < hold + out) return 1 - (1 - low) * easeInOut((u - hold) / out);
  if (u < hold + out + rest) return low;
  return low + (1 - low) * easeInOut((u - hold - out - rest) / back);
}

/* ---- the engine ---------------------------------------------------------------------------------------------- */
let glOK = null;
export function supportsWebGL() {
  if (glOK !== null) return glOK;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    glOK = !!gl;
    const lose = gl && gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext(); // give the probe context back at once (browsers cap live contexts at ~16)
  } catch (e) { glOK = false; }
  return glOK;
}

export function createGlassMark(el, options = {}) {
  const o = { ...DEFAULTS, ...(options.theme === 'light' ? LIGHT : {}), ...options };
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!supportsWebGL()) return null;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  } catch (e) { return null; }
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.className = 'gm-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity 1.2s cubic-bezier(.16,1,.3,1)';
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  el.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(o.fov, 1, 0.1, 400);
  let envRT = buildEnvironment(renderer, o.theme);
  scene.environment = envRT.texture;
  const backdrop = buildBackdrop(o.theme);
  scene.add(backdrop);

  const pivot = new THREE.Group();   // pose + pointer tilt
  scene.add(pivot);

  const material = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: o.roughness, transmission: o.transmission, thickness: o.thickness, ior: o.ior,
    attenuationColor: new THREE.Color(o.tint), attenuationDistance: o.absorb, specularIntensity: 1, specularColor: 0xffffff,
    clearcoat: 0.6, clearcoatRoughness: 0.08, envMapIntensity: o.envIntensity, side: THREE.FrontSide,
  });

  // Fresnel rim, added to the physical shader: brighter where a face turns away from the eye.
  const rimU = { value: o.rim };
  material.onBeforeCompile = sh => {
    sh.uniforms.uRim = rimU;
    sh.fragmentShader = 'uniform float uRim;\n' + sh.fragmentShader.replace('#include <opaque_fragment>',
      'float gmFr = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.6);\n' +
      'outgoingLight += vec3(0.86, 0.88, 0.9) * gmFr * uRim;\n#include <opaque_fragment>');
  };

  let frags = [];      // { mesh, home: Vector3, scatterPos, scatterQuat, order, push: Vector3, seed }
  let radius = 10;

  function buildMeshes() {
    for (const f of frags) { pivot.remove(f.mesh); f.mesh.geometry.dispose(); }
    frags = [];
    const make = typeof o.shape === 'function' ? o.shape : SHAPES[o.shape] || SHAPES.logo;
    const parts = make(o);
    radius = parts.radius;
    const rnd = mulberry(7);
    const extrude = { depth: o.depth, bevelEnabled: true, bevelThickness: o.bevel, bevelSize: o.bevel * 0.8, bevelSegments: 4, curveSegments: 6, steps: 1 };
    for (const p of parts.frags) {
      const c = centroid(p.poly);
      const shape = new THREE.Shape(p.poly.map(v => new THREE.Vector2(v.x - c.x, v.y - c.y)));
      const geo = new THREE.ExtrudeGeometry(shape, p.isSquare ? { ...extrude, depth: o.depth * 1.25 } : extrude);
      geo.translate(0, 0, -(p.isSquare ? o.depth * 1.25 : o.depth) / 2);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, material);
      const home = new THREE.Vector3(c.x, c.y, p.z || 0);

      // scattered state: out along the slice's own axis, spread in depth, turned edge-on about that axis like a fin
      const axis = new THREE.Vector3(p.axis.x, p.axis.y, 0).normalize();
      const tangent = new THREE.Vector3(-axis.y, axis.x, 0);
      const out = (2.5 + rnd() * 5.5) * o.spread;
      const scatterPos = home.clone()
        .addScaledVector(axis, out)
        .addScaledVector(tangent, (rnd() - 0.5) * 3 * o.spread)
        .add(new THREE.Vector3(0, 0, (rnd() - 0.35) * 14 * o.spread));
      const turn = THREE.MathUtils.degToRad(o.finTurn) * (0.75 + rnd() * 0.35) * (p.isSquare ? 1.4 : 1);
      const q1 = new THREE.Quaternion().setFromAxisAngle(axis, turn);
      const q2 = new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.6, (rnd() - 0.5) * 0.6, (rnd() - 0.5) * 0.9));
      const scatterQuat = q2.multiply(q1);

      mesh.position.copy(scatterPos);
      mesh.quaternion.copy(scatterQuat);
      pivot.add(mesh);
      frags.push({ mesh, home, scatterPos, scatterQuat, order: p.order, push: new THREE.Vector3(), seed: rnd() * 100 });
    }
  }
  buildMeshes();

  /* framing */
  let W = 1, H = 1, dpr = Math.min(window.devicePixelRatio || 1, o.dprCap);
  function frame() {
    const r = el.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    renderer.setPixelRatio(dpr);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    // visible height at the focus plane: fit the mark (with margin) in the shorter side, divided by zoom
    const fitH = (radius * 2.3) / o.zoom;
    const visH = camera.aspect >= 1 ? fitH : fitH / camera.aspect;
    const dist = visH / 2 / Math.tan(THREE.MathUtils.degToRad(o.fov / 2));
    camera.position.set(o.focusX, o.focusY, dist);
    camera.lookAt(o.focusX, o.focusY, 0);
    camera.near = Math.max(0.1, dist - 60); camera.far = dist + 120;
    camera.updateProjectionMatrix();
    // backdrop: far behind, filling the view
    const bz = -40, bh = (2 * Math.tan(THREE.MathUtils.degToRad(o.fov / 2)) * (dist - bz)) * 1.15;
    backdrop.position.set(o.focusX, o.focusY, bz);
    backdrop.scale.set(bh * camera.aspect, bh, 1);
    backdrop.material.uniforms.uGlow.value = o.glow;
    dirty = true;
  }

  /* state */
  let progress = clamp01(o.mode === 'manual' ? o.progress : reduced ? 1 : o.progress);
  let velocity = 0;
  let target = progress;
  const pointer = { x: 0, y: 0, active: 0, aim: 0, world: new THREE.Vector3(999, 999, 0) };
  const tilt = { x: 0, y: 0 };
  let t0 = performance.now(), last = t0, visible = false, running = false, raf = 0, dirty = true, shown = false;
  let slowFrames = 0, frames = 0;

  function scrollProgress() {
    const track = o.scrollTrack || el;
    const r = track.getBoundingClientRect();
    const span = Math.max(1, r.height - window.innerHeight);
    const t = clamp01(-r.top / span);
    return clamp01((t - o.scrollFrom) / Math.max(0.001, o.scrollTo - o.scrollFrom));
  }

  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), ndc = new THREE.Vector2();
  function onMove(e) {
    if (reduced || !o.hover) return;
    const r = el.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -(((e.clientY - r.top) / r.height) * 2 - 1);
    pointer.aim = 1;
    wake();
  }
  function onLeave() { pointer.aim = 0; wake(); }
  el.addEventListener('pointermove', onMove, { passive: true });
  el.addEventListener('pointerleave', onLeave, { passive: true });

  const qTmp = new THREE.Quaternion(), qId = new THREE.Quaternion(), vTmp = new THREE.Vector3(), mInv = new THREE.Matrix4();

  function update(dt, time) {
    // 1. where progress wants to be
    if (reduced) target = 1;
    else if (o.mode === 'loop') target = loopTarget(time, o.loopLow);
    else if (o.mode === 'intro') target = time < 0.4 ? 0 : easeInOut(clamp01((time - 0.4) / 4.2));
    else if (o.mode === 'scroll') target = scrollProgress();
    // 2. spring towards it (scroll and manual settle fast but stay soft)
    const k = o.stiffness, c = o.damping;
    const steps = Math.ceil(dt / (1 / 120));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) { const a = k * (target - progress) - c * velocity; velocity += a * h; progress += velocity * h; }
    if (reduced) { progress = 1; velocity = 0; }
    const pc = Math.min(1.08, Math.max(-0.02, progress)); // a touch of overshoot is allowed: plates "click" in

    // 3. pointer: tilt the mark towards it, push nearby slices apart
    pointer.active += (pointer.aim - pointer.active) * Math.min(1, dt * 4);
    const hv = o.hover * pointer.active;
    tilt.x += ((-pointer.y * 7 * hv) - tilt.x) * Math.min(1, dt * 3);
    tilt.y += ((pointer.x * 10 * hv) - tilt.y) * Math.min(1, dt * 3);
    const sway = reduced ? 0 : o.drift;
    pivot.rotation.set(
      THREE.MathUtils.degToRad(o.rotX + tilt.x + Math.sin(time * 0.21) * 2.2 * sway),
      THREE.MathUtils.degToRad(o.rotY + tilt.y + Math.sin(time * 0.17 + 1.3) * 3.2 * sway),
      THREE.MathUtils.degToRad(o.roll + Math.sin(time * 0.13 + 0.4) * 1.2 * sway)
    );
    pivot.updateMatrixWorld(true);
    let hasPointer = false;
    if (hv > 0.01) {
      ndc.set(pointer.x, pointer.y);
      ray.setFromCamera(ndc, camera);
      const hit = ray.ray.intersectPlane(plane.clone().applyMatrix4(pivot.matrixWorld), vTmp);
      if (hit) { mInv.copy(pivot.matrixWorld).invert(); pointer.world.copy(hit).applyMatrix4(mInv); hasPointer = true; }
    }

    // 4. each plate: its own staggered progress along the arc
    const st = o.stagger;
    let moving = Math.abs(velocity) > 1e-4 || Math.abs(target - progress) > 1e-4 || sway > 0 || hv > 0.001;
    for (const f of frags) {
      const d = f.order * st;
      // eased local progress; only the spring's own overshoot past 1 carries through (the plates "click" in)
      const e = easeInOut(clamp01((pc - d) / (1 - st))) + Math.max(0, pc - 1);
      // position
      f.mesh.position.lerpVectors(f.scatterPos, f.home, e);
      // gentle float while scattered, almost none once assembled
      if (sway) {
        const fl = (1 - Math.min(1, e)) * 0.6 + 0.04;
        f.mesh.position.x += Math.sin(time * 0.6 + f.seed) * fl * sway;
        f.mesh.position.y += Math.cos(time * 0.5 + f.seed * 1.7) * fl * sway;
        f.mesh.position.z += Math.sin(time * 0.4 + f.seed * 0.7) * fl * 1.5 * sway;
      }
      // pointer push, radial from the pointer, falling off over ~4 units
      let px = 0, py = 0, pz = 0;
      if (hasPointer) {
        const dx = f.home.x - pointer.world.x, dy = f.home.y - pointer.world.y;
        const dd = Math.sqrt(dx * dx + dy * dy) + 1e-4;
        const fall = Math.exp(-(dd * dd) / 14) * hv;
        px = (dx / dd) * fall * 0.9; py = (dy / dd) * fall * 0.9; pz = fall * 1.6;
      }
      f.push.x += (px - f.push.x) * Math.min(1, dt * 6);
      f.push.y += (py - f.push.y) * Math.min(1, dt * 6);
      f.push.z += (pz - f.push.z) * Math.min(1, dt * 6);
      f.mesh.position.add(f.push);
      // rotation: fin -> flat
      f.mesh.quaternion.slerpQuaternions(f.scatterQuat, qId, Math.min(1, e));
      if (f.push.z > 0.001) { qTmp.setFromAxisAngle(vTmp.set(-f.push.y, f.push.x, 0).normalize(), f.push.z * 0.18); f.mesh.quaternion.premultiply(qTmp); }
    }
    return moving;
  }

  function render(now) {
    raf = 0;
    if (!visible) { running = false; return; }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const moving = update(dt, (now - t0) / 1000);
    if (moving || dirty) {
      const a = performance.now();
      renderer.render(scene, camera);
      dirty = false;
      // adapt: drop resolution if frames are slow
      const ms = performance.now() - a;
      frames++;
      if (dt > 0.028 || ms > 22) slowFrames++;
      if (frames === 90) { if (slowFrames > 45 && dpr > 1) { dpr = 1; frame(); } frames = 0; slowFrames = 0; }
      if (!shown) { shown = true; canvas.style.opacity = '1'; el.setAttribute('data-glass-mark', 'on'); if (o.onReady) o.onReady(); }
    }
    if (moving && !reduced) raf = requestAnimationFrame(render);
    else running = false;
  }
  function wake() {
    if (!visible || raf) return;
    running = true; last = performance.now();
    raf = requestAnimationFrame(render);
  }

  const io = new IntersectionObserver(es => { for (const e of es) visible = e.isIntersecting && !document.hidden; if (visible) { dirty = true; wake(); } }, { rootMargin: '120px' });
  io.observe(el);
  const onVis = () => { visible = !document.hidden && visible; if (!document.hidden) { dirty = true; last = performance.now(); wake(); } };
  document.addEventListener('visibilitychange', onVis);
  const ro = new ResizeObserver(() => { frame(); wake(); });
  ro.observe(el);
  const onScroll = () => { if (o.mode === 'scroll') wake(); };
  window.addEventListener('scroll', onScroll, { passive: true });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); api.dispose(); }, false);

  frame();
  update(0, 0);

  const api = {
    el, canvas, options: o,
    get progress() { return progress; },
    /** Drive progress directly (switches to manual mode). */
    setProgress(p) { o.mode = 'manual'; target = clamp01(p); wake(); },
    /** Set progress at once, no spring (switches to manual mode). */
    jump(p) { o.mode = 'manual'; target = progress = clamp01(p); velocity = 0; dirty = true; wake(); },
    /** Restart the timeline (loop and intro modes). */
    restart(p = 0) { t0 = performance.now(); progress = p; velocity = 0; wake(); },
    /** Change options live. Geometry options rebuild the plates. */
    set(next) {
      const geoKeys = ['shape', 'slices', 'gap', 'depth', 'bevel', 'spread', 'finTurn'];
      const rebuild = geoKeys.some(k => k in next && next[k] !== o[k]);
      const themeChange = 'theme' in next && next.theme !== o.theme;
      Object.assign(o, next);
      rimU.value = o.rim; material.attenuationDistance = o.absorb; material.roughness = o.roughness; material.transmission = o.transmission; material.thickness = o.thickness; material.ior = o.ior;
      material.attenuationColor.set(o.tint); material.envMapIntensity = o.envIntensity;
      if (themeChange) {
        envRT.dispose(); envRT = buildEnvironment(renderer, o.theme); scene.environment = envRT.texture;
        scene.remove(backdrop); backdrop.geometry.dispose(); backdrop.material.dispose();
        const nb = buildBackdrop(o.theme); backdrop.geometry = nb.geometry; backdrop.material = nb.material; scene.add(backdrop);
      }
      if (rebuild) buildMeshes();
      if ('mode' in next && next.mode !== 'manual') t0 = performance.now();
      if ('progress' in next) target = clamp01(next.progress);
      frame(); wake();
    },
    dispose() {
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('scroll', onScroll);
      el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerleave', onLeave);
      for (const f of frags) f.mesh.geometry.dispose();
      material.dispose(); backdrop.geometry.dispose(); backdrop.material.dispose(); envRT.dispose();
      renderer.dispose(); canvas.remove(); el.removeAttribute('data-glass-mark');
    },
  };
  return api;
}

/* ---- auto-init: <div data-glass-mark-init="hero" data-glass-mark-opts='{"zoom":2}'></div> ---------------------- */
export function autoInit(root = document) {
  const out = [];
  root.querySelectorAll('[data-glass-mark-init]').forEach(el => {
    const preset = PRESETS[el.getAttribute('data-glass-mark-init')] || {};
    let extra = {};
    try { extra = JSON.parse(el.getAttribute('data-glass-mark-opts') || '{}'); } catch (e) { /* ignore bad json */ }
    const track = el.getAttribute('data-glass-mark-track');
    if (track) extra.scrollTrack = el.closest(track) || document.querySelector(track);
    try { const m = createGlassMark(el, { ...preset, ...extra }); if (m) out.push(m); } catch (e) { /* keep the still */ }
  });
  return out;
}
