/* Change website: the three capability pillar marks (Three.js, real time, no video).

   Same studio and the same glass as the glass mark (js/glass-mark.js): its environment light, its field, its
   palette, its pause rules; frosted glass with bright thin edges, a Fresnel rim and light through from the back.
   Each pillar is a small still life:
     activation  three discs leaning together, with a glowing sphere floating above
     culture     glass panels stacked into one column, lit from behind (they turn into line as progress rises)
     brand       two spheres meeting through one tilted disc

   One value drives each: progress, 0 = loose (pieces apart, out of line), 1 = composed. Loop mode settles it,
   lets it loosen a little and settles it again; the pieces also float gently, and the mark tilts towards the pointer.

   Usage (ES module):
     import { createPillarMark } from './glass-pillars.js';
     createPillarMark(element, { shape: 'activation', theme: 'dark' });   // theme: dark | light | grey
*/
import * as THREE from './vendor/three.module.min.js';
import { GRAY, buildEnvironment, buildBackdrop, supportsWebGL, clamp01, easeInOut, loopTarget, splashUp } from './glass-mark.js?v=12';

const DEFAULTS = {
  shape: 'activation', theme: 'dark', greyGlass: 'dark',
  mode: 'loop',        // loop | manual
  progress: 1,         // manual mode
  loopLow: 0.35,
  drift: 1, hover: 1, dprCap: 1.75,
  rotX: 0, rotY: 0,    // extra pose, degrees
};

const lerp = (a, b, t) => a + (b - a) * t;

/* ---- materials: the glass of the iconmark ------------------------------------------------------------------- */
// The same look as js/glass-mark.js: frosted transmissive glass, a Fresnel rim (bright on the dark field, a soft
// darker edge on the light one), light passing through from the back (a gradient across flat faces) and a thin
// bright line on every edge.
function palette(theme) {
  const dark = theme !== 'light';
  return { dark, line: new THREE.MeshBasicMaterial({ color: new THREE.Color(dark ? GRAY[300] : GRAY[500]) }) };
}

// glass(P, { rim, rimPow, top, grad, radius })
//   rim, rimPow  Fresnel edge light (spheres glow at their silhouette)
//   top          soft light from above on curved faces
//   grad, radius light through a flat face from its back edge, fading to the front (local x-z plane, radius units)
//   body         frosted glow through the whole body (spheres read as lit frosted glass, not black glass)
//   absorb       attenuation distance override
function glass(P, { rim = 0.3, rimPow = 2.6, top = 0.2, grad = 0, radius = 1, thickness = 1, body = 0, absorb } = {}) {
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.28, transmission: 1, thickness, ior: 1.45,
    attenuationColor: new THREE.Color(GRAY[400]), attenuationDistance: absorb || (P.dark ? 4 : 1.6),
    specularIntensity: 0.7, envMapIntensity: P.dark ? 0.8 : 1.1,
  });
  const U = {
    uRim: { value: rim }, uRimPow: { value: rimPow }, uTop: { value: P.dark ? top : top * 0.5 },
    uGrad: { value: P.dark ? grad : grad * 0.35 }, uR: { value: radius }, uBody: { value: P.dark ? body : body * 0.4 },
    uCol: { value: P.dark ? new THREE.Vector3(0.86, 0.88, 0.9) : new THREE.Vector3(-0.42, -0.42, -0.38) },
  };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec3 vGpP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGpP = position;');
    sh.fragmentShader = 'uniform float uRim; uniform float uRimPow; uniform float uTop; uniform float uGrad; uniform float uR; uniform float uBody; uniform vec3 uCol;\nvarying vec3 vGpP;\n' +
      sh.fragmentShader.replace('#include <opaque_fragment>', [
        'vec3 gpN = normalize(normal);',
        'float gpFr = pow(1.0 - clamp(abs(dot(gpN, normalize(vViewPosition))), 0.0, 1.0), uRimPow) * uRim;',
        'float gpTop = pow(max(dot(gpN, normalize(vec3(-0.3, 0.9, 0.15))), 0.0), 2.0) * uTop;',
        'float gpG = pow(smoothstep(-1.0, 1.0, dot(vGpP.xz, vec2(-0.45, -0.9)) / uR), 2.4) * uGrad;',
        'float gpB = uBody * (0.35 + 0.65 * smoothstep(-0.6, 1.0, dot(gpN, normalize(vec3(-0.3, 0.9, 0.15)))));',
        'outgoingLight += uCol * gpFr + vec3(0.86, 0.88, 0.9) * (gpTop + gpG + gpB);',
        '#include <opaque_fragment>',
      ].join('\n'));
  };
  return m;
}

