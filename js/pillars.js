/* Change website: pillar rows (What We Do page and Home). Pillar rows stack (CSS position:sticky, 1024 and up, motion allowed);
   this fills each row's progress segment (--p, 0 to 1) from when the row pins until the next row pins,
   the last row until the stack's end, and keeps it full once passed. */
(function () {
  'use strict';
  var stack = document.querySelector('.pg-wr__stack');
  if (!stack || !window.matchMedia) return;
  var rows = Array.prototype.slice.call(stack.querySelectorAll('.pg-wr__row'));
  if (!rows.length) return;
  var mq = window.matchMedia('(min-width:1024px) and (prefers-reduced-motion:no-preference)');
  var starts = [], ends = [], on = false, ticking = false;

  function measure() {
    var y = window.pageYOffset;
    var top = stack.getBoundingClientRect().top + y;
    var acc = top;
    starts = rows.map(function (r) {
      var s = acc - (parseFloat(getComputedStyle(r).top) || 0);
      acc += r.offsetHeight;
      return s;
    });
    var last = rows[rows.length - 1];
    var stackEnd = top + stack.offsetHeight - (parseFloat(getComputedStyle(last).top) || 0) - last.offsetHeight;
    ends = starts.map(function (s, i) { return i < starts.length - 1 ? starts[i + 1] : stackEnd; });
  }
  function paint() {
    ticking = false;
    var y = window.pageYOffset;
    rows.forEach(function (r, i) {
      var span = ends[i] - starts[i];
      var p = span > 0 ? (y - starts[i]) / span : (y >= starts[i] ? 1 : 0);
      r.style.setProperty('--p', Math.min(1, Math.max(0, p)).toFixed(4));
    });
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }
  function onResize() { if (on) { measure(); onScroll(); } }
  function update() {
    if (mq.matches && !on) {
      on = true;
      measure(); paint();
      window.addEventListener('scroll', onScroll, { passive: true });
    } else if (!mq.matches && on) {
      on = false;
      window.removeEventListener('scroll', onScroll);
      rows.forEach(function (r) { r.style.removeProperty('--p'); });
    }
  }
  window.addEventListener('resize', onResize);
  window.addEventListener('load', onResize);
  if (mq.addEventListener) mq.addEventListener('change', update); else if (mq.addListener) mq.addListener(update);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(onResize);
  update();
})();
