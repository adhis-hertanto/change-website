/* Hero motion: the 3D "C." logo turning slowly behind fluted glass (vanilla WebGL1).

   Every .pg-hs__img keeps its still JPG as poster and fallback. This script adds a <canvas> over it, loads the five logo
   renders (assets/img/glass-c-01..05.png, the same logo at five rotation angles), lights them onto the dark field and
   refracts them through the glass in the fragment shader: 12 wide ribs, each acting as a cylindrical lens (refraction 90%),
   darker fall-off towards each rib edge, one thin bright highlight edge, light film grain, greyscale.
   The logo crossfades through the five angles while it rotates, scales and drifts a little; every motion is periodic in the
   loop length, so the loop is seamless. Once the first frame is drawn the canvas fades in over the still.

   The still stays when WebGL is unavailable, on any error, when the context is lost, and for prefers-reduced-motion
   (no loop at all, the images are not even loaded). Rendering pauses when the header image is off screen or the tab is hidden.

   Per-page crop (data attributes on .pg-hs__img, all optional):
     data-glass-zoom    logo zoom, 1 = logo height fills the frame height (default 3.6)
     data-glass-x       logo point at the frame centre, 0..1 across the render (default 0.45)
     data-glass-y       the same, 0..1 down the render (default 0.5)
     data-glass-angle   logo rotation in degrees at the start of the loop (default 0)
     data-glass-tilt    rib tilt in degrees from vertical, positive leans like "/" (default 40)
     data-glass-frame   which of the five renders the loop starts on, 1..5 (default 1)
     data-glass-lens    how much of the rib width each lens folds away, 0..1 (default 0.62)
     data-glass-loop    loop length in seconds (default 30)
*/
(function () {
  'use strict';

  var FRAMES = ['assets/img/glass-c-01.png', 'assets/img/glass-c-02.png', 'assets/img/glass-c-03.png', 'assets/img/glass-c-04.png', 'assets/img/glass-c-05.png'];
  var RIBS = 12;           // ribs across the 2880 wide design frame
  var REFRACTION = 0.9;
  var LENS = 0.62;         // refraction 90% x this: the share of the rib width folded away by each lens (1 = each rib shows a single line of the logo)
  var BLUR = 28;           // design px of softness added in the shader, on top of PRE_BLUR
  var PRE_BLUR = 0.018;     // blur baked into each render at load, as a share of its width: the logo reads soft, like a mesh gradient, but its shape still shows
  var DPR_CAP = 1.5;
  var FPS = 30;
  var REF_W = 2880, REF_H = 1280;   // the still's size: crops are authored against this frame
  var TEX_ASPECT = 2000 / 1660;

  var VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

  var FRAG = [
    'precision highp float;',
    'uniform vec2 uRes;',          // canvas size in device px
    'uniform float uPx;',          // device px per design px (cover scale of the 2880 x 1280 frame)
    'uniform sampler2D uA;',
    'uniform sampler2D uB;',
    'uniform float uMix;',         // crossfade A to B
    'uniform vec2 uFocal;',        // logo uv at the frame centre
    'uniform float uZoom;',
    'uniform float uAngle;',       // radians
    'uniform vec2 uTilt;',         // rib normal (cos, sin)
    'uniform float uRibW;',        // rib width in design px along the normal
    'uniform float uRibPhase;',
    'uniform float uRefr;',
    'uniform float uBlur;',
    'uniform float uSeed;',
    'const vec2 TEX = vec2(' + (1280 * TEX_ASPECT).toFixed(2) + ', 1280.);', // render size in design px at zoom 1
    'const vec2 PIV = vec2(0.45, 0.5);',   // the logo turns about the middle of the ring
    'float hash(vec2 q){q=fract(q*vec2(123.34,456.21));q+=dot(q,q+45.32);return fract(q.x*q.y);}',
    'float lit(sampler2D s, vec2 uv){',
    '  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) return 0.;',
    '  float g=texture2D(s,uv).r;',          // renders are grey glass on white: invert so the glass reads light on the dark field
    '  return 1.-g;',
    '}',
    'float logo1(vec2 q){',
    '  vec2 uv=uFocal+q/(uZoom*TEX);',
    '  vec2 d=(uv-PIV)*TEX;',
    '  float c=cos(uAngle),s=sin(uAngle);',
    '  d=vec2(c*d.x+s*d.y,-s*d.x+c*d.y);',
    '  uv=PIV+d/TEX;',
    '  return mix(lit(uA,uv),lit(uB,uv),uMix);',
    '}',
    'float logo(vec2 q){',                              // soft: the logo reads as a mesh gradient, not as a letter
    '  float r=uBlur;',
    '  float v=logo1(q)*.28;',
    '  v+=(logo1(q+vec2(r,0.))+logo1(q-vec2(r,0.))+logo1(q+vec2(0.,r))+logo1(q-vec2(0.,r)))*.14;',
    '  v+=(logo1(q+vec2(r,r)*.7)+logo1(q-vec2(r,r)*.7)+logo1(q+vec2(r,-r)*.7)+logo1(q-vec2(r,-r)*.7))*.04;',
    '  return v;',
    '}',
    'void main(){',
    '  vec2 f=gl_FragCoord.xy-uRes*.5;',
    '  vec2 q=vec2(f.x,-f.y)/uPx;',                  // design px from the frame centre, y down
    '  float a=dot(q,uTilt)/uRibW+uRibPhase;',
    '  float i=floor(a);',
    '  float t=a-i-.5;',                              // -0.5 .. 0.5 across the rib
    '  vec2 qs=q-uTilt*(t*uRibW*uRefr);',             // each rib is a lens: it only shows the slice of the logo around its centre line
    '  float v=logo(qs);',
    '  float g=smoothstep(0.,.9,v*1.5);\n  float L=.085+.012*(-t)+.95*g;',      // near-black field, glass faces light, edges white
    '  L*=1.-(.12+.5*g)*smoothstep(-.05,.5,t);',                                  // soft darker fall-off towards one rib edge
    '  float hl=smoothstep(.42,.49,-t)*(1.-smoothstep(.495,.5,-t));',
    '  L+=hl*(.012+.4*g*L);',                                               // thin bright highlight on the other edge
    '  L*=1.-.35*smoothstep(.55,1.15,length(f/uRes*vec2(1.2,1.6)));', // soft vignette
    '  float n=hash(gl_FragCoord.xy+uSeed)-.5;',
    '  L+=n*.05;',                                     // light film grain
    '  gl_FragColor=vec4(vec3(clamp(L,0.,1.)),1.);',
    '}'
  ].join('\n');

  var reduce = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var heroes = [];
  var shared = { images: null, loading: null };

  function num(el, name, def) {
    var v = parseFloat(el.getAttribute('data-glass-' + name));
    return isNaN(v) ? def : v;
  }

  // Load the five renders once (shared by all heroes on a page), downscaled for the GPU.
  function loadImages(maxW) {
    if (shared.loading) return shared.loading;
    shared.loading = Promise.all(FRAMES.map(function (src) {
      return new Promise(function (resolve, reject) {
        var im = new Image();
        im.onload = function () { resolve(im); };
        im.onerror = reject;
        im.src = src;
      });
    })).then(function (ims) {
      return ims.map(function (im) {
        var w = Math.min(maxW, im.naturalWidth), h = Math.round(im.naturalHeight * w / im.naturalWidth);
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        var x = c.getContext('2d', { willReadFrequently: true });
        x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);      // white margin, so the blur fades to the dark field after the invert
        if ('filter' in x) x.filter = 'blur(' + Math.round(w * PRE_BLUR) + 'px)';
        x.drawImage(im, 0, 0, w, h);
        return c;
      });
    });
    return shared.loading;
  }

  function compile(gl, type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  function Hero(box) {
    this.box = box;
    this.zoom = num(box, 'zoom', 3.6);
    this.fx = num(box, 'x', 0.45);
    this.fy = num(box, 'y', 0.5);
    this.angle = num(box, 'angle', 0) * Math.PI / 180;
    this.tilt = num(box, 'tilt', 40) * Math.PI / 180;
    this.frame0 = Math.max(0, Math.min(4, Math.round(num(box, 'frame', 1)) - 1));
    this.lens = Math.min(1, Math.max(0, num(box, 'lens', LENS)));
    this.loop = Math.max(5, num(box, 'loop', 30));
    this.visible = false;
    this.t = 0;
    this.last = 0;
    this.raf = 0;
    this.frozen = false;
    this.ready = false;
    this.dead = false;
  }

  Hero.prototype.fail = function () {
    // Back to the still: drop the canvas, stop everything.
    this.dead = true;
    this.stop();
    if (this.canvas && this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
    this.box.removeAttribute('data-glass');
  };

  Hero.prototype.init = function () {
    var self = this;
    var canvas = document.createElement('canvas');
    canvas.className = 'pg-hs__gl';
    canvas.setAttribute('aria-hidden', 'true');
    var gl = null;
    try {
      gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false }) ||
           canvas.getContext('experimental-webgl');
    } catch (e) { gl = null; }
    if (!gl) return false;
    this.canvas = canvas;
    this.gl = gl;

    try {
      var prog = gl.createProgram();
      gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      gl.useProgram(prog);
      this.prog = prog;
      var buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var loc = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      this.u = {};
      ['uRes', 'uPx', 'uA', 'uB', 'uMix', 'uFocal', 'uZoom', 'uAngle', 'uTilt', 'uRibW', 'uRibPhase', 'uRefr', 'uBlur', 'uSeed'].forEach(function (n) {
        self.u[n] = gl.getUniformLocation(prog, n);
      });
    } catch (e) { return false; }

    canvas.addEventListener('webglcontextlost', function (ev) { ev.preventDefault(); self.fail(); });
    this.box.appendChild(canvas);
    return true;
  };

  Hero.prototype.upload = function (sources) {
    var gl = this.gl;
    this.tex = sources.map(function (src) {
      var t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    });
  };

  Hero.prototype.resize = function () {
    var r = this.box.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (w !== this.canvas.width || h !== this.canvas.height) {
      this.canvas.width = w;
      this.canvas.height = h;
      this.gl.viewport(0, 0, w, h);
    }
    if (this.ready) this.draw();
  };

  // Pose at loop time t (seconds). Every term is periodic in the loop length, so the loop closes.
  Hero.prototype.draw = function () {
    var gl = this.gl, u = this.u, W = this.canvas.width, H = this.canvas.height;
    var ph = (this.t / this.loop) % 1;
    if (ph < 0) ph += 1;
    var TAU = Math.PI * 2;
    var seg = ph * 5;
    var k = Math.floor(seg), f = seg - k;
    var m = Math.min(1, Math.max(0, (f - 0.3) / 0.4));
    m = m * m * (3 - 2 * m);
    var ia = (this.frame0 + k) % 5, ib = (ia + 1) % 5;

    var px = Math.max(W / REF_W, H / REF_H);
    // a squarer frame (mobile) shows less of the 2880 x 1280 composition, so the logo is scaled down to keep the same story in view
    var fit = Math.min(1, Math.max(0.75, (W / H) / (REF_W / REF_H)));
    var zoom = this.zoom * fit * (1 + 0.05 * Math.sin(TAU * ph));
    var ang = this.angle + 0.08 * Math.sin(TAU * ph + 0.6);
    var fx = this.fx + 0.02 * Math.sin(TAU * ph + 1.3);
    var fy = this.fy + 0.02 * Math.cos(TAU * ph * 2 + 0.4);
    var tx = Math.cos(this.tilt), ty = Math.sin(this.tilt);
    var ribW = REF_W / RIBS;   // 12 ribs across the frame, measured along the normal

    gl.uniform2f(u.uRes, W, H);
    gl.uniform1f(u.uPx, px);
    gl.uniform1f(u.uMix, m);
    gl.uniform2f(u.uFocal, fx, fy);
    gl.uniform1f(u.uZoom, zoom);
    gl.uniform1f(u.uAngle, ang);
    gl.uniform2f(u.uTilt, tx, ty);
    gl.uniform1f(u.uRibW, ribW);
    gl.uniform1f(u.uRibPhase, 0.5 + 0.0);
    gl.uniform1f(u.uRefr, REFRACTION * this.lens);
    gl.uniform1f(u.uBlur, BLUR);
    gl.uniform1f(u.uSeed, 17.0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex[ia]);
    gl.uniform1i(u.uA, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.tex[ib]);
    gl.uniform1i(u.uB, 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  Hero.prototype.tick = function (now) {
    this.raf = 0;
    if (!this.running()) return;
    this.raf = requestAnimationFrame(this.tickBound);
    if (now - this.last < 1000 / FPS - 2) return;
    var dt = this.last ? Math.min(0.25, (now - this.last) / 1000) : 0;
    this.last = now;
    this.t += dt;
    this.draw();
  };

  Hero.prototype.running = function () {
    return this.ready && !this.dead && !this.frozen && this.visible && !document.hidden && !reduce.matches;
  };

  Hero.prototype.start = function () {
    if (this.raf || !this.running()) return;
    this.last = 0;
    this.raf = requestAnimationFrame(this.tickBound);
  };

  Hero.prototype.stop = function () {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
  };

  Hero.prototype.show = function () {
    var self = this;
    this.draw();
    // Fade in over the still once the first frame is on the canvas.
    requestAnimationFrame(function () { self.box.setAttribute('data-glass', 'on'); });
  };

  Hero.prototype.boot = function () {
    var self = this;
    if (!this.init()) return;
    this.tickBound = this.tick.bind(this);
    var small = this.box.clientWidth < 768;
    loadImages(small ? 768 : 1200).then(function (srcs) {
      if (self.dead) return;
      try {
        self.upload(srcs);
        self.ready = true;
        self.resize();
        self.show();
        if ('IntersectionObserver' in window) {
          new IntersectionObserver(function (es) {
            self.visible = es[es.length - 1].isIntersecting;
            if (self.visible) self.start(); else self.stop();
          }).observe(self.box);
        } else { self.visible = true; }
        if ('ResizeObserver' in window) new ResizeObserver(function () { self.resize(); }).observe(self.box);
        else window.addEventListener('resize', function () { self.resize(); });
        self.start();
      } catch (e) { self.fail(); }
    }, function () { self.fail(); });
  };

  function boot() {
    if (reduce.matches) return;
    var boxes = document.querySelectorAll('.pg-hs__img');
    for (var i = 0; i < boxes.length; i++) {
      if (boxes[i].hasAttribute('data-glass-mark-hero') && document.documentElement.getAttribute('data-hero') === '3d') continue; // js/hero-mark.js draws this one

      var h = new Hero(boxes[i]);
      heroes.push(h);
      h.boot();
    }
  }

  document.addEventListener('visibilitychange', function () {
    heroes.forEach(function (h) { if (document.hidden) h.stop(); else h.start(); });
  });

  // Reduced motion switched on while the page is open: back to the still.
  function onReduce() {
    if (!reduce.matches) return;
    heroes.forEach(function (h) { h.stop(); h.box.removeAttribute('data-glass'); });
  }
  if (reduce.addEventListener) reduce.addEventListener('change', onReduce);
  else if (reduce.addListener) reduce.addListener(onReduce);

  // Small hook for checking a pose: chgHeroGlass.seek(seconds) freezes the loop at that time, seek() resumes; t() reads the loop time.
  window.chgHeroGlass = {
    t: function () { return heroes.length ? heroes[0].t : 0; },
    seek: function (s) {
      heroes.forEach(function (h) {
        if (s == null) { h.frozen = false; h.start(); return; }
        h.frozen = true; h.stop(); h.t = s; if (h.ready) h.draw();
      });
    }
  };

  // Start after the page has loaded so the images, fonts and headline reveal come first.
  if (document.readyState === 'complete') boot();
  else window.addEventListener('load', function () {
    if (window.requestIdleCallback) window.requestIdleCallback(boot, { timeout: 1500 });
    else setTimeout(boot, 1);
  });
})();