// A thin glass disc: glass faces lit through from the back, a bright line round its edge.
function disc(P, r, thick = 0.1) {
  const face = glass(P, { rim: 0.12, rimPow: 4, top: 0, grad: 0.32, radius: r, thickness: 0.4 });
  return new THREE.Mesh(new THREE.CylinderGeometry(r, r, thick, 160, 1), [P.line, face, face]); // groups: side, top, bottom
}

// A frosted glass sphere: dark at its heart, glowing at its silhouette and lit softly from above.
function sphere(P, r, glow = 0.5) {
  return new THREE.Mesh(new THREE.SphereGeometry(r, 96, 64), glass(P, { rim: glow, rimPow: 1.6, top: 0.3, body: 0.32, thickness: r * 2, absorb: P.dark ? 5 : 14 }));
}

/* ---- the three still lives ----------------------------------------------------------------------------------- */
// Each returns { group, radius, camera: { fov, tilt }, update(e, t) } with e = eased progress (0 loose, 1 composed).
const SCENES = {
  // Change Activation: three discs lean into one another; a glowing sphere settles above them.
  activation(P) {
    const group = new THREE.Group();
    const small = disc(P, 2.1, 0.08), mid = disc(P, 3.6), big = disc(P, 4.2);
    const ball = sphere(P, 1.15, 0.95);
    group.add(small, mid, big, ball);
    return {
      group, radius: 7, fov: 30,
      update(e, t, d) {
        const f = Math.sin(t * 0.7) * 0.12 * d;
        // the floating thin disc: near flat, upper left
        small.position.set(lerp(-4.2, -3.1, e), lerp(0.2, 0.9, e) + f, lerp(0.6, 0.2, e));
        small.rotation.set(lerp(0.35, 0.16, e), 0, lerp(0.35, 0.06, e));
        // two large discs leaning, the front one overlapping the back one
        mid.position.set(lerp(-1.8, -0.6, e), lerp(-3.4, -2.6, e), lerp(1.8, 1.1, e));
        mid.rotation.set(lerp(1.25, 1.05, e), lerp(-0.5, -0.35, e), lerp(0.75, 0.48, e));
        big.position.set(lerp(3.2, 2.3, e), lerp(-2.2, -1.6, e), lerp(-1.4, -0.9, e));
        big.rotation.set(lerp(1.45, 1.22, e), lerp(-0.85, -0.6, e), lerp(0.35, 0.2, e));
        // the sphere: high while loose, settled above the thin disc when composed
        ball.position.set(lerp(-3.6, -2.7, e), lerp(5.4, 3.7, e) + Math.sin(t * 0.9 + 1) * 0.18 * d, 0.2);
      },
    };
  },

  // Culture Transformation: glass panels stacked in one column, seen from its middle, so those above show their
  // underside and those below their top. Loose, they are spread and turned out of line; composed, they align.
  culture(P) {
    const group = new THREE.Group();
    const n = 7, size = 5, r = 0.5, thick = 0.035;
    const h = size / 2 - r, sh = new THREE.Shape();
    sh.moveTo(-h, -h - r); sh.lineTo(h, -h - r); sh.quadraticCurveTo(h + r, -h - r, h + r, -h);
    sh.lineTo(h + r, h); sh.quadraticCurveTo(h + r, h + r, h, h + r); sh.lineTo(-h, h + r);
    sh.quadraticCurveTo(-h - r, h + r, -h - r, h); sh.lineTo(-h - r, -h); sh.quadraticCurveTo(-h - r, -h - r, -h, -h - r);
    const g = new THREE.ExtrudeGeometry(sh, { depth: thick, bevelEnabled: false, curveSegments: 16 });
    g.translate(0, 0, -thick / 2);
    g.rotateX(-Math.PI / 2); // lie flat: the shape's +y becomes -z (towards the back)
    // glass lit through from the back edge (local -z), fading towards the front
    const pane = glass(P, { rim: 0.1, rimPow: 4, top: 0, grad: 0.55, radius: size / 2, thickness: 0.2 });
    // the edge: a thin bright line round each panel's rounded outline
    const panels = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(g, [pane, P.line]); // groups: caps, sides
      group.add(m); panels.push(m);
    }
    const gap = 1.05;
    return {
      group, radius: 5.7, fov: 58,
      update(e, t, d) {
        for (let i = 0; i < n; i++) {
          const k = i - (n - 1) / 2, m = panels[i];
          const wob = Math.sin(t * 0.6 + i * 0.9) * 0.05 * d;
          m.position.set(0, k * lerp(gap * 1.3, gap, e) + wob, 0);
          m.rotation.set(0, lerp(k * 0.16, 0, e), lerp(Math.sin(i * 2.1) * 0.08, 0, e));
        }
      },
    };
  },

  // Brand Shared Expression: two spheres meet through one tilted disc, above and below it.
  brand(P) {
    const group = new THREE.Group();
    const plate = disc(P, 4.3, 0.12);
    const top = sphere(P, 1.55, 0.55), bot = sphere(P, 1.7, 0.45);
    const nrm = new THREE.Vector3(), side = new THREE.Vector3(), under = new THREE.Vector3();
    group.add(plate, top, bot);
    return {
      group, radius: 6.3, fov: 30,
      update(e, t, d) {
        const f = Math.sin(t * 0.7) * 0.12 * d;
        plate.position.set(0.3, -0.2 + f * 0.4, 0);
        plate.rotation.set(lerp(0.95, 0.62, e), 0.1, lerp(0.55, 0.4, e));
        plate.updateMatrix();
        // the disc's normal and an in-plane offset: each sphere rests on its own side, a little off centre
        nrm.set(0, 1, 0).applyQuaternion(plate.quaternion);
        side.set(-1.1, 0, -0.9).applyQuaternion(plate.quaternion);
        under.set(0.5, 0, 2.5).applyQuaternion(plate.quaternion); // towards the disc's front rim, so it shows below it
        const lift = lerp(2.6, 0, e) + f;
        top.position.copy(plate.position).addScaledVector(side, 1).addScaledVector(nrm, 0.06 + 1.55 + 0.02 + lift);
        bot.position.copy(plate.position).addScaledVector(under, 1).addScaledVector(nrm, -(0.06 + 1.7 + 0.02 + lift));
      },
    };
  },
};

