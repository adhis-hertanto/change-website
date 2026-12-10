/* Home hero, 3D glass mark (comparison build).

   Off by default: the home hero keeps js/hero-glass.js (the fluted PNG loop). Add ?hero=3d to the URL to draw the
   live glass mark (js/glass-mark.js) in the same box instead; the still JPG stays underneath as the fallback.
   Whenever a ?hero= parameter is present a small switch appears bottom left so the two can be compared in place.
   The mark waits for the splash to finish, so the assembly is seen. */
import { createGlassMark, PRESETS } from './glass-mark.js';

const root = document.documentElement;
const mode = root.getAttribute('data-hero');
const box = document.querySelector('[data-glass-mark-hero]');

if (box && mode === '3d') {
  try {
    const mark = createGlassMark(box, { ...PRESETS.hero });
    if (mark && root.classList.contains('is-splash')) document.addEventListener('chg:splashdone', () => mark.restart(0), { once: true });
    window.chgGlassMark = mark;
  } catch (e) { /* the still stays */ }
}

if (box && mode) {
  const bar = document.createElement('div');
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Hero comparison');
  bar.style.cssText = 'position:fixed;left:16px;bottom:16px;z-index:9999;display:flex;gap:4px;padding:4px;border-radius:999px;background:rgba(3,7,18,.82);backdrop-filter:blur(8px);font:500 13px/1 Figtree,system-ui,sans-serif';
  const opts = [['current', 'Current hero'], ['3d', '3D glass mark']];
  for (const [v, label] of opts) {
    const a = document.createElement('a');
    const u = new URL(location.href); u.searchParams.set('hero', v);
    a.href = u.pathname + u.search;
    a.textContent = label;
    const on = (mode === '3d') === (v === '3d');
    if (on) a.setAttribute('aria-current', 'true');
    a.style.cssText = 'padding:9px 14px;border-radius:999px;text-decoration:none;' + (on ? 'background:#fff;color:#030712' : 'color:#d1d5db');
    bar.appendChild(a);
  }
  document.body.appendChild(bar);
}
