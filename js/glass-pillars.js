/* Change website: the three capability pillar marks (Three.js, real time, no video).

   Same studio as the glass mark (js/glass-mark.js): its environment light, its field, its palette, its pause rules.
   Each pillar is a small still life:
     activation  three discs leaning together, with a cube (the full stop of the iconmark) floating above
     culture     glass panels stacked into one column, lit from behind (they turn into line as progress rises)
     brand       two spheres meeting through one tilted disc

   One value drives each: progress, 0 = loose (pieces apart, out of line), 1 = composed. Loop mode settles it,
   lets it loosen a little and settles it again; the pieces also float gently, and the mark tilts towards the pointer.

   Usage (ES module):
     import { createPillarMark } from './glass-pillars.js';
     createPillarMark(element, { shape: 'activation', theme: 'dark' });   // theme: dark | light
*/
import * as THREE from './vendor/three.min.js';
import { GRAY, buildEnvironment, buildBackdrop, supportsWebGL, clamp01, easeInOut, loopTarget } from './glass-mark.js';

const DEFAULTS = {
  shape: 'activation', theme: 'dark',
  mode: 'loop',        // loop | manual
  progress: 1,         // manual mode
  loopLow: 0.35,
  drift: 1, hover: 1, dprCap: 1.75,
  rotX: 0, rotY: 0,    // extra pose, degrees
};

const lerp = (a, b, t) => a + (b - a) * t;

/* ---- materials ----------------------------------------------------------------------------------------------- */
function palette(theme) {
  const dark = theme !== 'light';
  return {
    dark,
    // satin discs: soft gradient faces, a bright metal rim on the edge (references 1 and 2)
    face: new THREE.MeshPhysicalMaterial({ color: dark ? GRAY[700] : GRAY[200], metalness: 0.15, roughness: 0.6, clearcoat: 0.15, clearcoatRoughness: 0.6, envMapIntensity: dark ? 0.7 : 0.9 }),
    rim: new THREE.MeshPhysicalMaterial({ color: dark ? GRAY[200] : GRAY[400], metalness: 1, roughness: 0.28, envMapIntensity: dark ? 1.6 : 1.2 }),
    // frosted solids: spheres and the cube
    solid: new THREE.MeshPhysicalMaterial({ color: dark ? GRAY[200] : GRAY.white, metalness: 0, roughness: 0.62, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color(GRAY.white), envMapIntensity: dark ? 0.6 : 0.9 }),
  };
}

// A disc: a short cylinder whose side gets the rim material.
function disc(P, r, thick = 0.16) {
  const g = new THREE.CylinderGeometry(r, r, thick, 128, 1);
  const m = new THREE.Mesh(g, [P.rim, P.face, P.face]); // groups: side, top, bottom
  m.castShadow = m.receiveShadow = true;
  return m;
}

// A cube with softly rounded edges: the square of the iconmark, in 3D.
function roundedCube(P, s, r = 0.12) {
  const h = s / 2 - r;
  const sh = new THREE.Shape();
  sh.moveTo(-h, -h - r); sh.lineTo(h, -h - r); sh.quadraticCurveTo(h + r, -h - r, h + r, -h);
  sh.lineTo(h + r, h); sh.quadraticCurveTo(h + r, h + r, h, h + r); sh.lineTo(-h, h + r);
  sh.quadraticCurveTo(-h - r, h + r, -h - r, h); sh.lineTo(-h - r, -h); sh.quadraticCurveTo(-h - r, -h - r, -h, -h - r);
  const g = new THREE.ExtrudeGeometry(sh, { depth: s - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: 0, bevelSegments: 6, curveSegments: 8 });
  g.translate(0, 0, -(s - 2 * r) / 2);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, P.solid);
  m.castShadow = m.receiveShadow = true;
  return m;
}

function sphere(P, r) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 96, 64), P.solid);
  m.castShadow = m.receiveShadow = true;
  return m;
}

