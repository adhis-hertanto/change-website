/* Change website: Home page behaviour.
   1. Hero: copy and nav fade out over the first part of the scroll
   2. Experiences grid: on touch, a first tap shows the tile state and a second tap opens the link
   3. Clients sector list: with a mouse, a sector image replaces the cursor and follows the pointer
   The Insights carousel is in js/insights.js (shared with the What We Do page). */
(function () {
  'use strict';
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  /* =====================================================================
     1. Hero fade: --o runs 0 to 1 over the first 70% of the hero's height
     ===================================================================== */
  (function heroFade() {
    var hero = $('.pg-hs'), st = hero && $('.pg-hs__stage', hero);
    if (!st) return;
    var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    var cur = -1;
    function update() {
      var span = Math.max(1, hero.offsetHeight - st.offsetHeight);
      var p = (window.scrollY || window.pageYOffset) / span;
      var o = rm ? 0 : clamp(p, 0, 1);
      if (o === cur) return; cur = o;
      st.style.setProperty('--o', o.toFixed(4));
    }
    var t = 0;
    window.addEventListener('scroll', function () { if (!t) t = requestAnimationFrame(function () { t = 0; update(); }); }, { passive: true });
    window.addEventListener('resize', update);
    update();
  })();

  /* =====================================================================
     2. Experiences grid: touch shows the hover state on the first tap
     ===================================================================== */
  (function experienceTiles() {
    var tiles = $$('.pg-exg__tile');
    if (!tiles.length) return;
    var touch = false;
    function clear(except) { tiles.forEach(function (t) { if (t !== except) t.classList.remove('is-hover'); }); }
    tiles.forEach(function (t) {
      t.addEventListener('pointerdown', function (e) { touch = e.pointerType !== 'mouse'; });
      t.addEventListener('click', function (e) {
        if (!touch || t.classList.contains('is-hover')) return;
        e.preventDefault();
        clear(t);
        t.classList.add('is-hover');
      });
      t.addEventListener('blur', function () { t.classList.remove('is-hover'); });
    });
    /* a tap anywhere else puts the tile back */
    document.addEventListener('pointerdown', function (e) { if (!e.target.closest || !e.target.closest('.pg-exg__tile')) clear(null); });
  })();

  /* =====================================================================
     3. Clients: sector image cursor (mouse only, not with reduced motion)
     ===================================================================== */
  (function sectorCursor() {
    var flow = $('.pg-sec__flow'), cur = $('.pg-sec__cursor');
    if (!flow || !cur || rm || !window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    var box = $('.pg-sec__img', cur), placeholder = box.innerHTML, names = $$('.pg-sec__name', flow);
    var shown = null, on = false, raf = 0, last = 0, px = 0, py = 0, cx = 0, cy = 0;
    flow.classList.add('is-cursor');
    /* swap the image per sector: a name's data-img, or the placeholder until images are supplied */
    function show(name) {
      if (name === shown) return; shown = name;
      var src = name.getAttribute('data-img');
      if (!src) { box.innerHTML = placeholder; return; }
      var img = document.createElement('img'); img.src = src; img.alt = '';
      box.replaceChildren(img);
    }
    function place() { cur.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0)'; }
    /* ease towards the pointer by elapsed time (about 120ms to settle) so it feels the same at any frame rate */
    function frame(now) {
      raf = 0;
      var k = last ? 1 - Math.exp(-(now - last) / 40) : 1; last = now;
      cx += (px - cx) * k; cy += (py - cy) * k;
      place();
      if (on && (Math.abs(px - cx) > .3 || Math.abs(py - cy) > .3)) raf = requestAnimationFrame(frame); else last = 0;
    }
    function aim(e) { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(frame); }
    function hide() {
      on = false; cur.classList.remove('is-on');
    }
    flow.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      on = true; px = cx = e.clientX; py = cy = e.clientY; place();
      show(e.target.closest && e.target.closest('.pg-sec__name') || names[0]);
      cur.classList.add('is-on');
    });
    flow.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      if (!on) { on = true; cur.classList.add('is-on'); }
      var n = e.target.closest && e.target.closest('.pg-sec__name');
      if (n) show(n);
      aim(e);
    });
    flow.addEventListener('pointerleave', hide);
    /* scrolling moves the list under a still pointer: hide the image once the pointer is off the list */
    window.addEventListener('scroll', function () {
      if (!on) return;
      var r = flow.getBoundingClientRect();
      if (px < r.left || px > r.right || py < r.top || py > r.bottom) hide();
    }, { passive: true });
  })();

  /* =====================================================================
     2. What We Do: tint the cards that sit behind the active one
     ===================================================================== */
  (function pillarStack() {
    var cards = $$('.pg-wwd__card');
    if (cards.length < 2) return;
    function update() {
      var sticky = getComputedStyle(cards[0]).position === 'sticky';
      /* the cards pin 88 design px apart; that step scales with the viewport, so read it back */
      var stepPx = sticky ? (parseFloat(getComputedStyle(cards[1]).top) - parseFloat(getComputedStyle(cards[0]).top)) || 88 : 88;
      cards.forEach(function (c, i) {
        var behind = 0;
        if (sticky) {
          var r = c.getBoundingClientRect();
          for (var j = i + 1; j < cards.length; j++) {
            /* a later card covers this one once it has slid up over most of its body */
            if (cards[j].getBoundingClientRect().top < r.top + stepPx * 128 / 88) behind++;
          }
        }
        if (behind) c.setAttribute('data-behind', Math.min(2, behind)); else c.removeAttribute('data-behind');
      });
    }
    /* cards of different heights would leave the stack at different moments, the last one sliding
       over the headings above it. Pad each card's bottom margin by its height difference from the
       last card so they all let go together (see the margins in css/site.css). */
    function fit() {
      var last = cards[cards.length - 1].offsetHeight;
      cards.forEach(function (c, i) {
        /* may be negative for a taller card, but never below the margin it is added to */
        var step = (parseFloat(getComputedStyle(cards[1]).top) - parseFloat(getComputedStyle(cards[0]).top)) || 0;
        var fix = i < cards.length - 1 ? Math.max(-(cards.length - 1 - i) * step, last - c.offsetHeight) : 0;
        c.style.setProperty('--stack-fix', fix + 'px');
        if (cards[i + 1]) cards[i + 1].style.setProperty('--stack-fix-prev', fix + 'px');
      });
    }
    var t = 0;
    window.addEventListener('scroll', function () { if (!t) t = requestAnimationFrame(function () { t = 0; update(); }); }, { passive: true });
    window.addEventListener('resize', function () { fit(); update(); });
    window.addEventListener('load', fit);
    fit(); update();
  })();

})();
