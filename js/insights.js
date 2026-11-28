/* Change website: Insights carousel (Home and What We Do pages; styles in css/insights.css).
   Initialises every .pg-insh section on the page: Previous / Next slide one card, drag or swipe,
   trackpad swipe, and the arrow keys while the section has focus. The whole card is clickable. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };

  function carousel(sec) {
    var vp = $('.pg-insh__viewport', sec), track = $('.pg-insh__track', sec);
    if (!vp || !track) return;
    var btns = $$('.pg-insh__btn', sec), prev = btns[0], next = btns[1];
    var cards = $$('.pg-insh__card', track), idx = 0;
    function step() { return cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : (cards[0] ? cards[0].offsetWidth : 0); }
    function maxIdx() {
      var over = track.scrollWidth - vp.clientWidth + parseFloat(getComputedStyle(vp).paddingRight || 0);
      return Math.max(0, Math.ceil(over / Math.max(1, step()) - .05));
    }
    function go(i) {
      idx = clamp(i, 0, maxIdx());
      track.style.transform = 'translateX(' + (-idx * step()) + 'px)';
      if (prev) prev.disabled = idx === 0;
      if (next) next.disabled = idx >= maxIdx();
    }
    if (prev) prev.addEventListener('click', function () { go(idx - 1); });
    if (next) next.addEventListener('click', function () { go(idx + 1); });

    /* arrow keys while the carousel has focus */
    sec.setAttribute('tabindex', '0');
    sec.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { go(idx + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { go(idx - 1); e.preventDefault(); }
    });

    /* drag or swipe */
    var sx = 0, sy = 0, dx = 0, down = false, moved = false;
    vp.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse' && e.button !== 0) return; down = true; moved = false; sx = e.clientX; sy = e.clientY; dx = 0; });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      dx = e.clientX - sx;
      if (!moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - sy)) { moved = true; track.classList.add('is-dragging'); }
      if (moved) track.style.transform = 'translateX(' + (-idx * step() + dx) + 'px)';
    });
    function up() {
      if (!down) return; down = false;
      track.classList.remove('is-dragging');
      if (moved) go(idx + (dx < -40 ? 1 : dx > 40 ? -1 : 0));
    }
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    vp.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    vp.addEventListener('dragstart', function (e) { e.preventDefault(); });

    /* trackpad swipe */
    var wl = 0;
    vp.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 20) return;
      e.preventDefault();
      var now = Date.now(); if (now - wl < 500) return; wl = now;
      go(idx + (e.deltaX > 0 ? 1 : -1));
    }, { passive: false });

    /* the whole card is clickable */
    cards.forEach(function (c) {
      var a = $('.pg-insh__more', c); if (!a) return;
      c.addEventListener('click', function (e) { if (!moved && !e.target.closest('a')) a.click(); });
    });

    window.addEventListener('resize', function () { go(idx); });
    go(0);
  }

  function init() { $$('.pg-insh').forEach(carousel); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
