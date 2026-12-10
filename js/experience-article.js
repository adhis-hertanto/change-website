/* Experience detail page: sticky anchor rail.
   Desktop: the five section names in columns 1 to 3, sticking 32px below the nav. Mobile: the rail is hidden and a pill
   floats at the bottom of the screen with the current section ("02 / 05  The brief"); tapping it opens a bottom sheet
   with all five (Escape, the scrim or the close button shut it; focus returns to the pill). The pill shows once the
   reader is in the sections and hides at the Next experience link and the footer.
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

  /* distance kept above the section: the fixed nav's band plus 32 board px (measured from a probe so it follows the CSS) */
  function offset() { var d = document.createElement('div'); d.style.cssText = 'position:absolute;visibility:hidden;width:calc(var(--nav-h) + 2 * var(--nav-top) + 32 * var(--px))'; page.appendChild(d); var w = d.getBoundingClientRect().width; d.remove(); return w || 96; }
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
    pillSet(i);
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
    pillPlace();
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

  /* ---- mobile pill and sheet ---- */
  var total = items.length, pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var pill = document.createElement('div');
  pill.className = 'dt-pill is-away';
  pill.innerHTML = '<button class="dt-pill__btn" type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="dt-sheet">' +
    '<span class="dt-pill__num"></span><span class="dt-pill__label"></span><svg class="chg-icon" aria-hidden="true"><use href="#i-chevron-down"></use></svg></button>';
  var pbtn = $('button', pill), pnum = $('.dt-pill__num', pill), plabel = $('.dt-pill__label', pill);
  var sheet = document.createElement('div');
  sheet.className = 'dt-sheet'; sheet.id = 'dt-sheet'; sheet.hidden = true;
  sheet.innerHTML = '<div class="dt-sheet__scrim" data-close></div><div class="dt-sheet__panel" role="dialog" aria-modal="true" aria-labelledby="dt-sheet-h" tabindex="-1">' +
    '<div class="dt-sheet__head"><h2 class="dt-sheet__title" id="dt-sheet-h">On this page</h2><button class="dt-sheet__close" type="button" aria-label="Close" data-close><svg class="chg-icon" aria-hidden="true"><use href="#i-close"></use></svg></button></div>' +
    '<ol class="dt-sheet__list"></ol></div>';
  var list = $('.dt-sheet__list', sheet), panel = $('.dt-sheet__panel', sheet);
  var slinks = items.map(function (it) {
    var li = document.createElement('li'), a = document.createElement('a');
    a.href = '#' + it.sec.id; a.textContent = it.a.textContent;
    li.appendChild(a); list.appendChild(li); return a;
  });
  var host = page.closest('.chg-root') || document.body;           /* inside the root: the brand font and type styles */
  host.appendChild(pill); host.appendChild(sheet);

  function pillSet(i) {
    pnum.textContent = pad(i + 1) + ' / ' + pad(total);
    plabel.textContent = items[i].a.textContent;
    pbtn.setAttribute('aria-label', 'On this page: ' + items[i].a.textContent + ', section ' + (i + 1) + ' of ' + total);
    slinks.forEach(function (a, n) { a.classList.toggle('is-active', n === i); if (n === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  /* shown from the moment the first section reaches the lower part of the screen until the Next experience link (or the
     footer) comes up; hidden while the sheet is open */
  var endEl = $('.dt__next') || $('.pg-contact');
  function pillPlace() {
    if (!mobile.matches) return;
    var vh = window.innerHeight;
    var on = items[0].sec.getBoundingClientRect().top < vh * 0.7 && (!endEl || endEl.getBoundingClientRect().top > vh - 40) && sheet.hidden;
    pill.classList.toggle('is-away', !on);
  }
  var closing = 0;
  function openSheet() {
    window.clearTimeout(closing);
    sheet.hidden = false;
    void sheet.offsetWidth;                                       /* start the slide from below */
    sheet.classList.add('is-open');
    document.documentElement.classList.add('is-toc-open');
    pbtn.setAttribute('aria-expanded', 'true');
    pill.classList.add('is-away');
    (slinks[active] || panel).focus({ preventScroll: true });
  }
  function closeSheet(refocus) {
    if (sheet.hidden) return;
    sheet.classList.remove('is-open');
    document.documentElement.classList.remove('is-toc-open');
    pbtn.setAttribute('aria-expanded', 'false');
    closing = window.setTimeout(function () { sheet.hidden = true; pillPlace(); }, reduce.matches ? 0 : 500);
    if (refocus) pbtn.focus({ preventScroll: true });
  }
  pbtn.addEventListener('click', openSheet);
  $$('[data-close]', sheet).forEach(function (b) { b.addEventListener('click', function () { closeSheet(true); }); });
  sheet.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { e.preventDefault(); closeSheet(true); return; }
    if (e.key !== 'Tab') return;                                  /* keep focus inside the sheet */
    var f = $$('a, button', panel), first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  slinks.forEach(function (a, n) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      closeSheet(false);
      setActive(n);
      scrollToSection(items[n]);
      if (items[n].h) items[n].h.focus({ preventScroll: true });
    });
  });
  mobile.addEventListener ? mobile.addEventListener('change', function () { closeSheet(false); pill.classList.add('is-away'); request(); }) : null;
  pillSet(Math.max(0, active));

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
