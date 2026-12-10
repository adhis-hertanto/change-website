/* Home hero: the 3D glass mark (js/glass-mark.js, Three.js in js/vendor) in .pg-hs__img[data-glass-mark-hero].

   Settings come from the Glass mark lab. Progress swings from 0 (open slats) to 0.40 and back, never further: the C
   never closes into the solid logo here. The mark also rolls endlessly and slowly (5 degrees a second, one turn in 72s). The still JPG under the canvas stays as poster and fallback (no WebGL, any
   error, a lost context). Reduced motion: one still frame at 0.40, no motion. The other pages keep js/hero-glass.js. */
import { createGlassMark } from './glass-mark.js';

const HERO = {
  shape: 'logo', zoom: 3.68, focusX: 0.4, focusY: -1.5, rotX: -60, rotY: -20, roll: -8,
  slices: 60, gap: 0.03, depth: 3.2, minWidth: 0.07, twist: 0,
  roughness: 0.2, transmission: 1, thickness: 0.5, edges: 0.75, rim: 0.12, rimPower: 5,
  faceLight: 0, panelLight: 0.26, corner: 0.32, ior: 1.45, envIntensity: 0.95, glow: 0.05, theme: 'dark',
  mode: 'swing', swingLow: 0, swingHigh: 0.4, swingOut: 4.5, swingBack: 4.5, swingHold: 1.2,
  rollSpeed: 5, // a slow endless roll: one full turn every 72s
};

const box = document.querySelector('.pg-hs__img[data-glass-mark-hero]');
if (box) {
  try { createGlassMark(box, HERO); } catch (e) { /* keep the still */ }
}
