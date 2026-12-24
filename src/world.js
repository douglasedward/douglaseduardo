import * as THREE from 'three';
import gsap from 'gsap';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createGlitch } from './glitch.js';
import { createEdges } from './edges.js';
import { rig } from './rig.js';
import { CARDS, artTexture } from './posters.js';

const vert = /* glsl */ `
  uniform float uBend;
  uniform float uHover;
  uniform float uTime;
  uniform vec2 uHalf;
  varying vec2 vUv;
  varying float vShade;
  void main() {
    vUv = uv;
    vec3 p = position;
    float nx = p.x / uHalf.x;
    float ny = p.y / uHalf.y;
    // the faster the drift, the more the card bows and trails
    float bow = (1.0 - nx * nx);
    p.z += bow * uBend * 0.9;
    p.y -= nx * nx * uBend * 0.35;
    p.z += sin(ny * 2.4 + uTime * 3.0) * 0.06 * clamp(abs(uBend) * 4.0, 0.0, 1.0);
    p.xy *= 1.0 + uHover * 0.1;
    vShade = 1.0 - bow * abs(uBend) * 0.25;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const FACING = -1; // turn of the model at rest

export function createWorld(canvas, { reduced = false, covered = () => ({ top: 0, bottom: 0 }), onHover, onOpen, onFigure } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(getComputedStyle(document.body).backgroundColor);

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 80);
  camera.position.set(0, 0, 12);

  /* ---------- the star ---------- */
  // he lives in his own scene, so the glitch can work on his picture alone
  const stage = new THREE.Scene();
  const star = new THREE.Group(); stage.add(star);
  const glitch = createGlitch();
  scene.add(glitch.quad);
  const edges = createEdges(renderer);
  const figureMeshes = [];
  let animate = null;

  const ready = new GLTFLoader().loadAsync('/3d_character.glb').then(({ scene: model }) => {
    model.traverse((o) => { if (o.isMesh) figureMeshes.push(o); });
    // the file ships with an untextured backdrop sphere around him
    const backdrop = figureMeshes.findIndex((o) => !o.material.map);
    if (backdrop >= 0) figureMeshes.splice(backdrop, 1)[0].removeFromParent();
    // his paint is stored as base + emissive, but unlit materials only read the base: double it
    new Set(figureMeshes.map((o) => o.material)).forEach((m) => m.color.setScalar(2));
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    model.position.sub(box.getCenter(new THREE.Vector3()));
    const holder = new THREE.Group(); holder.add(model);
    holder.scale.setScalar(2.6 / size.y);
    holder.rotation.y = FACING;
    if (!reduced) animate = rig(model);
    figureMeshes.length = 0; // the rig cuts some pieces in two
    model.traverse((o) => { if (o.isMesh) figureMeshes.push(o); });
    star.add(holder);
  }).catch((e) => console.error('character failed to load', e));

  /* ---------- the work ---------- */
  const SPAN = 16;
  const cards = CARDS.map((def, i) => {
    const long = 1.85;
    const w = def.w >= def.h ? long : long * (def.w / def.h);
    const h = def.w >= def.h ? long * (def.h / def.w) : long;
    const mat = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: def.frag, transparent: true, side: THREE.DoubleSide, toneMapped: false,
      uniforms: { uArt: { value: artTexture(def) }, uBend: { value: 0 }, uHover: { value: 0 }, uTime: { value: 0 }, uDrift: { value: 0 }, uPointer: { value: new THREE.Vector2(0.5, 0.5) }, uAlpha: { value: 1 }, uHalf: { value: new THREE.Vector2(w / 2, h / 2) } },
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h, 24, 24), mat);
    const rnd = (k) => { const x = Math.sin((i + 1) * 9301 + k * 4973) * 43758.5453; return x - Math.floor(x); };
    m.userData = {
      def,
      angle: i * 2.39996,
      radius: 2.6 + rnd(1) * 1.3,
      y0: (i / CARDS.length) * SPAN - SPAN / 2 + rnd(2) * 0.4,
      tilt: (rnd(3) - 0.5) * 0.5,
      spin: (rnd(4) - 0.5) * 0.3,
      show: 1, hover: 0, bend: 0,
    };
    scene.add(m);
    return m;
  });

  /* ---------- input ---------- */
  const pointer = new THREE.Vector2(-9, -9);
  const aim = { x: 0, y: 0 }, look = { x: 0, y: 0 };
  let drift = 0, vel = 0, impulse = 0;
  const auto = reduced ? 0 : 0.0012; // idle speed of the cards

  window.addEventListener('wheel', (e) => { impulse += THREE.MathUtils.clamp(e.deltaY, -120, 120) * 0.00035; }, { passive: true });

  let down = null, dragged = false;
  canvas.addEventListener('pointerdown', (e) => { down = { y: e.clientY, x: e.clientX }; dragged = false; });
  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / innerHeight) * 2 + 1;
    aim.x = pointer.x; aim.y = -pointer.y;
    if (down) {
      const dy = e.clientY - down.y;
      if (Math.abs(dy) + Math.abs(e.clientX - down.x) > 6) dragged = true;
      impulse -= dy * 0.0003;
      down.y = e.clientY; down.x = e.clientX;
    }
  }, { passive: true });
  window.addEventListener('pointerup', () => { down = null; });

  const ray = new THREE.Raycaster();
  let hovered = null, overFigure = false;
  function pick() {
    ray.setFromCamera(pointer, camera);
    const live = cards.filter((c) => c.material.uniforms.uAlpha.value > 0.5);
    const hits = ray.intersectObjects([...live, ...figureMeshes], false);
    const first = hits[0]?.object;
    const card = first && cards.includes(first) ? first : null;
    overFigure = !!first && !card;
    if (card) card.material.uniforms.uPointer.value.lerp(hits[0].uv, 0.2);
    if (card !== hovered) {
      hovered = card;
      onHover?.(card ? card.userData.def : null);
    }
    canvas.style.cursor = card || overFigure ? 'pointer' : 'grab';
  }
  canvas.addEventListener('click', () => {
    if (dragged) return;
    pick();
    if (hovered) onOpen?.(hovered.userData.def);
    else if (overFigure) flip();
  });

  let flipping = false;
  function flip() {
    if (flipping || reduced) return;
    flipping = true;
    onFigure?.();
    gsap.to(star.rotation, { x: star.rotation.x - Math.PI * 2, duration: 1.1, ease: 'power3.inOut', onComplete: () => { star.rotation.x = 0.1; flipping = false; } });
    gsap.fromTo(star.position, { y: 0 }, { y: 0.6, duration: 0.55, yoyo: true, repeat: 1, ease: 'power2.out' });
  }

  /* ---------- filter ---------- */
  function setFilter(project) {
    cards.forEach((c) => {
      const on = !project || c.userData.def.project === project;
      gsap.to(c.userData, { show: on ? 1 : 0.06, duration: 0.6, ease: 'power2.out', overwrite: true });
    });
    impulse += 0.02;
  }

  /* ---------- size ---------- */
  let narrow = false;
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    glitch.resize(w, h, renderer.getPixelRatio());
    edges.resize(h, covered());
    camera.aspect = w / h;
    narrow = camera.aspect < 0.8;
    camera.position.z = narrow ? 17 : 12;
    camera.fov = narrow ? 42 : 35;
    camera.updateProjectionMatrix();
    star.scale.setScalar(narrow ? 1.45 : 1.6);
  }
  resize();
  window.addEventListener('resize', resize);

  /* ---------- entrance ---------- */
  const intro = { k: reduced ? 1 : 0 };
  function enter() {
    if (reduced) return;
    gsap.fromTo(star.position, { y: 7 }, { y: 0, duration: 1.8, ease: 'expo.out' });

    gsap.to(intro, { k: 1, duration: 2.2, ease: 'expo.out' });
    impulse += 0.12;
  }

  const clock = new THREE.Clock();
  let raf = 0, paused = false;
  function loop() {
    raf = requestAnimationFrame(loop);
    if (paused) return;
    const dt = clock.getDelta(), t = clock.elapsedTime;
    const frames = Math.min(dt * 60, 3); // same speed on 60 and 120 Hz screens
    impulse *= 0.9 ** frames;
    vel += (auto + impulse - vel) * (1 - 0.92 ** frames);
    drift += vel * frames;

    look.x += (aim.x - look.x) * 0.06;
    look.y += (aim.y - look.y) * 0.06;
    if (!reduced) glitch.update(dt);
    animate?.(t, look, vel);
    if (!flipping) {
      star.rotation.y = Math.sin(t * 0.25) * 0.35 + look.x * 0.5;
      star.rotation.z = -0.14 + Math.sin(t * 0.4) * 0.07;
      star.rotation.x = 0.1 + Math.sin(t * 0.33) * 0.05 + look.y * 0.15;
      star.position.y += ((reduced ? 0 : Math.sin(t * 0.8) * 0.12) - vel * 20 - star.position.y) * 0.05;
    }

    const rScale = narrow ? 0.62 : 1;
    for (const c of cards) {
      const u = c.userData;
      let y = u.y0 + drift * 6;
      y = ((y + SPAN / 2) % SPAN + SPAN) % SPAN - SPAN / 2;
      const a = u.angle + drift * 0.9;
      const r = u.radius * rScale * (0.3 + 0.7 * intro.k);
      c.position.set(Math.cos(a) * r * (narrow ? 1 : 1.12), y, Math.sin(a) * r);
      c.rotation.set(u.tilt * 0.4, -Math.cos(a) * 0.35 + u.spin, u.tilt * 0.3);
      const edge = 1 - THREE.MathUtils.smoothstep(Math.abs(y), SPAN / 2 - 1, SPAN / 2 - 0.3);
      u.hover += ((c === hovered ? 1 : 0) - u.hover) * 0.15;
      u.bend += (THREE.MathUtils.clamp(-vel * 23, -0.6, 0.6) - u.bend) * 0.1;
      const m = c.material.uniforms;
      m.uAlpha.value = edge * u.show * intro.k;
      m.uHover.value = u.hover;
      m.uBend.value = u.bend;
      m.uTime.value = reduced ? 1 : t;
      m.uDrift.value = drift;
      c.visible = m.uAlpha.value > 0.01;
      c.renderOrder = Math.round(c.position.z * 10);
    }
    pick();
    renderer.setRenderTarget(glitch.target);
    renderer.render(stage, camera);
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
    edges.render();
  }
  loop();

  document.addEventListener('visibilitychange', () => { paused = document.hidden; });

  return {
    ready,
    enter,
    setFilter,
    nudge: (v) => { impulse += v; },
    pause: (p) => { paused = p; },
    stop: () => cancelAnimationFrame(raf),
  };
}