/* ---- the three still lives ----------------------------------------------------------------------------------- */
// Each returns { group, radius, camera: { fov, tilt }, update(e, t) } with e = eased progress (0 loose, 1 composed).
const SCENES = {
  // Change Activation: three discs lean into one another; the cube (the full stop) settles above them.
  activation(P) {
    const group = new THREE.Group();
    const small = disc(P, 2.1, 0.12), mid = disc(P, 3.6), big = disc(P, 4.2);
    const cube = roundedCube(P, 1.9, 0.16);
    group.add(small, mid, big, cube);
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
        // the cube: high and turning while loose, settled above the thin disc when composed
        cube.position.set(lerp(-3.4, -2.5, e), lerp(5.2, 3.6, e) + Math.sin(t * 0.9 + 1) * 0.18 * d, 0.2);
        cube.rotation.set(lerp(0.9, 0.42, e) + t * 0.05 * d, lerp(1.4, 0.62, e) + t * 0.12 * d, lerp(0.5, 0.12, e));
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
    // light through each panel from the back: a gradient across its face, bright at the back edge
    const c = document.createElement('canvas'); c.width = 4; c.height = 256;
    const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#fff'); gr.addColorStop(0.3, '#8a8a8a'); gr.addColorStop(0.7, '#141414'); gr.addColorStop(1, '#000');
    x.fillStyle = gr; x.fillRect(0, 0, 4, 256);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    tex.repeat.set(1 / size, 1 / size); tex.offset.set(0.5, 0.5); tex.flipY = true;
    const glass = new THREE.MeshPhysicalMaterial({
      color: 0xffffff, metalness: 0, roughness: 0.3, transmission: 1, thickness: 0.2, ior: 1.4,
      attenuationColor: new THREE.Color(GRAY[400]), attenuationDistance: P.dark ? 3 : 1.2,
      emissive: new THREE.Color(P.dark ? GRAY[300] : GRAY.white), emissiveMap: tex, emissiveIntensity: P.dark ? 0.32 : 0.16,
      envMapIntensity: P.dark ? 0.6 : 1, transparent: !P.dark, opacity: P.dark ? 1 : 0.9,
    });
    // the edge: a thin bright line round each panel's rounded outline
    const edge = new THREE.MeshBasicMaterial({ color: P.dark ? GRAY[200] : GRAY[500] });
    const panels = [];
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(g, [glass, edge]); // groups: caps, sides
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
    const plate = disc(P, 4.3, 0.2);
    const top = sphere(P, 1.55), bot = sphere(P, 1.7);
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
        top.position.copy(plate.position).addScaledVector(side, 1).addScaledVector(nrm, 0.1 + 1.55 + 0.02 + lift);
        bot.position.copy(plate.position).addScaledVector(under, 1).addScaledVector(nrm, -(0.1 + 1.7 + 0.02 + lift));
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
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity 1.2s cubic-bezier(.16,1,.3,1)';
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  el.appendChild(canvas);

  const dark = o.theme !== 'light';
  const scene = new THREE.Scene();
  const envRT = buildEnvironment(renderer, o.theme);
  scene.environment = envRT.texture;
  const backdrop = buildBackdrop(o.theme);
  backdrop.material.uniforms.uGlow.value = dark ? 0.12 : 0.7;
  backdrop.material.uniforms.uLight.value.set(0.42, 0.62);
  scene.add(backdrop);

  // key light from the upper left: the soft gradient on the faces and the shadow a sphere drops on the disc
  const key = new THREE.DirectionalLight(0xffffff, dark ? 2.4 : 2.0);
  key.position.set(-5, 11, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.radius = 6; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
  scene.add(key);
  scene.add(new THREE.HemisphereLight(0xffffff, dark ? GRAY[950] : GRAY[300], dark ? 0.25 : 0.6));

  const P = palette(o.theme);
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

  let t0 = performance.now(), last = t0, raf = 0, dirty = true, shown = false, visible = false, onScreen = false;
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
    if (!visible) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const moving = update(dt, (now - t0) / 1000);
    if (moving || dirty) {
      renderer.render(scene, camera); dirty = false;
      if (!shown) { shown = true; canvas.style.opacity = '1'; el.setAttribute('data-glass-mark', 'on'); }
    }
    if (moving) raf = requestAnimationFrame(render);
  }
  function wake() { if (!visible || raf) return; last = performance.now(); raf = requestAnimationFrame(render); }

  const io = new IntersectionObserver(es => { for (const e of es) onScreen = e.isIntersecting; visible = onScreen && !document.hidden; if (visible) { dirty = true; wake(); } }, { rootMargin: '120px' });
  io.observe(el);
  const onVis = () => { visible = onScreen && !document.hidden; if (visible) { dirty = true; wake(); } };
  document.addEventListener('visibilitychange', onVis);
  const ro = new ResizeObserver(() => { frame(); wake(); });
  ro.observe(el);
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; });
  canvas.addEventListener('webglcontextrestored', () => { dirty = true; wake(); });

  frame();
  update(0, 0);

  return {
    el, canvas, options: o,
    get progress() { return progress; },
    setProgress(p) { o.mode = 'manual'; o.progress = clamp01(p); wake(); },
    jump(p) { o.mode = 'manual'; o.progress = progress = clamp01(p); velocity = 0; dirty = true; wake(); },
    restart() { t0 = performance.now(); progress = 0; velocity = 0; o.mode = 'loop'; wake(); },
    dispose() {
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      el.removeEventListener('pointermove', onMove); el.removeEventListener('pointerleave', onLeave);
      scene.traverse(m => { if (m.isMesh) { m.geometry.dispose(); [].concat(m.material).forEach(x => x.dispose()); } });
      envRT.dispose(); renderer.dispose(); canvas.remove(); el.removeAttribute('data-glass-mark');
    },
  };
}