/* ---- engine -------------------------------------------------------------------------------------------------- */
export function createPillarMark(el, options = {}) {
  const o = { ...DEFAULTS, ...options };
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!supportsWebGL()) return null;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false }); } catch (e) { return null; }
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity 1.2s cubic-bezier(.16,1,.3,1)';
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  el.appendChild(canvas);

  // grey: a mid-grey field; the glass and its light follow greyGlass (dark: bright rims, light: soft dark edges)
  const grey = o.theme === 'grey';
  const look = grey ? o.greyGlass : o.theme;
  const dark = look !== 'light';
  const scene = new THREE.Scene();
  const envRT = buildEnvironment(renderer, look);
  scene.environment = envRT.texture;
  const backdrop = buildBackdrop(look);
  backdrop.material.uniforms.uGlow.value = grey ? 0.55 : dark ? 0.6 : 0.7;
  if (grey) {
    const u = backdrop.material.uniforms;
    u.uBase.value.set(GRAY[500]); u.uMid.value.set(GRAY[400]); u.uHi.value.set(GRAY[300]);
  }
  backdrop.material.uniforms.uLight.value.set(0.42, 0.62);
  scene.add(backdrop);

  // key light from the upper left: specular glints on the glass (the studio environment does the rest)
  const key = new THREE.DirectionalLight(0xffffff, dark ? 1.6 : 1.4);
  key.position.set(-5, 11, 7);
  scene.add(key);
  scene.add(new THREE.HemisphereLight(0xffffff, dark ? GRAY[950] : GRAY[300], dark ? 0.25 : 0.6));

  const P = palette(look);
  const make = SCENES[o.shape] || SCENES.activation;
  const S = make(P);
  const pivot = new THREE.Group();
  pivot.add(S.group);
  scene.add(pivot);
  const camera = new THREE.PerspectiveCamera(S.fov, 1, 0.1, 200);

  let W = 1, H = 1;
  const dpr = Math.min(window.devicePixelRatio || 1, o.dprCap);
  function frame() {
    const r = el.getBoundingClientRect();
    W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
    renderer.setPixelRatio(dpr); renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const visH = (S.radius * 2.2) / Math.min(1, camera.aspect);
    const dist = visH / 2 / Math.tan(THREE.MathUtils.degToRad(S.fov / 2));
    camera.position.set(0, 0, dist); camera.lookAt(0, 0, 0);
    camera.near = Math.max(0.1, dist - 30); camera.far = dist + 80; camera.updateProjectionMatrix();
    const bz = -30, bh = 2 * Math.tan(THREE.MathUtils.degToRad(S.fov / 2)) * (dist - bz) * 1.15;
    backdrop.position.set(0, 0, bz); backdrop.scale.set(bh * camera.aspect, bh, 1);
    dirty = true;
  }

  // pointer: the still life turns a little towards it
  const tilt = { x: 0, y: 0 }, aim = { x: 0, y: 0 };
  const onMove = e => { const r = el.getBoundingClientRect(); aim.x = ((e.clientY - r.top) / r.height - 0.5) * 10 * o.hover; aim.y = ((e.clientX - r.left) / r.width - 0.5) * 14 * o.hover; wake(); };
  const onLeave = () => { aim.x = aim.y = 0; wake(); };
  if (!reduced) { el.addEventListener('pointermove', onMove); el.addEventListener('pointerleave', onLeave); }

  let t0 = performance.now(), last = t0, raf = 0, dirty = true, shown = false, visible = false, onScreen = false, ready = false;
  let progress = reduced ? 1 : o.mode === 'manual' ? o.progress : 0, velocity = 0;
  function update(dt, time) {
    const target = reduced ? 1 : o.mode === 'loop' ? loopTarget(time, o.loopLow) : o.progress;
    // spring, as in the glass mark
    const k = 30, c = 11;
    velocity += (k * (target - progress) - c * velocity) * dt;
    progress += velocity * dt;
    const d = reduced ? 0 : o.drift;
    tilt.x += (aim.x - tilt.x) * Math.min(1, dt * 4); tilt.y += (aim.y - tilt.y) * Math.min(1, dt * 4);
    pivot.rotation.set(THREE.MathUtils.degToRad(o.rotX + tilt.x + Math.sin(time * 0.23) * 2 * d), THREE.MathUtils.degToRad(o.rotY + tilt.y + Math.sin(time * 0.17 + 1) * 4 * d), 0);
    S.update(easeInOut(clamp01(progress)), time, d);
    return !reduced;
  }
  function render(now) {
    raf = 0;
    if (!visible || !ready || splashUp()) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const moving = update(dt, (now - t0) / 1000);
    // o.hidden(): the frame is fully covered (a What We Do layer under the next one, or clipped away): after its first
    // frame it keeps its clock running but skips the (transmission) render, the costly part
    const covered = shown && o.hidden && o.hidden();
    if ((moving || dirty) && !covered) {
      renderer.render(scene, camera); dirty = false;
      if (!shown) { shown = true; canvas.style.opacity = '1'; el.setAttribute('data-glass-mark', 'on'); }
    }
    if (moving) raf = requestAnimationFrame(render);
  }
  function wake() { if (!visible || raf || splashUp()) return; last = performance.now(); raf = requestAnimationFrame(render); }

  const io = new IntersectionObserver(es => { for (const e of es) onScreen = e.isIntersecting; visible = onScreen && !document.hidden; if (visible) { dirty = true; wake(); } }, { rootMargin: '120px' });
  io.observe(el);
  const onVis = () => { visible = onScreen && !document.hidden; if (visible) { dirty = true; wake(); } };
  document.addEventListener('visibilitychange', onVis);
  const onSplash = () => { dirty = true; wake(); };   // nothing draws under the first-visit splash
  document.addEventListener('chg:splashdone', onSplash);
  const ro = new ResizeObserver(() => { frame(); wake(); });
  ro.observe(el);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; });
  canvas.addEventListener('webglcontextrestored', () => { dirty = true; wake(); });

  frame();
  update(0, 0);
  // compile the shaders off the main thread where the GPU allows (KHR_parallel_shader_compile); nothing draws until ready
  const go = () => { if (ready) return; ready = true; t0 = last = performance.now(); dirty = true; wake(); };
  try { if (renderer.compileAsync) renderer.compileAsync(scene, camera).then(go, go); else go(); } catch (e) { go(); }

  return {
    el, canvas, options: o,
    get progress() { return progress; },
    setProgress(p) { o.mode = 'manual'; o.progress = clamp01(p); wake(); },
    jump(p) { o.mode = 'manual'; o.progress = progress = clamp01(p); velocity = 0; dirty = true; wake(); },
    restart() { t0 = performance.now(); progress = 0; velocity = 0; o.mode = 'loop'; wake(); },
    dispose() {
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
      document.removeEventListener('visibilitychange', onVis); document.removeEventListener('chg:splashdone', onSplash);
      el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerleave', onLeave);
      scene.traverse(m => { if (m.isMesh) { m.geometry.dispose(); [].concat(m.material).forEach(x => x.dispose()); } });
      envRT.dispose(); renderer.dispose(); canvas.remove(); el.removeAttribute('data-glass-mark');
    },
  };
}
