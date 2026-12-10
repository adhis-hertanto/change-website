/* Change website: shared behaviour (nav menu, hero headline reveal, line transition, drawers, contact form, page transition). */
(function () {
  'use strict';
  var root = document.documentElement;
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Nav menu (mobile: the hamburger button in the nav pill opens the page list) ---------- */
  var menu = $('.pg-nav__burger'), panel = $('#pg-nav-panel'), menuT = 0;
  if (panel) $$('.pg-nav__list li, .pg-nav__legal a, .pg-nav__foot > *', panel).forEach(function (el, i) { el.style.setProperty('--i', i); });
  /* open: show the panel, then add .is-open after a reflow so it unrolls and its links fade in (css/shared.css);
     close: drop .is-open and hide the panel once it has rolled up */
  function setMenu(open) {
    if (!menu || !panel) return;
    menu.setAttribute('aria-expanded', open ? 'true' : 'false');
    window.clearTimeout(menuT);
    if (open) {
      root.classList.add('is-menu-open');
      panel.hidden = false;
      void panel.offsetWidth;
      panel.classList.add('is-open');
    } else {
      panel.classList.remove('is-open');
      var done = function () { panel.hidden = true; root.classList.remove('is-menu-open'); };
      if (rm) done();
      else menuT = window.setTimeout(done, 420);
    }
  }
  if (menu && panel) {
    menu.addEventListener('click', function () { setMenu(menu.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('click', function (e) {
      if (panel.hidden) return;
      if (!panel.contains(e.target) && !menu.contains(e.target)) setMenu(false);
    });
    panel.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { setMenu(false); menu.focus(); } });
    window.matchMedia('(min-width: 768px)').addEventListener('change', function (e) { if (e.matches) setMenu(false); });
  }

  /* ---------- Nav: the mobile glass pill sits beside the button, so it needs the button's width (css/shared.css) ---------- */
  (function navCtaWidth() {
    var cta = $('.pg-nav__cta'), root = $('.chg-root');
    if (!cta || !root) return;
    var set = function () { root.style.setProperty('--nav-cta-w', cta.offsetWidth + 'px'); };
    set();
    window.addEventListener('resize', set);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(set);
  })();

  /* ---------- Nav variants: light or dark, from the background under each part (css/shared.css) ----------
     On scroll and resize (once per frame) the wordmark, the button and the glass strip each look at the page under their own
     centre (elementsFromPoint, skipping the nav itself), walk up to the first element with a mostly opaque background
     colour and set data-on="dark" when that colour is dark. A box that only has an image (the hero) has its own dark
     background colour behind it, so it counts as dark. */
  (function navVariants() {
    var nav = $('.pg-nav'), logo = $('.pg-nav__logo'), cta = $('.pg-nav__cta');
    if (!nav || !logo || !cta || !document.elementsFromPoint) return;
    var isDark = function (x, y) {
      var els = document.elementsFromPoint(x, y);
      for (var i = 0; i < els.length; i++) {
        var el = els[i];
        if (nav.contains(el) || el.closest('.splash')) continue;   /* the splash covers the page only for a moment */
        for (; el && el.nodeType === 1; el = el.parentElement) {
          var m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
          if (m && (m.length < 4 || +m[3] > 0.5)) return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) < 128;
        }
        return false;
      }
      return false;
    };
    var set = function (el, dark) { if (dark) el.setAttribute('data-on', 'dark'); else el.removeAttribute('data-on'); };
    var at = function (el) { var r = el.getBoundingClientRect(); return isDark(r.left + r.width / 2, r.top + r.height / 2); };
    var ticking = false;
    var update = function () {
      ticking = false;
      set(logo, at(logo)); set(cta, at(cta));
      var r = cta.getBoundingClientRect();
      set(nav, isDark(window.innerWidth / 2, r.top + r.height / 2));
    };
    var request = function () { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } };
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    window.addEventListener('load', request);
    document.addEventListener('chg:splashdone', request);   /* look again once the splash has wiped away */
    update();
  })();

  /* ---------- Hero text: word appear on load ----------
     The same look as the appear on scroll below (css/site.css .ap-w / .ap-wi): the words of .pg-hs__title, then those of
     .pg-hs__lead, fade in and rise a little one after another. The heading starts 150ms after load (after the splash has
     wiped away, and once the web font is ready); the lead follows when the heading is about half way. Afterwards the
     word spans are joined back into plain text. Reduced motion: the text is simply visible. */
  (function heroText() {
    var h = $('.pg-hs__title'), lead = $('.pg-hs__lead');
    if (!h || rm) return;
    var DUR = 1300, WORD = 45, SPREAD = 650, START = 150, GAP = 120;
    var split = function (el) {
      var words = [], texts = [];
      (function walk(n) {
        for (var c = n.firstChild; c; c = c.nextSibling) {
          if (c.nodeType === 3) { if (/\S/.test(c.nodeValue)) texts.push(c); }
          else if (c.nodeType === 1) walk(c);
        }
      })(el);
      texts.forEach(function (t) {
        var f = document.createDocumentFragment();
        t.nodeValue.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { f.appendChild(document.createTextNode(part)); return; }
          var w = document.createElement('span'), i = document.createElement('span');
          w.className = 'ap-w'; i.className = 'ap-wi'; i.textContent = part;
          w.appendChild(i); f.appendChild(w); words.push(w);
        });
        t.parentNode.replaceChild(f, t);
      });
      return words;
    };
    var blocks = [h].concat(lead ? [lead] : []);
    var t = START, end = 0;
    blocks.forEach(function (el) {
      el.setAttribute('data-hero-ap', '');
      var ws = split(el), step = Math.min(WORD, SPREAD / Math.max(ws.length - 1, 1)), spread = step * (ws.length - 1);
      ws.forEach(function (w, i) { w.style.setProperty('--ap-d', Math.round(t + i * step) + 'ms'); });
      end = Math.max(end, t + spread + DUR);
      t += GAP + spread * .5;
    });
    var go = function () {
      go = function () {};
      blocks.forEach(function (el) { el.classList.add('is-ap'); });
      window.setTimeout(function () {
        blocks.forEach(function (el) {
          $$('.ap-w', el).forEach(function (w) { w.parentNode.replaceChild(document.createTextNode(w.textContent), w); });
          el.normalize(); el.classList.remove('is-ap');
        });
      }, end + 150);
    };
    var start = function () {
      var timer = window.setTimeout(function () { go(); }, 1500);
      (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(function () { window.clearTimeout(timer); window.requestAnimationFrame(function () { go(); }); });
    };
    /* behind the splash, wait until it has wiped away */
    if (root.classList.contains('is-splash')) document.addEventListener('chg:splashdone', start, { once: true }); else start();
  })();

  /* ---------- Line transition: [data-ln] strips scrubbed to scroll (css/shared.css) ----------
     One rAF-throttled scroll / resize handler sets --p (0 to 1) on each strip block: 0 when its top edge enters at the bottom of the
     viewport, 1 when it is at the top third (or, near the end of the page, as high as the page lets it get), held beyond that.
     Reduced motion: nothing runs and the CSS shows the final state. */
  (function lineTransitions() {
    var els = $$('[data-ln]');
    if (!els.length || rm) return;
    var ticking = false, last = [];
    var update = function () {
      ticking = false;
      var vh = window.innerHeight, y = window.pageYOffset;
      var maxY = Math.max(0, document.documentElement.scrollHeight - vh);
      els.forEach(function (el, i) {
        var top = el.getBoundingClientRect().top;
        var end = Math.max(vh / 3, Math.min(vh * 0.8, top + y - maxY));
        var p = Math.min(1, Math.max(0, (vh - top) / Math.max(1, vh - end)));
        p = Math.round(p * 1000) / 1000;
        if (last[i] !== p) { last[i] = p; el.style.setProperty('--p', p); }
      });
    };
    var request = function () { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } };
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    window.addEventListener('load', request);
    update();
  })();

  /* ---------- Intro band fill: .pg-who__st (css/shared.css) ----------
     The statement is split into its rendered lines; each line is grey and fills with white from left to right, one line after
     another, scrubbed to scroll: from the heading top entering low in the viewport to the heading sitting centred in the
     full-height band. Lines are re-measured on resize. Reduced motion or no JS: the text is plain white. */
  (function introFill() {
    var els = $$('.pg-who__st');
    if (!els.length || rm) return;
    var esc = function (t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
    var items = els.map(function (el) {
      el.removeAttribute('data-statement');
      el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
      return { el: el, words: el.textContent.trim().split(/\s+/), lines: [], w: -1, last: -1 };
    });
    var split = function (it) {
      var el = it.el, w = el.clientWidth;
      if (w === it.w) return;
      it.w = w;
      el.innerHTML = it.words.map(function (t) { return '<span class="w">' + esc(t) + '</span>'; }).join(' ');
      var rows = [], lastTop = null;
      $$('.w', el).forEach(function (n) {
        var t = n.offsetTop;
        if (lastTop === null || Math.abs(t - lastTop) > 2) { rows.push([]); lastTop = t; }
        rows[rows.length - 1].push(n.textContent);
      });
      el.innerHTML = rows.map(function (r) { return '<span class="pg-who__ln" aria-hidden="true">' + esc(r.join(' ')) + '</span>'; }).join(' ');
      it.lines = $$('.pg-who__ln', el);
      it.last = -1;
      el.classList.add('is-fill');
    };
    var ticking = false;
    var update = function () {
      ticking = false;
      var vh = window.innerHeight;
      items.forEach(function (it) {
        split(it);
        var r = it.el.getBoundingClientRect();
        var start = vh * 0.9, end = Math.max(vh * 0.15, (vh - r.height) / 2);
        var p = Math.min(1, Math.max(0, (start - r.top) / Math.max(1, start - end)));
        p = Math.round(p * 1000) / 1000;
        if (p === it.last) return;
        it.last = p;
        var n = it.lines.length;
        it.lines.forEach(function (ln, i) {
          var f = Math.min(1, Math.max(0, p * n - i));
          ln.style.setProperty('--f', (f * 100).toFixed(1) + '%');
        });
      });
    };
    var request = function () { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } };
    var remeasure = function () { items.forEach(function (it) { it.w = -1; }); request(); };
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', remeasure);
    window.addEventListener('load', remeasure);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(remeasure);
    update();
  })();

  /* ---------- Smooth scroll (mouse wheel and trackpad) ----------
     The wheel sets a target and the page eases towards it, a little slower than native scrolling, so the screen glides
     instead of jumping. The page still scrolls natively (window.scrollTo), so sticky parts and scroll-linked effects work
     as before. Keyboard, scrollbar, anchors and touch stay native; the wheel stays native inside drawers, the filter sheet
     and any element marked [data-native-scroll], for horizontal scrolling, pinch zoom, and under reduced motion. */
  (function smoothScroll() {
    if (rm || !window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    var EASE = 0.075;   /* share of the remaining distance covered per 60fps frame */
    var SPEED = 0.9;    /* wheel distance multiplier */
    var target = window.pageYOffset, cur = target, raf = 0, last = 0;
    var max = function () { return Math.max(0, document.documentElement.scrollHeight - window.innerHeight); };
    var to = function (y) { window.scrollTo({ top: y, left: window.pageXOffset, behavior: 'instant' }); };
    var frame = function (now) {
      var k = last ? 1 - Math.pow(1 - EASE, (now - last) / 16.7) : EASE;
      last = now;
      cur += (target - cur) * k;
      if (Math.abs(target - cur) < 0.5) { cur = target; to(cur); raf = 0; last = 0; return; }
      to(cur);
      raf = window.requestAnimationFrame(frame);
    };
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || e.defaultPrevented) return;
      if (root.classList.contains('is-drawer-open') || root.classList.contains('is-splash')) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (e.target.closest && e.target.closest('.dw, .pg-cxs, [data-native-scroll]')) return;
      e.preventDefault();
      var d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1);
      if (!raf) { cur = window.pageYOffset; target = cur; }
      target = Math.max(0, Math.min(max(), target + d * SPEED));
      if (!raf) raf = window.requestAnimationFrame(frame);
    }, { passive: false });
    /* any other scroll (keys, scrollbar, anchor links, find in page) takes over: stop easing */
    window.addEventListener('scroll', function () {
      if (raf && Math.abs(window.pageYOffset - Math.round(cur)) > 2) { window.cancelAnimationFrame(raf); raf = 0; last = 0; }
    }, { passive: true });
  })();

  /* ---------- Splash (first page of a visit, css/site.css) ----------
     The head script adds .is-splash. Left: "Change" in many languages scrolls up at a steady speed (a list of two cycles,
     wrapped, so it never ends). Right: the count runs 0 to 100%, following what the first screen needs (the fonts and the
     images in the first viewport, at most 4s) but never faster than about 1.6s. At 100% the word three rows below the centre becomes the English "Change",
     the scroll eases out so that word stops in the centre row, the other words and the count fade, "begins with words."
     fades in after it, holds, then the screen wipes up and 'chg:splashdone' fires (the hero heading waits for it).
     Once per session. */
  (function splash() {
    var el = $('.splash');
    if (!root.classList.contains('is-splash') || !el) return;
    var num = $('[data-splash-num]', el), track = $('[data-splash-track]', el);
    var WORDS = ['Change', 'Perubahan', '改变', 'Thay đổi', 'Pagbabago', '変化', '변화', 'Wandel', 'Changement', 'Cambio',
      'Mudança', 'Cambiamento', 'Verandering', 'Αλλαγή', 'Değişim', 'Изменение', 'மாற்றம்', 'परिवर्तन', 'تغيير', 'Förändring'];
    var CYCLE = WORDS.length, SPEED = 8;            /* rows per second while loading */
    track.innerHTML = '';
    for (var c = 0; c < 2 * CYCLE + 8; c++) {
      var w = document.createElement('span');
      w.className = 'splash__w'; w.textContent = WORDS[c % CYCLE];
      track.appendChild(w);
    }
    var rows = $$('.splash__w', track);
    var rowH = function () { return rows[0].getBoundingClientRect().height || 1; };
    var pos = 0;                                        /* scroll position in rows; row k is centred at pos = k */
    var place = function () { track.style.transform = 'translate3d(0,' + (-(pos + 0.5) * rowH()).toFixed(2) + 'px,0)'; };

    /* Only what the first screen needs: the web fonts and the images in the first viewport (the hero poster). Not the
       window load event, which also waits for the 3D library, every other image and the pillar art, and could keep a
       first visit on a slow connection behind the splash until the head script's 10s safety cut. MAX caps the wait. */
    var vh0 = window.innerHeight;
    var imgs = $$('img').filter(function (im) { return im.loading !== 'lazy' && im.getBoundingClientRect().top < vh0; });
    /* t0 is the navigation start, not when this file runs: if the file itself arrived late the count catches up at once */
    var fontsOk = !document.fonts, shown = 0, t0 = 0, last = performance.now(), MIN = 1600, MAX = 4000;
    if (document.fonts) document.fonts.ready.then(function () { fontsOk = true; });
    var target = function () {
      if (performance.now() - t0 > MAX) return 1;
      var done = imgs.filter(function (im) { return im.complete; }).length;
      if (done === imgs.length && fontsOk) return 1;
      return Math.min(0.99, (done / Math.max(1, imgs.length)) * 0.85 + (fontsOk ? 0.1 : 0) + 0.05);
    };

    var landing = null;                                 /* { from, to, t0, dur } once the count reaches 100 */
    var land = function (now) {
      var k = Math.floor(pos) + 3, hit = rows[k];
      hit.textContent = 'Change'; hit.classList.add('is-hit');
      /* ease-out cubic starts at 3 x (distance / duration): pick the duration that keeps the current speed */
      var dist = k - pos;
      landing = { from: pos, to: k, t0: now, dur: Math.max(.6, 3 * dist / SPEED) * 1000 };
    };
    var finish = function () {
      if (el.classList.contains('is-out')) return;               /* the head script's safety cut is already wiping it */
      try { sessionStorage.setItem('chg-splash', '1'); } catch (e) {}
      var hit = $('.is-hit', track);
      el.style.setProperty('--hit-w', hit.getBoundingClientRect().width + 'px');
      el.classList.add('is-land');
      window.setTimeout(function () { el.classList.add('is-tag'); }, 250);
      window.setTimeout(function () {
        if (el.classList.contains('is-out')) return;
        el.classList.add('is-out');
        window.setTimeout(function () {
          root.classList.remove('is-splash');
          document.dispatchEvent(new Event('chg:splashdone'));
        }, 1000);
      }, 1400);
    };
    var tick = function (now) {
      if (!root.classList.contains('is-splash') || el.classList.contains('is-out')) return;   /* the head script's safety cut took over */
      var dt = Math.min(.05, (now - last) / 1000); last = now;
      if (!landing) {
        pos += SPEED * dt;
        if (pos >= CYCLE) pos -= CYCLE;                              /* the list repeats, so the wrap is invisible */
        var goal = Math.min(target(), Math.min(1, (now - t0) / MIN));
        shown += (goal - shown) * 0.2;
        if (goal >= 1 && 1 - shown < 0.01) shown = 1;
        num.textContent = Math.floor(shown * 100);
        if (shown >= 1) land(now);
      } else {
        var k = Math.min(1, (now - landing.t0) / landing.dur), e = 1 - Math.pow(1 - k, 3);
        pos = landing.from + (landing.to - landing.from) * e;
        if (k >= 1) { place(); finish(); return; }
      }
      place();
      window.requestAnimationFrame(tick);
    };
    place();
    window.requestAnimationFrame(tick);
  })();

  /* ---------- Appear on scroll (css/site.css) ----------
     Content blocks below the hero get [data-ap]: headings, paragraphs, labels, list items, figures, media and links that
     stand on their own (never a child of a block already tagged). Text blocks are split into words; each word slides up
     out of a mask, one after another. Other blocks (eyebrows included) rise and fade in. Blocks entering together are staggered. Once done,
     the words are joined back into plain text. Parts with their own motion are left alone: the hero, intro band, sector
     list, logo pile, line transitions, sticky media, footer (it has the curtain reveal), drawers and sheets. Section
     statements ([data-statement]) appear word by word like any heading. */
  (function appear() {
    if (rm || !('IntersectionObserver' in window)) return;
    var SEL = 'main h1, main h2, main h3, main h4, main p, main .label, main li, main figure, main dl, main address, main blockquote, main dt, main dd, main img, main picture, main .pg-link, main .pg-wwd__media, main .pg-wwd-cta, main form, main button, main .btn, main a[class]';
    var SKIP = '.pg-hs, .pg-who, .sc, .pg-xp, .pg-ln, .pg-contact, .dw, .pg-cxs, .pg-fab, .dt__rail, .dt__fl, .pg-wp__media, [hidden], [aria-hidden="true"]';
    var TEXT = 'H1,H2,H3,H4,P,LI,DT,DD,ADDRESS,BLOCKQUOTE';
    /* text blocks inside a container (card, list item, credits row): the container is not animated itself; its text appears word
       by word and its media rise and fade */
    var TEXTIN = 'h1,h2,h3,h4,p,li,dt,dd,.label,blockquote,address';
    var NOSPLIT = 'img,picture,video,canvas,iframe,div,ul,ol,dl,figure,p,h1,h2,h3,h4,button,input,select,textarea,form';
    var DUR = 1300, WORD = 45, SPREAD = 650, BLOCK = 120, MAXWAIT = 900, START = 150; // START: every block waits at least this long after entering
    /* Wrap every word of the element's text (inline children kept) in .ap-w > .ap-wi; an inline icon (svg) counts as a
       word, so it appears in its place in the sequence. Returns the word spans. */
    var split = function (el) {
      var words = [], texts = [];
      var walk = function (n) {
        for (var c = n.firstChild; c; c = c.nextSibling) {
          if (c.nodeType === 3) { if (/\S/.test(c.nodeValue)) texts.push(c); }
          else if (c.nodeType === 1 && c.tagName.toLowerCase() === 'svg') texts.push(c);
          else if (c.nodeType === 1) walk(c);
        }
      };
      walk(el);
      texts.forEach(function (t) {
        if (t.nodeType === 1) {
          var sw = document.createElement('span'), si = document.createElement('span');
          sw.className = 'ap-w'; si.className = 'ap-wi';
          t.parentNode.replaceChild(sw, t); si.appendChild(t); sw.appendChild(si); words.push(sw);
          return;
        }
        var f = document.createDocumentFragment();
        t.nodeValue.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { f.appendChild(document.createTextNode(part)); return; }
          var w = document.createElement('span'), i = document.createElement('span');
          w.className = 'ap-w'; i.className = 'ap-wi'; i.textContent = part;
          w.appendChild(i); f.appendChild(w); words.push(w);
        });
        t.parentNode.replaceChild(f, t);
      });
      return words;
    };
    var unsplit = function (el) {
      $$('.ap-w', el).forEach(function (w) {
        var i = w.firstChild, par = w.parentNode;
        while (i && i.firstChild) par.insertBefore(i.firstChild, w);
        par.removeChild(w);
      });
      el.normalize();
    };
    var els = [];
    $$(SEL).forEach(function (el) {
      if (el.closest(SKIP)) return;
      if (el.parentElement && el.parentElement.closest('[data-ap]')) return;
      /* eyebrows (.label) are not split: they are inline-flex pills, so the spaces between word spans would collapse until the
         words are joined back; they rise and fade in whole */
      var isText = TEXT.indexOf(el.tagName) > -1 && !el.classList.contains('label') && !el.querySelector(NOSPLIT);
      if (!isText && el.querySelector(TEXTIN)) return; /* a container: its parts are tagged on their own */
      if (isText && split(el).length) { el.setAttribute('data-ap', 'w'); }
      else el.setAttribute('data-ap', '');
      els.push(el);
    });
    if (!els.length) return;
    /* Order: headings and labels first, then body text, then everything else (images, media, links). Blocks entering
       together are sorted by section (or parent element outside sections, in page order), then by that rank, then by page order, and queued: each starts a little after the one before,
       also across batches, so a paragraph never starts before the heading above it. The wait is capped. */
    var rank = function (el) {
      if (/^H[1-4]$/.test(el.tagName) || el.classList.contains('label')) return 0;
      return el.getAttribute('data-ap') === 'w' ? 1 : 2;
    };
    var next = 0;
    var io = new IntersectionObserver(function (es) {
      var now = performance.now();
      es.filter(function (en) { return en.isIntersecting; }).map(function (en) { return en.target; })
        .sort(function (x, y) {
          var gx = x.closest('section') || x.parentElement, gy = y.closest('section') || y.parentElement;
          var before = function (a, b) { return a.compareDocumentPosition(b) & 4 ? -1 : 1; };
          if (gx !== gy) return before(gx, gy);
          return rank(x) - rank(y) || before(x, y);
        })
        .forEach(function (el) {
          io.unobserve(el);
          var d = Math.round(Math.min(Math.max(next - now, START), MAXWAIT)), end = d + DUR, gap = BLOCK;
          if (el.getAttribute('data-ap') === 'w') {
            var ws = $$('.ap-w', el), step = Math.min(WORD, SPREAD / Math.max(ws.length - 1, 1));
            var spread = Math.round(step * (ws.length - 1));
            ws.forEach(function (w, i) { w.style.setProperty('--ap-d', Math.round(d + i * step) + 'ms'); });
            /* a link inside the text (Learn More) draws its underline once its last word is in */
            $$('a', el).forEach(function (l) {
              var lw = $$('.ap-w', l), last = lw[lw.length - 1];
              if (last) l.style.setProperty('--ap-d', last.style.getPropertyValue('--ap-d'));
            });
            end += spread; gap += Math.round(spread * (rank(el) ? .25 : .5));
          } else el.style.setProperty('--ap-d', d + 'ms');
          next = now + d + gap;
          el.classList.add('is-ap');
          window.setTimeout(function () {
            if (el.getAttribute('data-ap') === 'w') { unsplit(el); $$('a', el).forEach(function (l) { l.style.removeProperty('--ap-d'); }); }
            el.removeAttribute('data-ap'); el.classList.remove('is-ap'); el.style.removeProperty('--ap-d');
          }, end + 150);
        });
    }, { rootMargin: '0px 0px -8% 0px' });
    els.forEach(function (el) { io.observe(el); });
  })();

  /* ---------- Footer curtain reveal (css/site.css) ----------
     While the footer comes into view, its content is held against the bottom of the viewport, so the page above slides
     away and uncovers it. Only when the footer fits in the viewport; otherwise it scrolls as normal. */
  (function footerCurtain() {
    var foot = $('.pg-contact'), card = foot && $('.pg-contact__card', foot);
    if (!card || rm) return;
    card.classList.add('is-curtain');
    var ticking = false, last = null;
    var update = function () {
      ticking = false;
      var vh = window.innerHeight, r = foot.getBoundingClientRect();
      var d = 0;
      if (r.height <= vh && r.top < vh && r.bottom > vh) d = Math.max(-r.height, vh - r.bottom);
      d = Math.abs(d) < 1 ? 0 : Math.round(d * 10) / 10;
      if (d === last) return;
      last = d;
      card.style.transform = d ? 'translate3d(0,' + d + 'px,0)' : '';
    };
    var request = function () { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } };
    window.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', request);
    window.addEventListener('load', request);
    update();
  })();

  /* ---------- Drawers ----------
     <aside class="dw" data-drawer id="..."> opens from any [data-drawer-open="<id>"] and from #<id> in the URL.
     Esc, the close button or a click on the blurred scrim closes it. Focus moves to the close button and is
     trapped inside; the page behind is inert; focus returns to the trigger (or, if that is hidden, to the
     nav's Get in touch). Other scripts use window.chgDrawer.open(el, trigger) and .close(). */
  var current = null, lastFocus = null;
  var behind = function () { return $$('main, .pg-hs, .skip'); };
  function focusables(el) {
    return $$('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])', el)
      .filter(function (n) { return n.offsetParent !== null || n === document.activeElement; });
  }
  function openDrawer(el, from) {
    if (!el) return;
    if (current && current !== el) closeDrawer(true);
    lastFocus = from || (document.activeElement !== document.body ? document.activeElement : null);
    setMenu(false);
    current = el;
    el.classList.add('is-open');
    root.classList.add('is-drawer-open');
    behind().forEach(function (n) { n.inert = true; n.setAttribute('aria-hidden', 'true'); });
    var close = $('.dw__close', el), sc = $('.dw__scroll', el);
    if (sc) sc.scrollTop = 0;
    window.setTimeout(function () { (close || el).focus({ preventScroll: true }); }, 60);
    el.dispatchEvent(new CustomEvent('drawer:open', { detail: { trigger: from || null } }));
  }
  function closeDrawer(keepFocus) {
    if (!current) return;
    var el = current; current = null;
    el.classList.remove('is-open');
    root.classList.remove('is-drawer-open');
    behind().forEach(function (n) { n.inert = false; n.removeAttribute('aria-hidden'); });
    var hash = el.getAttribute('data-hash') || el.id;
    if (location.hash.slice(1) === hash && history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    el.dispatchEvent(new CustomEvent('drawer:close'));
    if (keepFocus === true) return;
    var back = lastFocus;
    if (!back || !back.isConnected || back.offsetParent === null) back = $('.pg-nav__cta');
    if (back && back.focus) back.focus({ preventScroll: true });
  }
  window.chgDrawer = { open: openDrawer, close: closeDrawer };
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-drawer-open]');
    if (o) {
      var el = document.getElementById(o.getAttribute('data-drawer-open'));
      if (el) { e.preventDefault(); openDrawer(el, o); }
      return;
    }
    if (current && e.target.closest('[data-drawer-close]')) { e.preventDefault(); closeDrawer(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (current) { e.preventDefault(); closeDrawer(); return; }
      if (panel && !panel.hidden) { setMenu(false); menu.focus(); }
    }
    if (e.key === 'Tab' && current) {
      var f = focusables(current); if (!f.length) { e.preventDefault(); return; }
      var first = f[0], last = f[f.length - 1];
      if (!current.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
      else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  if (location.hash === '#contact') openDrawer($('#contact'));

  /* ---------- Contact form ----------
     There is no form backend yet. Valid submissions open the visitor's mail app
     with the message filled in. Swap sendForm() for a real endpoint when one exists. */
  var form = $('[data-contact-form]');
  var CONTACT_EMAIL = 'makethings@change.sg';
  function fieldError(field, msg) {
    var wrap = field.closest('.ct-field'); if (!wrap) return;
    var old = $('.ct-err', wrap); if (old) old.remove();
    wrap.classList.toggle('is-invalid', !!msg);
    field.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (!msg) { field.removeAttribute('aria-describedby'); return; }
    var p = document.createElement('p');
    p.className = 'ct-err'; p.id = field.id + '-err';
    p.innerHTML = '<svg class="chg-icon" aria-hidden="true"><use href="#i-alert"></use></svg>';
    p.appendChild(document.createTextNode(msg));
    wrap.appendChild(p);
    field.setAttribute('aria-describedby', p.id);
  }
  function check(field) {
    var label = (field.labels && field.labels[0] ? field.labels[0].textContent : 'This field').replace('*', '').trim();
    var msg = '';
    if (field.validity.valueMissing) msg = label + ' is required.';
    else if (field.validity.typeMismatch) msg = 'Enter a valid email address.';
    fieldError(field, msg);
    return !msg;
  }
  function sendForm(data) {
    var body = [
      'Name: ' + data.first_name + ' ' + data.last_name,
      'Email: ' + data.email,
      'Location: ' + data.location,
      '', data.message
    ].join('\n');
    location.href = 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent(data.subject) + '&body=' + encodeURIComponent(body);
  }
  if (form) {
    var fields = $$('input,select,textarea', form);
    fields.forEach(function (f) {
      f.addEventListener('blur', function () { if (f.closest('.ct-field').classList.contains('is-invalid')) check(f); });
      f.addEventListener('change', function () { if (f.closest('.ct-field').classList.contains('is-invalid')) check(f); });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var bad = fields.filter(function (f) { return !check(f); });
      if (bad.length) { bad[0].focus(); return; }
      var data = {}; fields.forEach(function (f) { data[f.name] = f.value; });
      sendForm(data);
    });
  }

  /* ---------- Page transition (curtain wipes up) ---------- */
  function arrive() {
    if (!root.classList.contains('is-arriving')) return;
    try { sessionStorage.removeItem('chg-curtain'); } catch (e) {}
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      root.classList.add('is-arrived'); root.classList.remove('is-arriving');
      window.setTimeout(function () { root.classList.remove('is-arrived'); }, 1100);
    }); });
  }
  arrive();
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) { root.classList.remove('is-leaving', 'is-arriving', 'is-arrived'); }
  });
  if (!rm) {
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest('a[href]'); if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      var href = a.getAttribute('href');
      if (!href || href.charAt(0) === '#' || /^(mailto:|tel:|https?:)/i.test(href)) return;
      var url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return; /* same page: let the anchor scroll */
      e.preventDefault();
      try { sessionStorage.setItem('chg-curtain', '1'); } catch (err) {}
      root.classList.add('is-leaving');
      window.setTimeout(function () { location.href = a.href; }, 1000);
    });
  }
})();
