/* Experience detail page: sticky anchor rail.
   Desktop: the five section names in columns 1 to 3, sticking 32px from the top. Mobile: a horizontal bar stuck to the top
   of the screen that scrolls sideways to keep the active name in view.
   - Click or Enter scrolls to the section (duration-slow, ease-out-expo, 32px offset; reduced motion jumps) and moves
     focus to the section heading. The hash updates with history.replaceState, so nothing jumps.
   - The active link follows the scroll: the last section whose top has passed 35% of the viewport height.
   - The square marker fades between links in CSS (css/experience-article.css); reduced motion: no fade. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  var mobile = window.matchMedia('(max-width: 767px)');

  var page = $('.dt'), rail = $('.dt__rail'), toc = $('[data-toc]');
  if (!page || !rail || !toc) return;
  var links = $$('a[href^="#"]', toc);
  var items = links.map(function (a) {
    var sec = document.getElementById(a.getAttribute('href').slice(1));
    return sec ? { a: a, sec: sec, h: $('h2', sec) } : null;
  }).filter(Boolean);
  if (!items.length) return;

  var active = -1;
  var lock = false; /* while a click scroll runs, the clicked link stays active */
  var anim = 0;

  /* distance kept above the section: 32px, plus the stuck bar on mobile */
  /* 32 board px, scaled with --px like the CSS (measured from a probe so it follows the viewport) */
  function gap32() { var d = document.createElement('div'); d.style.cssText = 'position:absolute;visibility:hidden;width:calc(32 * var(--px))'; document.body.appendChild(d); var w = d.getBoundingClientRect().width; d.remove(); return w || 32; }
  function offset() { return gap32() + (mobile.matches ? rail.offsetHeight : 0); }
  function setOffset() { page.style.setProperty('--dt-off', offset() + 'px'); }

  function setActive(i, fromScroll) {
    if (i === active) return;
    var first = active === -1;
    active = i;
    items.forEach(function (it, n) {
      it.a.classList.toggle('is-active', n === i);
      if (n === i) it.a.setAttribute('aria-current', 'true'); else it.a.removeAttribute('aria-current');
    });
    keepInView(items[i].a);
    if (!first && history.replaceState) history.replaceState(null, '', '#' + items[i].sec.id);
  }

  /* mobile: slide the bar sideways so the active name is fully visible */
  function keepInView(a) {
    if (!mobile.matches || toc.scrollWidth <= toc.clientWidth) return;
    var left = a.parentNode.offsetLeft - (toc.clientWidth - a.offsetWidth) / 2;
    left = Math.max(0, Math.min(left, toc.scrollWidth - toc.clientWidth));
    if (reduce.matches || typeof toc.scrollTo !== 'function') toc.scrollLeft = left;
    else toc.scrollTo({ left: left, behavior: 'smooth' });
  }

  function onScroll() {
    if (lock) return;
    var line = window.innerHeight * 0.35, idx = 0;
    items.forEach(function (it, n) { if (it.sec.getBoundingClientRect().top <= line) idx = n; });
    setActive(idx, true);
  }
  var ticking = false;
  function request() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () { ticking = false; onScroll(); });
  }

  /* scroll with duration-slow and ease-out-expo (the browser's smooth scroll cannot take either) */
  function easeOutExpo(t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); }
  function jump(y) { window.scrollTo({ top: y, left: 0, behavior: 'instant' }); }
  function stop() {
    if (anim) { window.cancelAnimationFrame(anim); anim = 0; }
    lock = false;
    ['wheel', 'touchstart', 'keydown'].forEach(function (t) { window.removeEventListener(t, stop); });
  }
  function scrollToSection(it) {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var to = Math.max(0, Math.min(max, it.sec.getBoundingClientRect().top + window.pageYOffset - offset()));
    stop();
    if (reduce.matches) { jump(to); return; }
    var from = window.pageYOffset, dist = to - from, dur = 800, t0 = null;
    if (Math.abs(dist) < 2) return;
    lock = true;
    ['wheel', 'touchstart', 'keydown'].forEach(function (t) { window.addEventListener(t, stop, { passive: true }); });
    (function step(now) {
      if (t0 === null) t0 = now;
      var p = Math.min(1, (now - t0) / dur);
      jump(from + dist * easeOutExpo(p));
      if (p < 1) anim = window.requestAnimationFrame(step);
      else { anim = 0; stop(); onScroll(); }
    })(performance.now());
    /* performance.now() above and rAF timestamps share one clock */
  }

  links.forEach(function (a, n) {
    a.addEventListener('click', function (e) {
      var it = items.filter(function (x) { return x.a === a; })[0];
      if (!it) return;
      e.preventDefault();
      setActive(items.indexOf(it));
      scrollToSection(it);
      if (it.h) it.h.focus({ preventScroll: true });
    });
  });

  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', function () { setOffset(); request(); });
  setOffset();

  /* opened with a hash: the browser has jumped already, with the old offset; place it again and mark the link */
  var start = decodeURIComponent(location.hash.slice(1));
  var hit = items.filter(function (it) { return it.sec.id === start; })[0];
  if (hit) {
    var settle = function () {
      setOffset();
      jump(Math.max(0, hit.sec.getBoundingClientRect().top + window.pageYOffset - offset()));
      active = -1; setActive(items.indexOf(hit));
    };
    if (document.readyState === 'complete') settle(); else window.addEventListener('load', settle);
  } else onScroll();
})();
