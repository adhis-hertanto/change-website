/* Change website: shared behaviour (nav menu, contact drawer, page transition, reveals). */
(function () {
  'use strict';
  var root = document.documentElement;
  var rm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- Nav menu (mobile: the Menu button in the nav pill opens the page list) ---------- */
  var menu = $('.pg-nav__burger'), panel = $('#pg-nav-panel');
  function setMenu(open) {
    if (!menu || !panel) return;
    menu.setAttribute('aria-expanded', open ? 'true' : 'false');
    panel.hidden = !open;
  }
  if (menu && panel) {
    menu.addEventListener('click', function () { setMenu(menu.getAttribute('aria-expanded') !== 'true'); });
    document.addEventListener('click', function (e) {
      if (panel.hidden) return;
      if (!panel.contains(e.target) && !menu.contains(e.target)) setMenu(false);
    });
    panel.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  }

  /* ---------- Shader gradient backgrounds ----------
     <canvas data-shader-bg data-colors="#a,#b,#c" data-shade="0-1"> draws a slow, flowing three-colour
     gradient with film grain (the look of a noise-displaced sphere seen from very close). data-shade
     darkens it for sections with light text on top. It renders at reduced resolution, at 30 fps, and
     only while its section is on screen; with reduced motion it draws a single still frame. The CSS
     background underneath stays as the fallback when WebGL is unavailable. */
  (function shaderBackgrounds() {
    var VS = 'attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
    var FS = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n' +
      'varying vec2 uv;uniform float time,asp,shade,seed;uniform vec3 c1,c2,c3;\n' +
      'float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}\n' +
      'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}\n' +
      'float fbm(vec2 p){return n(p)*.62+n(p*2.03+7.1)*.27+n(p*4.01+3.3)*.11;}\n' +
      /* height field: big slow swells folded by a domain warp, like the displaced surface */
      'float field(vec2 p,float t){\n' +
      ' vec2 w=vec2(fbm(p*.55+vec2(t*.21,-t*.13)+seed),fbm(p*.55+vec2(-t*.17,t*.19)+seed+5.2));\n' +
      ' return fbm(p*.8+(w-.5)*2.4+vec2(t*.07,t*.05));}\n' +
      'void main(){\n' +
      ' vec2 p=vec2(uv.x*asp,uv.y)*1.15;float t=time*.3;\n' +
      ' float f=field(p,t);float g=field(p*.9+vec2(4.7,1.3),t*.85+11.);\n' +
      ' vec3 col=mix(c1,c2,smoothstep(.34,.66,f));\n' +
      ' col=mix(col,c3,smoothstep(.38,.72,g));\n' +
      /* soft light from the slope of the field: a broad sheen and gentle shadowing, as on a glossy surface */
      ' float e=.012;vec2 gr=vec2(field(p+vec2(e,0.),t)-f,field(p+vec2(0.,e),t)-f)/e;\n' +
      ' vec3 nn=normalize(vec3(-gr*.55,1.));float lit=dot(nn,normalize(vec3(-.45,.6,.75)));\n' +
      ' col*=.86+.3*lit;col+=vec3(1.)*pow(clamp(lit,0.,1.),14.)*.16;\n' +
      ' col*=.8+.25*shade;\n' +
      /* shade: pull towards a deep version of the colour so light text and the glass logo read on top */
      ' col=mix(col,col*col*.55+vec3(.008,.014,.03),shade);col*=1.-.55*shade;\n' +
      ' col+=(h(gl_FragCoord.xy+fract(time)*61.)-.5)*mix(.085,.05,shade);\n' +
      ' gl_FragColor=vec4(clamp(col,0.,1.),1.);\n}';
    function rgb(hex) {
      var m = /^#?([0-9a-f]{6})$/i.exec((hex || '').trim()); if (!m) return [0.5, 0.5, 0.5];
      var v = parseInt(m[1], 16); return [(v >> 16 & 255) / 255, (v >> 8 & 255) / 255, (v & 255) / 255];
    }
    $$('canvas[data-shader-bg]').forEach(function (cv, idx) {
      var gl, U = {};
      try {
        gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
        if (!gl) return;
        var mk = function (type, src) { var sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); return sh; };
        var pr = gl.createProgram();
        gl.attachShader(pr, mk(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, mk(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
        gl.useProgram(pr);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
        ['time', 'asp', 'shade', 'seed', 'c1', 'c2', 'c3'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
      } catch (e) { return; }
      var cols = (cv.getAttribute('data-colors') || '#73bfc4,#ff810a,#8da0ce').split(',').map(rgb);
      gl.uniform3fv(U.c1, cols[0]); gl.uniform3fv(U.c2, cols[1] || cols[0]); gl.uniform3fv(U.c3, cols[2] || cols[0]);
      gl.uniform1f(U.shade, Math.min(1, Math.max(0, parseFloat(cv.getAttribute('data-shade')) || 0)));
      gl.uniform1f(U.seed, idx * 3.7);
      var seen = false, raf = 0, last = 0;
      function draw(now) {
        var w = Math.max(2, Math.round(cv.clientWidth / 2)), hgt = Math.max(2, Math.round(cv.clientHeight / 2));
        if (cv.width !== w || cv.height !== hgt) { cv.width = w; cv.height = hgt; gl.viewport(0, 0, w, hgt); }
        gl.uniform1f(U.asp, w / hgt);
        gl.uniform1f(U.time, rm ? 12 : now / 1000);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        cv.classList.add('is-on');
      }
      function loop(now) {
        raf = 0;
        if (!seen || document.hidden) return;
        if (now - last > 32) { last = now; draw(now); }
        if (!rm) raf = requestAnimationFrame(loop);
      }
      function kick() { if (!raf) raf = requestAnimationFrame(loop); }
      var host = cv.closest('section') || cv;
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) { seen = es[0].isIntersecting; if (seen) kick(); }, { rootMargin: '200px 0px' }).observe(host);
      } else { seen = true; kick(); }
      window.addEventListener('resize', function () { if (seen) { last = 0; kick(); } });
      document.addEventListener('visibilitychange', function () { if (!document.hidden && seen) kick(); });
    });
  })();

  /* ---------- Drawers ----------
     <aside class="dw" data-drawer id="..."> opens from any [data-drawer-open="<id>"] and from #<id> in the URL.
     Esc, the close button or a click on the blurred scrim closes it. Focus moves to the close button and is
     trapped inside; the page behind is inert; focus returns to the trigger (or, if that is hidden, to the
     nav's Get in touch). Other scripts use window.chgDrawer.open(el, trigger) and .close(). */
  var current = null, lastFocus = null;
  var behind = function () { return $$('main, .skip'); };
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

  /* ---------- Section statement reveal ---------- */
  var reveal = $$('[data-statement]');
  if (!rm && 'IntersectionObserver' in window && reveal.length) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -10% 0px' });
    reveal.forEach(function (el) { el.setAttribute('data-reveal', ''); io.observe(el); });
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
