/* Change website: the 3D glass pillar marks (js/glass-pillars.js) in the pillar frames of the real pages.

   Every frame that holds a <canvas data-pillar-art="activation|culture|brand"> (home: What we do cards; What we do:
   the sticky frame's layers and the small frames shown on narrow screens) gets the 3D mark of that pillar. A frame
   is mounted the first time it comes near the screen, so frames that are never shown (display:none at this width)
   never take a WebGL context. Once the 3D mark has drawn, the frame is marked data-glass-mark="on" (the CSS then
   drops the old image filters) and the 2D canvas is removed. Without WebGL, or if anything fails, the PNG and the
   2D loop (js/pillar-art.js) stay as they were. */
import { createPillarMark } from './glass-pillars.js?v=12';

// colour treatment per pillar: 01 dark, 02 light, 03 grey (the PNG fallback's CSS filters match)
const THEMES = { activation: 'dark', culture: 'light', brand: 'grey' };

const frames = [...document.querySelectorAll('canvas[data-pillar-art]')].map(cv => ({ cv, box: cv.parentElement, shape: cv.dataset.pillarArt }));

/* What We Do's sticky frame stacks one layer per pillar, wiped open by --w2 / --w3 (js/pillars.js). A layer that is fully
   covered (or not yet wiped in) skips its render. */
const wpFrame = document.querySelector('.pg-wp__frame');
const wv = n => parseFloat(wpFrame.style.getPropertyValue('--w' + n)) || 0;
function hiddenTest(box) {
  if (!wpFrame || !box.classList.contains('pg-wp__layer')) return null;
  if (box.classList.contains('pg-wp__layer--1')) return () => wv(2) >= 1;
  if (box.classList.contains('pg-wp__layer--2')) return () => wv(2) <= 0 || wv(3) >= 1;
  if (box.classList.contains('pg-wp__layer--3')) return () => wv(3) <= 0;
  return null;
}

/* Mounting one is costly (a WebGL context, its lighting environment, the glass material): frames are started one at a
   time, each in an idle moment (requestIdleCallback, or a short timeout), from a viewport and a half ahead, so the
   work is done before the reader gets there and never piles up in one long task that stalls the scroll. */
const queue = [];
let busy = false;
const idle = cb => (window.requestIdleCallback ? requestIdleCallback(cb, { timeout: 700 }) : setTimeout(cb, 60));
let waiting = false;
function pump() {
  if (busy || !queue.length) return;
  // not under the first-visit splash: its own animation needs the main thread; start once it has gone
  if (document.documentElement.classList.contains('is-splash')) {
    if (!waiting) { waiting = true; document.addEventListener('chg:splashdone', () => { waiting = false; pump(); }, { once: true }); }
    return;
  }
  busy = true;
  idle(() => {
    const f = queue.shift();
    mount(f);
    busy = false;
    pump();
  });
}
function mount(f) {
  try {
    const mark = createPillarMark(f.box, { shape: f.shape, theme: THEMES[f.shape] || 'dark', hidden: hiddenTest(f.box) });
    if (!mark) return;
    // the 2D loop goes once the 3D mark is on screen (the engine sets data-glass-mark="on" after its first frame)
    const mo = new MutationObserver(() => {
      if (f.box.getAttribute('data-glass-mark') === 'on') { mo.disconnect(); f.cv.remove(); }
    });
    mo.observe(f.box, { attributes: true, attributeFilter: ['data-glass-mark'] });
  } catch (err) { /* keep the PNG and the 2D loop */ }
}

const add = f => { if (f.queued) return; f.queued = true; queue.push(f); };
if (frames.length && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const f = frames.find(x => x.box === e.target);
      if (f) { add(f); queue.sort((x, y) => frames.indexOf(x) - frames.indexOf(y)); }
    }
    pump();
  }, { rootMargin: '150% 0px' });
  for (const f of frames) io.observe(f.box);
  /* and once the page has loaded (and the splash, if any, has gone), every frame shown at this width is started in
     page order in idle moments, so by the time the reader scrolls there the work is done */
  const warm = () => { frames.forEach(f => { if (f.box.getClientRects().length) add(f); }); pump(); };
  const afterLoad = () => setTimeout(warm, 400);
  const whenLoaded = () => (document.readyState === 'complete' ? afterLoad() : window.addEventListener('load', afterLoad, { once: true }));
  if (document.documentElement.classList.contains('is-splash')) document.addEventListener('chg:splashdone', whenLoaded, { once: true });
  else whenLoaded();
}
