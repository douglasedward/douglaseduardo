import * as THREE from 'three';

const CELL = 8; // css px per glitch block
const BRUSH = 60; // css px around the pointer
const PUSH = 110; // css px a block travels at full strength

/*
  The figure is rendered into `target`, then drawn over the scene through a coarse grid.
  Moving the pointer writes its direction into the grid; each block shifts and lights up, then heals.
*/
export function createGlitch() {
  const target = new THREE.WebGLRenderTarget(1, 1, { samples: 4, colorSpace: THREE.SRGBColorSpace });
  const uniforms = {
    uFigure: { value: target.texture },
    uField: { value: null }, // rg: direction, b: strength
    uPush: { value: new THREE.Vector2() },
    uHot: { value: new THREE.Color('#ff4a1c') },
    uCold: { value: new THREE.Color('#3fe0ff') },
  };
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms,
      transparent: true, premultipliedAlpha: true, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uFigure;
        uniform sampler2D uField;
        uniform vec2 uPush;
        uniform vec3 uHot;
        uniform vec3 uCold;
        varying vec2 vUv;
        void main() {
          vec3 f = texture2D(uField, vUv).rgb;
          vec4 c = texture2D(uFigure, vUv - f.rg * uPush);
          if (c.a < 0.002) discard;
          vec3 glow = mix(uHot, uCold, smoothstep(0.25, 0.7, f.b));
          gl_FragColor = vec4(mix(c.rgb / c.a, glow, smoothstep(0.0, 0.8, f.b) * 0.9), c.a);
          #include <colorspace_fragment>
          gl_FragColor.rgb *= gl_FragColor.a;
        }
      `,
    }),
  );
  quad.frustumCulled = false;

  let cols = 1, rows = 1, field, tex;
  let at = null, prev = null, live = false;
  const track = (e) => { at = { x: e.clientX / CELL, y: rows - e.clientY / CELL }; };
  const lift = () => { at = prev = null; };
  window.addEventListener('pointermove', track, { passive: true });
  // a new touch starts a new stroke, it does not streak across from the last one
  window.addEventListener('pointerdown', (e) => { track(e); prev = null; }, { passive: true });
  document.documentElement.addEventListener('pointerleave', lift);

  function resize(w, h, ratio) {
    target.setSize(Math.round(w * ratio), Math.round(h * ratio));
    cols = Math.ceil(w / CELL); rows = Math.ceil(h / CELL);
    field = new Float32Array(cols * rows * 4);
    tex?.dispose();
    tex = new THREE.DataTexture(field, cols, rows, THREE.RGBAFormat, THREE.FloatType);
    tex.needsUpdate = true;
    uniforms.uField.value = tex;
    uniforms.uPush.value.set(PUSH / w, PUSH / h);
    lift();
  }

  function update(dt) {
    const frames = Math.min(dt * 60, 4);
    const dx = at && prev ? at.x - prev.x : 0;
    const dy = at && prev ? at.y - prev.y : 0;
    const dist = Math.hypot(dx, dy);
    if (live || dist) {
      const fade = 0.88 ** frames;
      const strength = dist ? Math.min((dist * CELL) / (Math.max(frames, 0.5) * 22), 1) : 0;
      const r = BRUSH / CELL;
      live = false;
      for (let y = 0, i = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++, i += 4) {
          let r0 = field[i] * fade, g0 = field[i + 1] * fade, b0 = field[i + 2] * fade;
          if (dist) {
            // distance from this block to the stroke drawn since the last frame
            const px = x + 0.5 - prev.x, py = y + 0.5 - prev.y;
            const k = Math.min(Math.max((px * dx + py * dy) / (dist * dist), 0), 1);
            const near = 1 - Math.hypot(px - dx * k, py - dy * k) / r;
            const s = near > 0 ? near * strength : 0;
            if (s > b0) { r0 = (dx / dist) * s; g0 = (dy / dist) * s; b0 = s; }
          }
          if (b0 < 0.004) r0 = g0 = b0 = 0;
          else live = true;
          field[i] = r0; field[i + 1] = g0; field[i + 2] = b0;
        }
      }
      tex.needsUpdate = true;
    }
    prev = at;
  }

  return { target, quad, resize, update };
}
