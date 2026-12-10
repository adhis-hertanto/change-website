/* Hero 3D glass mark (js/glass-mark.js, Three.js in js/vendor) in .pg-hs__img[data-glass-mark-hero="<page>"].

   Each page's framing and glass settings come from the Glass mark lab (PAGES below, keyed by the attribute value). The
   motion is shared: progress swings from 0 (open slats) to 0.40 and back, never further, so the C never closes into the
   solid logo; the mark also rolls endlessly and slowly (5 degrees a second, one turn in 72s).

   The <img> under the canvas is the animation's first frame (assets/img/hero-<page>-mark*, rendered from this engine
   with the same settings; AVIF/WebP at 1280/2048/3072 wide, a square centre crop at 640/960 for mobile, JPEG
   fallbacks; scratchpad tooling re-renders and encodes them): it shows while the engine loads, then the canvas fades in over it without a jump, because the
   engine's clock starts at its first drawn frame. Re-render the poster whenever a page's settings change. It also stays
   as the fallback (no WebGL, any error, a lost context). Reduced motion: one still frame at 0.40, no motion.
   Used on every page with the hero image. */
import { createGlassMark } from './glass-mark.js?v=11';

const GLASS = {
  shape: 'logo', slices: 60, gap: 0.03, depth: 3.2, minWidth: 0.07, twist: 0,
  roughness: 0.2, transmission: 1, thickness: 0.5, edges: 0.75, rim: 0.12, rimPower: 5,
  faceLight: 0, panelLight: 0.26, corner: 0.32, ior: 1.45, glow: 0.05, theme: 'dark',
};

const MOTION = {
  mode: 'swing', swingLow: 0, swingHigh: 0.4, swingOut: 4.5, swingBack: 4.5, swingHold: 1.2,
  rollSpeed: 5,
};

export const PAGES = {
  home: { zoom: 3.68, focusX: 0.4, focusY: -1.5, rotX: -60, rotY: -20, roll: -8, envIntensity: 0.95 },
  'what-we-do': { zoom: 3.7, focusX: -0.3, focusY: 6.5, rotX: 11, rotY: 3, roll: -67, envIntensity: 0.7 },
  clients: { zoom: 4, focusX: -0.5, focusY: 3.2, rotX: 45, rotY: 24, roll: -68, envIntensity: 0.7 },
  experiences: { zoom: 4, focusX: 4.8, focusY: -4.8, rotX: -36, rotY: 24, roll: 16, envIntensity: 0.7 },
  'who-we-are': { zoom: 4, focusX: 0, focusY: -2.8, rotX: 60, rotY: -3, roll: 48, envIntensity: 0.7 },
};

export const settings = page => ({ ...GLASS, ...(PAGES[page] || PAGES.home), ...MOTION });

const box = document.querySelector('.pg-hs__img[data-glass-mark-hero]');
// start once the still is on screen and the page is idle, so building the scene never competes with the first paint
// or the hero text's word animation (the still is the same frame, so the later start is invisible)
function start() {
  try { createGlassMark(box, settings(box.getAttribute('data-glass-mark-hero') || 'home')); } catch (e) { /* keep the still */ }
}
function whenIdle() {
  if (window.requestIdleCallback) requestIdleCallback(start, { timeout: 1500 });
  else setTimeout(start, 300);
}
if (box) {
  const img = box.querySelector('img');
  if (!img || img.complete) whenIdle();
  else { img.addEventListener('load', whenIdle, { once: true }); img.addEventListener('error', whenIdle, { once: true }); }
}
