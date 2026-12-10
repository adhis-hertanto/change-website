/* Change website: the 3D glass pillar marks (js/glass-pillars.js) in the pillar frames of the real pages.

   Every frame that holds a <canvas data-pillar-art="activation|culture|brand"> (home: What we do cards; What we do:
   the sticky frame's layers and the small frames shown on narrow screens) gets the 3D mark of that pillar. A frame
   is mounted the first time it comes near the screen, so frames that are never shown (display:none at this width)
   never take a WebGL context. Once the 3D mark has drawn, the frame is marked data-glass-mark="on" (the CSS then
   drops the old image filters) and the 2D canvas is removed. Without WebGL, or if anything fails, the PNG and the
   2D loop (js/pillar-art.js) stay as they were. */
import { createPillarMark } from './glass-pillars.js?v=10';

// colour treatment per pillar: 01 dark, 02 light, 03 grey (the PNG fallback's CSS filters match)
const THEMES = { activation: 'dark', culture: 'light', brand: 'grey' };

const frames = [...document.querySelectorAll('canvas[data-pillar-art]')].map(cv => ({ cv, box: cv.parentElement, shape: cv.dataset.pillarArt }));

if (frames.length && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      io.unobserve(e.target);
      const f = frames.find(x => x.box === e.target);
      if (!f) continue;
      try {
        const mark = createPillarMark(f.box, { shape: f.shape, theme: THEMES[f.shape] || 'dark' });
        if (!mark) continue;
        // the 2D loop goes once the 3D mark is on screen (the engine sets data-glass-mark="on" after its first frame)
        const mo = new MutationObserver(() => {
          if (f.box.getAttribute('data-glass-mark') === 'on') { mo.disconnect(); f.cv.remove(); }
        });
        mo.observe(f.box, { attributes: true, attributeFilter: ['data-glass-mark'] });
      } catch (err) { /* keep the PNG and the 2D loop */ }
    }
  }, { rootMargin: '300px 0px' });
  for (const f of frames) io.observe(f.box);
}
