/* Change website: Home page behaviour.
   1. What We Do: tint the pillar cards that sit behind the active one while they stack
   2. Clients: the sector list scrolls forever; with a mouse the list is dark grey and a lens (a circle of the same list in white) follows the pointer
   3. Experiences: the logo circles fall in with gravity, can be dragged and thrown (a small 2D circle physics, no library)
   The Insights carousel is in js/insights.js (shared with the What We Do page). */
(function () {
  'use strict';
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* =====================================================================
     1. What We Do: tint the cards that sit behind the active one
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

  /* =====================================================================
     2. Clients: scrolling sector list and lens cursor
     The list is authored once as plain links. Here it gets a second copy (so the loop never jumps) and, for a mouse,
     a lens layer: a circle (clip-path) holding a copy of the list in white over the dark grey list, scrolling in sync with the
     real list because both lanes start together. Touch: list only. Reduced motion: static list, lens without easing.
     ===================================================================== */
  (function sectors() {
    var sc = $('.sc'), base = sc && $('.sc__layer--base', sc);
    if (!sc || !base) return;
    var lane = $('.sc__lane', base), list = $('.sc__track', lane);
    var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
    var lens = null, ring = null;

    if (!rm) {
      var dup = list.cloneNode(true);
      dup.setAttribute('aria-hidden', 'true');
      $$('a', dup).forEach(function (a) { a.tabIndex = -1; });
      lane.appendChild(dup);
    }
    if (fine) {
      lens = base.cloneNode(true);
      lens.className = 'sc__layer sc__layer--lens';
      lens.setAttribute('aria-hidden', 'true');
      $$('a', lens).forEach(function (a) { a.tabIndex = -1; a.removeAttribute('href'); });
      ring = document.createElement('span'); ring.className = 'sc__ring'; ring.setAttribute('aria-hidden', 'true');
      sc.appendChild(lens); sc.appendChild(ring);
      sc.classList.add('is-lens');
    }
    /* both lanes get their animation in the same moment */
    if (!rm) sc.classList.add('is-live');
    if (!lens) return;

    var on = false, raf = 0, last = 0, px = 0, py = 0, cx = 0, cy = 0, box = null;
    function place() { sc.style.setProperty('--mx', cx.toFixed(1) + 'px'); sc.style.setProperty('--my', cy.toFixed(1) + 'px'); }
    /* ease towards the pointer (about .15 per 60fps frame), by elapsed time so it feels the same at any frame rate */
    function frame(now) {
      raf = 0;
      var k = last ? 1 - Math.pow(.85, (now - last) / 16.7) : 1; last = now;
      cx += (px - cx) * k; cy += (py - cy) * k;
      place();
      if (on && (Math.abs(px - cx) > .3 || Math.abs(py - cy) > .3)) raf = requestAnimationFrame(frame); else last = 0;
    }
    function aim(clientX, clientY) {
      box = sc.getBoundingClientRect();
      px = clientX - box.left; py = clientY - box.top;
      if (!raf) raf = requestAnimationFrame(frame);
    }
    var lastX = 0, lastY = 0;
    sc.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      box = sc.getBoundingClientRect();
      px = cx = e.clientX - box.left; py = cy = e.clientY - box.top; place();
      lastX = e.clientX; lastY = e.clientY;
      on = true; sc.classList.add('is-lens-on');
    });
    sc.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      if (!on) { on = true; sc.classList.add('is-lens-on'); }
      lastX = e.clientX; lastY = e.clientY;
      aim(e.clientX, e.clientY);
    });
    sc.addEventListener('pointerleave', function () { on = false; sc.classList.remove('is-lens-on'); });
    /* scrolling the page moves the list under a still pointer: follow it, and hide the lens once the pointer is off the list */
    window.addEventListener('scroll', function () {
      if (!on) return;
      var r = sc.getBoundingClientRect();
      if (lastX < r.left || lastX > r.right || lastY < r.top || lastY > r.bottom) { on = false; sc.classList.remove('is-lens-on'); }
      else aim(lastX, lastY);
    }, { passive: true });
  })();

  /* =====================================================================
     3. Experiences: the logo-circle pile
     A world 1312 design units wide scaled to the band (the band keeps a 1312 x 470 aspect ratio and holds the section's
     height). Below 768px the world is 560 x 920 instead: the band is taller than it is wide and the circles keep most
     of their size (62% of desktop on a 390px phone, not 27%), so they stack up in a tall pile rather than shrinking into
     a thin row; the start positions (data-x, desktop units) are scaled to the narrower world. The circles' area reaches up from the band to the top of the section, behind the heading (which sits above
     it and lets presses through, its link aside), so the circles drop in from the section's top edge, fall past the text
     and can be thrown up behind it. Circles have mass
     proportional to area; gravity, floor and side walls (and a ceiling once a circle has come in), circle against circle
     impulses with a little bounce and friction, then rest. A pointer grabs a circle and drags it (it pushes the others);
     release throws it. A tap or click with no drag (or Enter / Space on a focused circle) bounces the circle up into the others.
     The loop sleeps when everything has settled. Reduced motion: the pile is solved at once, placed at rest and cannot
     be thrown or bounced.
     ===================================================================== */
  (function pile() {
    var band = $('.pg-xp'), ul = band && $('.pg-xp__in', band);
    if (!band || !ul) return;
    var mq = window.matchMedia('(max-width: 767px)');
    var world = function () { return mq.matches ? [560, 920] : [1312, 470]; };
    var W = world()[0], BAND = world()[1], H = BAND, G = 2600, DT = 1 / 120, E_BODY = .38, E_WALL = .3, MU = .35, REST = 70;
    var items = $$('.pg-xp__c', ul), s = 1, held = null, awake = false, raf = 0, prevT = 0, acc = 0, quiet = 0, started = false;
    var bodies = items.map(function (el, i) {
      var d = parseFloat(el.getAttribute('data-d')) || 200;
      var x0 = (parseFloat(el.getAttribute('data-x')) || 656) * W / 1312;
      return { el: el, i: i, r: d / 2, m: d * d, x: Math.max(d / 2, Math.min(W - d / 2, x0)), y: -d, vx: 0, vy: 0, on: false, entered: false, t: 0, delay: 0 };
    });
    /* the first five drop at once (left to right), the rest land on top of them, one after another */
    bodies.forEach(function (b, i) { b.delay = i * 80 + (i > 4 ? 380 : 0); b.vx = ((i * 37) % 11 - 5) * 9; });

    band.classList.add('is-physics');
    band.style.aspectRatio = W + ' / ' + BAND;
    /* crossing the breakpoint: switch worlds, keep each circle at the same share of the width */
    var swap = function () {
      var w = world(), k = w[0] / W;
      W = w[0]; BAND = w[1];
      bodies.forEach(function (b) { b.x = Math.max(b.r, Math.min(W - b.r, b.x * k)); });
      band.style.aspectRatio = W + ' / ' + BAND;
      size(); if (started) wake();
    };
    if (mq.addEventListener) mq.addEventListener('change', swap); else if (mq.addListener) mq.addListener(swap);

    /* the world's top is the section's top: the list reaches up past the heading by the band's offset in the section */
    function measure() {
      s = band.clientWidth / W;
      var up = band.offsetTop, h0 = H;
      H = BAND + up / s;
      ul.style.top = (-up).toFixed(2) + 'px';
      ul.style.height = 'calc(100% + ' + up.toFixed(2) + 'px)';
      /* keep circles where they were relative to the floor */
      if (h0 !== H) bodies.forEach(function (b) { if (b.on) b.y += H - h0; });
    }
    function render() {
      bodies.forEach(function (b) {
        b.el.style.transform = 'translate3d(' + ((b.x - b.r) * s).toFixed(2) + 'px,' + ((b.y - b.r) * s).toFixed(2) + 'px,0)';
      });
    }
    function size() {
      measure();
      bodies.forEach(function (b) { b.el.style.width = b.el.style.height = (b.r * 2 * s).toFixed(2) + 'px'; });
      render();
    }

    function wall(b) {
      if (b.x - b.r < 0) { b.x = b.r; if (b.vx < 0) b.vx = -b.vx > REST ? -b.vx * E_WALL : 0; }
      else if (b.x + b.r > W) { b.x = W - b.r; if (b.vx > 0) b.vx = b.vx > REST ? -b.vx * E_WALL : 0; }
      if (b.y + b.r > H) {
        b.y = H - b.r;
        if (b.vy > 0) b.vy = b.vy > REST ? -b.vy * E_WALL : 0;
        b.vx *= .985; /* rolling friction on the floor */
      }
      if (b.entered && b.y - b.r < 0) { b.y = b.r; if (b.vy < 0) b.vy = -b.vy * E_WALL; }
      else if (!b.entered && b.y - b.r >= 0) b.entered = true;
    }
    function pair(a, c) {
      var dx = c.x - a.x, dy = c.y - a.y, rr = a.r + c.r, d2 = dx * dx + dy * dy;
      if (d2 >= rr * rr) return;
      var d = Math.sqrt(d2) || .001, nx = dx / d, ny = dy / d, pen = rr - d;
      var wa = a === held || a.push > 0 ? 0 : 1 / a.m, wc = c === held || c.push > 0 ? 0 : 1 / c.m, ws = wa + wc;
      if (!ws) return;
      a.x -= nx * pen * wa / ws; a.y -= ny * pen * wa / ws;
      c.x += nx * pen * wc / ws; c.y += ny * pen * wc / ws;
      var rvx = c.vx - a.vx, rvy = c.vy - a.vy, vn = rvx * nx + rvy * ny;
      if (vn >= 0) return;
      var e = -vn > REST ? E_BODY : 0, j = -(1 + e) * vn / ws;
      a.vx -= j * nx * wa; a.vy -= j * ny * wa; c.vx += j * nx * wc; c.vy += j * ny * wc;
      /* friction along the contact (circles do not spin, so it just slows the slide) */
      var tx = -ny, ty = nx, vt = rvx * tx + rvy * ty, jt = Math.max(-MU * j, Math.min(MU * j, -vt / ws));
      a.vx -= jt * tx * wa; a.vy -= jt * ty * wa; c.vx += jt * tx * wc; c.vy += jt * ty * wc;
    }
    function step(dt, tms) {
      var act = bodies.filter(function (b) { if (!b.on && tms >= b.delay) { b.on = true; b.y = -b.r - 10; } return b.on; });
      act.forEach(function (b) {
        if (b === held) {
          var k = 22, vx = (held.tx - b.x) * k, vy = (held.ty - b.y) * k, v = Math.hypot(vx, vy), cap = 4200;
          if (v > cap) { vx *= cap / v; vy *= cap / v; }
          b.vx = vx; b.vy = vy;
        } else { b.vy += G * dt; var damp = 1 - .12 * dt; b.vx *= damp; b.vy *= damp; }
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.push > 0) b.push -= dt;
      });
      for (var it = 0; it < 6; it++) {
        for (var i = 0; i < act.length; i++) for (var j = i + 1; j < act.length; j++) pair(act[i], act[j]);
        act.forEach(wall);
      }
      var fast = 0;
      act.forEach(function (b) { if (b !== held) fast = Math.max(fast, Math.hypot(b.vx, b.vy)); });
      return { n: act.length, fast: fast };
    }

    /* the loop: fixed 120Hz steps, drawn every frame, asleep once calm for half a second */
    var tms = 0;
    function frame(now) {
      raf = 0;
      var dt = Math.min(.05, (now - (prevT || now)) / 1000); prevT = now;
      acc += dt; var r = null;
      while (acc >= DT) { tms += DT * 1000; r = step(DT, tms); acc -= DT; }
      render();
      if (r) {
        var settled = !held && r.n === bodies.length && r.fast < 12;
        quiet = settled ? quiet + dt : 0;
        if (quiet > .5) { awake = false; prevT = 0; acc = 0; return; }
      }
      raf = requestAnimationFrame(frame);
    }
    function wake() { quiet = 0; if (!awake) { awake = true; prevT = 0; } if (!raf) raf = requestAnimationFrame(frame); }

    function start() {
      if (started) return; started = true;
      if (rm) {
        /* solve at once: simulate up to 10 seconds, then place at rest */
        var t = 0, calm = 0;
        while (t < 10000) { var r = step(DT, t); t += DT * 1000; calm = r.n === bodies.length && r.fast < 12 ? calm + DT : 0; if (calm > .4) break; }
        render();
        return;
      }
      tms = 0; wake();
    }

    /* ---- bounce: an upward kick sized to the circle (small ones fly higher), a little sideways drift ---- */
    var kicks = 0;
    function bounce(b) {
      kicks++;
      b.vy = -(1250 + 400 * (1 - Math.min(1, b.r / 160)));
      b.vx += (kicks % 2 ? 1 : -1) * (120 + (b.i * 53) % 140);
      b.push = .22;   /* for a moment it shoves the circles in its way instead of being stopped by them */
      wake();
    }

    /* ---- drag and throw ---- */
    function toWorld(e) { var r = ul.getBoundingClientRect(); return { x: (e.clientX - r.left) / s, y: (e.clientY - r.top) / s }; }
    var trail = [], ox = 0, oy = 0, down = null, dragged = false, supClick = false;
    if (!rm) {
      band.classList.add('is-live');
      band.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        supClick = false;
        var li = e.target.closest && e.target.closest('.pg-xp__c'); if (!li) return;
        var b = bodies[items.indexOf(li)]; if (!b || !b.on) return;
        var p = toWorld(e);
        held = b; ox = p.x - b.x; oy = p.y - b.y; held.tx = b.x; held.ty = b.y;
        down = { x: e.clientX, y: e.clientY, t: Date.now() }; dragged = false; trail = [{ t: performance.now(), x: p.x, y: p.y }];
        wake();
      });
      window.addEventListener('pointermove', function (e) {
        if (!held) return;
        if (!dragged && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { dragged = true; band.classList.add('is-grabbing'); held.el.classList.add('is-held'); }
        var p = toWorld(e);
        held.tx = Math.max(held.r, Math.min(W - held.r, p.x - ox));
        held.ty = Math.max(held.r, Math.min(H - held.r, p.y - oy));
        trail.push({ t: performance.now(), x: p.x, y: p.y });
        while (trail.length > 2 && trail[0].t < performance.now() - 90) trail.shift();
        wake();
      });
      function release() {
        if (!held) return;
        var b = held, n = trail.length;
        if (dragged && n > 1) {
          var a = trail[0], z = trail[n - 1], dt = Math.max(.016, (z.t - a.t) / 1000), cap = 3600;
          var vx = (z.x - a.x) / dt, vy = (z.y - a.y) / dt, v = Math.hypot(vx, vy);
          if (v > cap) { vx *= cap / v; vy *= cap / v; }
          b.vx = vx; b.vy = vy;
        } else { b.vx = b.vy = 0; }
        held = null; band.classList.remove('is-grabbing'); b.el.classList.remove('is-held');
        if (dragged) supClick = true;
        wake();
      }
      window.addEventListener('pointerup', release);
      window.addEventListener('pointercancel', release);
      /* a press with no drag (mouse, touch, or Enter / Space on the focused circle) bounces it up; the circles it hits on
         the way up and down are knocked aside by the normal collisions. A drag that ends on a circle does not bounce it. */
      band.addEventListener('click', function (e) {
        if (supClick) { e.preventDefault(); e.stopPropagation(); supClick = false; return; }
        var li = e.target.closest && e.target.closest('.pg-xp__c'); if (!li) return;
        var b = bodies[items.indexOf(li)]; if (!b || !b.on) return;
        bounce(b);
      }, true);
      band.addEventListener('dragstart', function (e) { e.preventDefault(); });
    }

    size();
    if (window.ResizeObserver) new ResizeObserver(function () { size(); }).observe(band); else window.addEventListener('resize', size);
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); start(); } }, { threshold: .35 });
      io.observe(band);
    } else start();
  })();

})();
