/* Change website: looping pillar illustrations.
   Each pillar tile (assets/img/pillar-*.png) is redrawn on a <canvas data-pillar-art="activation|culture|brand">
   that sits over its <img>. At phase 0 the canvas matches the PNG (same steps, proportions and grey ramp), then the
   steps flow one slot per cycle and the loop closes on itself, so nothing ever jumps:
     activation  the stepped arch moves down toward the point; a new step enters at the top
     culture     the rectangles move from the dark corner toward the light core; a new one enters at the edge
     brand       the rings widen out from the dark core; a new ring is born in the core
   Linear time, one step per 3 to 3.5 s. The canvas covers its frame like object-fit: cover and reads the img's
   object-position, so the crop is the one the PNG has. It fades in once drawn (the PNG stays underneath as the
   poster), draws at devicePixelRatio (max 2), pauses when it is off screen or the tab is hidden, and with
   prefers-reduced-motion the canvas is dropped and the PNG stays as the still image. */
(function () {
  'use strict';
  var canvases = Array.prototype.slice.call(document.querySelectorAll('canvas[data-pillar-art]'));
  if (!canvases.length || !window.requestAnimationFrame) return;
  var reducedMq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion:reduce)') : { matches: false };

  function lerp(a, b, k) { return a + (b - a) * k; }
  function grey(v) { v = Math.round(Math.max(0, Math.min(255, v))); return 'rgb(' + v + ',' + v + ',' + v + ')'; }

  /* ---- nested rectangles: culture (flows inward) and brand (flows outward) ---------------------------------- */
  /* Tile 2000 x 1078. Rectangle t (0 = the whole tile) has left = L*t, top = T*t, right = 2000 - R*t, bottom =
     1078 - B*t, and the grey ramp below is sampled at whole t (colour is continuous in t, flat at the last one). */
  function ramp(c, t) {
    if (t <= 0) return c[0];
    if (t >= c.length - 1) return c[c.length - 1];
    var i = Math.floor(t);
    return lerp(c[i], c[i + 1], t - i);
  }
  function box(ctx, g, t, v) {
    ctx.fillStyle = grey(v);
    ctx.fillRect(g[0] * t, g[1] * t, 2000 - (g[0] + g[2]) * t, 1078 - (g[1] + g[3]) * t);
  }
  var CULTURE_C = [70, 93, 113, 132, 150, 168, 186, 203, 221, 238];
  var CULTURE_G = [124, 17.2, 24, 71];
  var BRAND_C = [215, 186, 162, 139, 117, 95, 74, 53, 32, 12];
  var BRAND_G = [84.44, 39.56, 84.44, 39.56];

  function drawCulture(ctx, p) {
    ctx.fillStyle = grey(CULTURE_C[0]);
    ctx.fillRect(0, 0, 2000, 1078);
    for (var k = 0; k <= 9; k++) box(ctx, CULTURE_G, k + p, ramp(CULTURE_C, k + p));
  }
  function drawBrand(ctx, p) {
    ctx.fillStyle = grey(BRAND_C[0]);
    ctx.fillRect(0, 0, 2000, 1078);
    for (var k = 1; k <= 10; k++) box(ctx, BRAND_G, k - p, ramp(BRAND_C, k - p));
  }

  /* ---- stepped arch (activation) ----------------------------------------------------------------------------- */
  /* Tile 1500 x 1460, symmetric about x = 750. Every step is a rectangle from its top edge to the bottom of the
     tile with a white-to-black vertical gradient over its own height; they narrow toward (750, 1460). The table
     holds [top, left] of each step as measured on the PNG; slot -1 is the step waiting above the tile. Step j
     glides to the place of step j + 1 during a cycle, so each cycle the whole stack moves down one slot. */
  var ARCH = [[-190, -100], [0, 0], [157, 90], [379, 201], [569, 296], [766, 395], [898, 461], [979, 501],
    [1062, 543], [1135, 580], [1209, 618], [1258, 642], [1290, 655], [1320, 674], [1348, 686], [1377, 701],
    [1397, 711], [1419, 722], [1430, 727], [1441, 733], [1448, 737], [1454, 740], [1458, 743], [1460, 745]];
  /* grey at s = 0, .05 ... 1 down a step: the outer tile, and a step of the stack (same curve all the way in) */
  var P_OUT = [252, 245, 237, 227, 217, 200, 188, 169, 152, 133, 113, 95, 77, 59, 45, 32, 23, 12, 8, 2, 0];
  var P_IN = [253, 249, 245, 235, 223, 211, 197, 180, 162, 143, 123, 103, 83, 66, 50, 36, 25, 15, 8, 2, 0];
  var P_TIP = [250, 249, 246, 238, 228, 217, 203, 190, 172, 155, 136, 118, 98, 80, 64, 49, 36, 26, 16, 8, 2];
  var ARCH_STOPS = 21;

  function archProfile(i, u) {
    /* u is the step's continuous slot: 0 = the outer tile, 2 to 9 = the body, 13 and beyond = the tip */
    if (u <= 2) return lerp(P_OUT[i], P_IN[i], Math.max(0, u) / 2);
    if (u <= 9) return P_IN[i];
    return lerp(P_IN[i], P_TIP[i], Math.min(1, (u - 9) / 4));
  }
  function drawActivation(ctx, p) {
    ctx.fillStyle = grey(0);
    ctx.fillRect(0, 0, 1500, 1460);
    for (var j = 0; j < ARCH.length - 1; j++) {
      var top = lerp(ARCH[j][0], ARCH[j + 1][0], p);
      var left = lerp(ARCH[j][1], ARCH[j + 1][1], p);
      var h = 1460 - top;
      if (h < 0.5) continue;
      var len = Math.max(h, 44);
      var u = j - 1 + p;
      var g = ctx.createLinearGradient(0, top, 0, top + len);
      for (var i = 0; i < ARCH_STOPS; i++) g.addColorStop(i / (ARCH_STOPS - 1), grey(archProfile(i, u)));
      ctx.fillStyle = g;
      ctx.fillRect(left, top, 1500 - 2 * left, h + 1);
    }
  }

  var ARTS = {
    activation: { w: 1500, h: 1460, period: 3.6, draw: drawActivation },
    culture: { w: 2000, h: 1078, period: 3, draw: drawCulture },
    brand: { w: 2000, h: 1078, period: 3, draw: drawBrand }
  };

  /* ---- canvases ---------------------------------------------------------------------------------------------- */
  var items = [];
  canvases.forEach(function (cv) {
    var art = ARTS[cv.getAttribute('data-pillar-art')];
    var ctx = art && cv.getContext && cv.getContext('2d');
    if (!ctx) return;
    var parent = cv.parentNode;
    items.push({ cv: cv, ctx: ctx, art: art, img: parent && parent.querySelector('img'), cw: 0, ch: 0, t: 0, visible: false });
  });
  if (!items.length) return;

  function size(it) {
    var r = it.cv.getBoundingClientRect();
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (w === it.cw && h === it.ch) return;
    it.cw = w; it.ch = h;
    it.cv.width = w; it.cv.height = h;
    /* cover the frame, placed like the img's object-position (percentages; default 50% 50%) */
    var pos = [0.5, 0.5];
    if (it.img) {
      var m = (getComputedStyle(it.img).objectPosition || '').match(/(-?[\d.]+)%\s+(-?[\d.]+)%/);
      if (m) pos = [parseFloat(m[1]) / 100, parseFloat(m[2]) / 100];
    }
    var s = Math.max(w / it.art.w, h / it.art.h);
    it.m = [s, (w - it.art.w * s) * pos[0], (h - it.art.h * s) * pos[1]];
  }
  function paint(it) {
    if (!it.cw || !it.ch) return;
    var m = it.m, p = (it.t / it.art.period) % 1;
    it.ctx.setTransform(m[0], 0, 0, m[0], m[1], m[2]);
    it.art.draw(it.ctx, p);
    if (!it.drawn) { it.drawn = true; it.cv.classList.add('is-drawn'); }
  }

  /* ---- clock: one loop, only while something is on screen, the tab is shown and motion is allowed ----------- */
  var raf = 0, last = 0;
  function frame(now) {
    raf = 0;
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    var any = false;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (!it.visible) continue;
      any = true;
      it.t += dt;
      paint(it);
    }
    if (any && !document.hidden && !reducedMq.matches) raf = requestAnimationFrame(frame);
    else last = 0;
  }
  function ensure() {
    if (reducedMq.matches) return;
    if (!raf && !document.hidden) { last = 0; raf = requestAnimationFrame(frame); }
  }
  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0; last = 0;
  }
  function applyMotion() {
    if (reducedMq.matches) {
      stop();
      items.forEach(function (it) { it.drawn = false; it.cv.classList.remove('is-drawn'); });
    } else {
      items.forEach(function (it) { size(it); });
      ensure();
    }
  }

  function onResize() { items.forEach(function (it) { if (it.visible && !reducedMq.matches) { size(it); paint(it); } }); }
  if ('ResizeObserver' in window) {
    var ro = new ResizeObserver(function (entries) {
      entries.forEach(function (e) {
        for (var i = 0; i < items.length; i++) if (items[i].cv === e.target) {
          if (!reducedMq.matches && items[i].visible) { size(items[i]); paint(items[i]); }
        }
      });
    });
    items.forEach(function (it) { ro.observe(it.cv); });
  } else {
    window.addEventListener('resize', onResize);
  }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        for (var i = 0; i < items.length; i++) if (items[i].cv === e.target) {
          items[i].visible = e.isIntersecting;
          if (e.isIntersecting && !reducedMq.matches) { size(items[i]); paint(items[i]); }
        }
      });
      ensure();
    }, { rootMargin: '80px 0px' });
    items.forEach(function (it) { io.observe(it.cv); });
  } else {
    items.forEach(function (it) { it.visible = true; });
  }

  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else ensure(); });
  if (reducedMq.addEventListener) reducedMq.addEventListener('change', applyMotion);
  else if (reducedMq.addListener) reducedMq.addListener(applyMotion);
  applyMotion();
})();
