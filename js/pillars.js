/* Change website: What We Do pillars. The sticky image holds one layer per pillar; this sets --w2 and --w3 (0 to 1)
   on .pg-wp__frame so the next layer wipes up over the current one (clip-path, see css/pillars.css). Each wipe is
   linked to the scroll position, linear, and finishes when the next pillar's title reaches the top third of the
   viewport; it starts 57% of the viewport height earlier. With reduced motion the layers swap without a wipe.
   Below 768px the image column is hidden and nothing runs. */
(function () {
  'use strict';
  var frame = document.querySelector('.pg-wp__frame');
  var titles = Array.prototype.slice.call(document.querySelectorAll('.pg-wp__title'));
  if (!frame || titles.length < 2 || !window.matchMedia) return;
  var desktop = window.matchMedia('(min-width:768px)');
  var reduced = window.matchMedia('(prefers-reduced-motion:reduce)');
  var END = 0.33, START = 0.9, ticking = false, on = false;

  function paint() {
    ticking = false;
    var vh = window.innerHeight;
    for (var i = 1; i < titles.length; i++) {
      var y = titles[i].getBoundingClientRect().top / vh;
      var p = reduced.matches ? (y <= END ? 1 : 0) : (START - y) / (START - END);
      frame.style.setProperty('--w' + (i + 1), Math.min(1, Math.max(0, p)).toFixed(4));
    }
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(paint); } }
  function update() {
    if (desktop.matches && !on) {
      on = true;
      paint();
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
    } else if (!desktop.matches && on) {
      on = false;
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    }
  }
  function listen(mq) { if (mq.addEventListener) mq.addEventListener('change', update); else if (mq.addListener) mq.addListener(update); }
  function repaint() { if (on) paint(); }
  listen(desktop);
  if (reduced.addEventListener) reduced.addEventListener('change', repaint); else if (reduced.addListener) reduced.addListener(repaint);
  update();
})();
