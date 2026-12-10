import * as THREE from 'three';
import gsap from 'gsap';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildToy } from './toy.js';
import { CARDS, drawCard } from './cards.js';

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
const frag = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uAlpha;
  uniform vec2 uHalf;
  varying vec2 vUv;
  varying float vShade;
  void main() {
    vec2 size = uHalf * 2.0;
    vec2 q = abs(vUv - 0.5) * size;
    float r = 0.045;
    vec2 d = q - (size * 0.5 - r);
    float corner = length(max(d, 0.0)) - r;
    if (corner > 0.0) discard;
    vec4 c = texture2D(uMap, vUv);
    gl_FragColor = vec4(c.rgb * vShade, uAlpha);
    #include <colorspace_fragment>
  }
`;

export function createWorld(canvas, { reduced = false, onHover, onOpen, onFigure } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#ecebe6');
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 80);
  camera.position.set(0, 0, 12);

  scene.add(new THREE.HemisphereLight('#ffffff', '#cfc8bc', 1.1));
  const key = new THREE.DirectionalLight('#fff4e6', 2.2); key.position.set(4, 6, 7); scene.add(key);
  const fill = new THREE.DirectionalLight('#dfe8ff', 0.8); fill.position.set(-5, 1, 4); scene.add(fill);
  const rim = new THREE.DirectionalLight('#ffffff', 1.4); rim.position.set(0, 4, -6); scene.add(rim);

  /* ---------- the star ---------- */
  const star = new THREE.Group(); scene.add(star);
  let figure = buildToy();
  star.add(figure.object);
  figure.setPose('float', 0);
  const figureMeshes = [];
  figure.object.traverse((o) => { if (o.isMesh) figureMeshes.push(o); });

  // a real scan of Douglas replaces the toy when public/me.glb exists
  fetch('/me.glb', { method: 'HEAD' }).then(async (r) => {
    const type = r.headers.get('content-type') || '';
    if (!r.ok || type.includes('html')) return;
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
    new GLTFLoader().load('/me.glb', (gltf) => {
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const centre = box.getCenter(new THREE.Vector3());
      model.position.sub(centre);
      const holder = new THREE.Group(); holder.add(model);
      holder.scale.setScalar(2.6 / size.y);
      star.remove(figure.object);
      star.add(holder);
      figureMeshes.length = 0;
      holder.traverse((o) => { if (o.isMesh) figureMeshes.push(o); });
      figure = { object: holder, update() {}, setPose() {}, look: { x: 0, y: 0 } };
    });
  }).catch(() => {});

  /* ---------- the work ---------- */
  const SPAN = 16;
  const cards = CARDS.map((def, i) => {
    const tex = new THREE.CanvasTexture(drawCard(def));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const long = 1.85;
    const w = def.w >= def.h ? long : long * (def.w / def.h);
    const h = def.w >= def.h ? long * (def.h / def.w) : long;
    const mat = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: frag, transparent: true, side: THREE.DoubleSide, toneMapped: false,
      uniforms: { uMap: { value: tex }, uBend: { value: 0 }, uHover: { value: 0 }, uTime: { value: 0 }, uAlpha: { value: 1 }, uHalf: { value: new THREE.Vector2(w / 2, h / 2) } },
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
  const look = { x: 0, y: 0 };
  let drift = 0, vel = 0, impulse = 0;
  const auto = reduced ? 0 : 0.0035;

  window.addEventListener('wheel', (e) => { impulse += THREE.MathUtils.clamp(e.deltaY, -120, 120) * 0.0009; }, { passive: true });

  let down = null, dragged = false;
  canvas.addEventListener('pointerdown', (e) => { down = { y: e.clientY, x: e.clientX }; dragged = false; });
  window.addEventListener('pointermove', (e) => {
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = -(e.clientY / innerHeight) * 2 + 1;
    look.x = pointer.x; look.y = -pointer.y;
    if (down) {
      const dy = e.clientY - down.y;
      if (Math.abs(dy) + Math.abs(e.clientX - down.x) > 6) dragged = true;
      impulse -= dy * 0.0016;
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
    figure.setPose('star', 0.4);
    gsap.to(star.rotation, { x: star.rotation.x - Math.PI * 2, duration: 1.1, ease: 'power3.inOut', onComplete: () => { star.rotation.x = 0.1; flipping = false; figure.setPose('float'); } });
    gsap.fromTo(star.position, { y: 0 }, { y: 0.6, duration: 0.55, yoyo: true, repeat: 1, ease: 'power2.out' });
  }

  /* ---------- filter ---------- */
  function setFilter(project) {
    cards.forEach((c) => {
      const on = !project || c.userData.def.project === project;
      gsap.to(c.userData, { show: on ? 1 : 0.06, duration: 0.6, ease: 'power2.out', overwrite: true });
    });
    impulse += 0.05;
  }

  /* ---------- size ---------- */
  let narrow = false;
  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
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
    impulse += 0.35;
  }

  const clock = new THREE.Clock();
  let raf = 0, paused = false;
  function loop() {
    raf = requestAnimationFrame(loop);
    if (paused) return;
    const t = clock.getElapsedTime();
    impulse *= 0.9;
    vel += (auto + impulse - vel) * 0.08;
    drift += vel;

    figure.look.x += (look.x - figure.look.x) * 0.06;
    figure.look.y += (look.y - figure.look.y) * 0.06;
    figure.update(t);
    if (!flipping) {
      star.rotation.y = Math.sin(t * 0.25) * 0.35 + look.x * 0.25;
      star.rotation.z = -0.14 + Math.sin(t * 0.4) * 0.07;
      star.rotation.x = 0.1 + Math.sin(t * 0.33) * 0.05;
      star.position.y += ((reduced ? 0 : Math.sin(t * 0.8) * 0.12) - vel * 8 - star.position.y) * 0.05;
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
      const edge = 1 - THREE.MathUtils.smoothstep(Math.abs(y), SPAN / 2 - 3, SPAN / 2 - 0.5);
      u.hover += ((c === hovered ? 1 : 0) - u.hover) * 0.15;
      u.bend += (THREE.MathUtils.clamp(-vel * 9, -0.6, 0.6) - u.bend) * 0.1;
      const m = c.material.uniforms;
      m.uAlpha.value = edge * u.show * intro.k;
      m.uHover.value = u.hover;
      m.uBend.value = u.bend;
      m.uTime.value = t;
      c.visible = m.uAlpha.value > 0.01;
      c.renderOrder = Math.round(c.position.z * 10);
    }
    pick();
    renderer.render(scene, camera);
  }
  loop();

  document.addEventListener('visibilitychange', () => { paused = document.hidden; });

  return {
    enter,
    setFilter,
    nudge: (v) => { impulse += v; },
    pause: (p) => { paused = p; },
    stop: () => cancelAnimationFrame(raf),
  };
}
