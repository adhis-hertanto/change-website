/* Change website: Insights carousel (Home and What We Do pages; styles in css/insights.css).
   Initialises every .pg-insh section on the page: Previous / Next move one card, drag or swipe, trackpad swipe,
   and the arrow keys while the section has focus. The counter shows the first visible card (01 /05). Each card is
   one link, so Tab reaches every card and a card scrolled out of view is brought back into view when it is focused.
   Reduced motion: the slides jump (the transition is off in the CSS). */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };

  function carousel(sec) {
    var vp = $('.pg-insh__viewport', sec), track = $('.pg-insh__track', sec);
    if (!vp || !track) return;
    var btns = $$('.pg-insh__btn', sec), prev = btns[0], next = btns[1];
    var now = $('[data-insh-now]', sec), total = $('[data-insh-total]', sec);
    var cards = $$('.pg-insh__card', track), idx = 0;
    if (total) total.textContent = pad(cards.length);

    function step() { return cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : (cards[0] ? cards[0].offsetWidth : 0); }
    /* furthest the strip can travel: the last card's right edge meets the right edge of the viewport */
    function maxShift() { return Math.max(0, track.scrollWidth - vp.clientWidth); }
    function maxIdx() { return Math.max(0, Math.ceil(maxShift() / Math.max(1, step()) - .05)); }
    function visible() { return Math.max(1, Math.floor(vp.clientWidth / Math.max(1, step()) + .02)); }
    function shiftFor(i) { return Math.min(i * step(), maxShift()); }
    function go(i) {
      idx = clamp(i, 0, maxIdx());
      track.style.transform = 'translateX(' + (-shiftFor(idx)) + 'px)';
      if (prev) prev.disabled = idx === 0;
      if (next) next.disabled = idx >= maxIdx();
      if (now) now.textContent = pad(idx + 1);
    }
    if (prev) prev.addEventListener('click', function () { go(idx - 1); });
    if (next) next.addEventListener('click', function () { go(idx + 1); });

    /* arrow keys while the carousel has focus */
    sec.setAttribute('tabindex', '0');
    sec.addEventListener('keydown', function (e) {
      if (e.target.closest && e.target.closest('input,textarea,select')) return;
      if (e.key === 'ArrowRight') { go(idx + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { go(idx - 1); e.preventDefault(); }
    });

    /* Tab to a card that is off screen: slide it into view (and undo any scroll the browser did) */
    sec.addEventListener('focusin', function (e) {
      var c = e.target.closest && e.target.closest('.pg-insh__card'); if (!c) return;
      var i = cards.indexOf(c);
      if (i < idx) go(i); else if (i > idx + visible() - 1) go(i - visible() + 1);
      vp.scrollLeft = 0;
    });

    /* drag or swipe */
    var sx = 0, sy = 0, dx = 0, down = false, moved = false;
    vp.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && e.button !== 0) return; down = true; moved = false; sx = e.clientX; sy = e.clientY; dx = 0; });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - sy)) { moved = true; track.classList.add('is-dragging'); }
      if (moved) track.style.transform = 'translateX(' + (-shiftFor(idx) + dx) + 'px)';
    });
    function up() {
      if (!down) return; down = false;
      track.classList.remove('is-dragging');
      if (moved) go(idx + (dx < -40 ? 1 : dx > 40 ? -1 : 0));
    }
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    /* a drag must not open the card it ended on */
    vp.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    vp.addEventListener('dragstart', function (e) { e.preventDefault(); });

    /* trackpad swipe */
    var wl = 0;
    vp.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 20) return;
      e.preventDefault();
      var t = Date.now(); if (t - wl < 500) return; wl = t;
      go(idx + (e.deltaX > 0 ? 1 : -1));
    }, { passive: false });

    window.addEventListener('resize', function () { go(idx); });
    go(0);
  }

  function init() { $$('.pg-insh').forEach(carousel); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
