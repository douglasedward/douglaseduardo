import * as THREE from 'three';

/*
  Glass strips along the top and bottom: what passes under them is stretched towards the edge and split into colour.
  Only the strips are copied from the finished frame and redrawn. The blur on top is `.melt` in style.css.
*/
export function createEdges(renderer) {
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const strips = [-1, 1].map((side) => {
    const material = new THREE.ShaderMaterial({
      uniforms: { uFrame: { value: null }, uBand: { value: 0 }, uMid: { value: 0 }, uSide: { value: side } },
      depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: /* glsl */ `
        uniform float uBand;
        uniform float uMid;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.x, uMid + position.y * uBand, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D uFrame;
        uniform float uSide;
        varying vec2 vUv;
        vec4 lens(float spread) {
          float d = uSide < 0.0 ? vUv.y : 1.0 - vUv.y; // 0 at the screen edge, 1 where the strip ends
          float k = smoothstep(0.0, 1.0, 1.0 - d) * spread;
          float x = 0.5 + (vUv.x - 0.5) / (1.0 + 0.3 * k);
          float y = 1.0 - (1.0 - d) / (1.0 + 0.9 * k);
          return texture2D(uFrame, vec2(x, uSide < 0.0 ? y : 1.0 - y));
        }
        // the copied frame is already in display colours, so it goes back out as it came
        void main() { gl_FragColor = vec4(lens(1.1).r, lens(1.0).g, lens(0.9).b, 1.0); }
      `,
    });
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    strip.frustumCulled = false;
    scene.add(strip);
    return { side, uniforms: material.uniforms, from: new THREE.Vector2() };
  });

  // top, bottom: css px the page covers there, the strips sit against them
  function resize(h, { top, bottom }) {
    const { x: width, y: height } = renderer.getDrawingBufferSize(new THREE.Vector2());
    // a little taller than .melt, so the stretch starts before the blur
    const band = Math.round(THREE.MathUtils.clamp(h * 0.065, 44, 76) * 1.2 * (height / h));
    for (const s of strips) {
      s.uniforms.uFrame.value?.dispose();
      const frame = new THREE.FramebufferTexture(width, band);
      frame.minFilter = frame.magFilter = THREE.LinearFilter;
      s.uniforms.uFrame.value = frame;
      s.uniforms.uBand.value = band / height;
      const y = s.side < 0 ? Math.round(bottom * (height / h)) : height - band - Math.round(top * (height / h));
      s.uniforms.uMid.value = ((2 * y + band) / height) - 1;
      s.from.set(0, y);
    }
  }

  // call right after the frame is drawn to the screen
  function render() {
    for (const s of strips) renderer.copyFramebufferToTexture(s.uniforms.uFrame.value, s.from);
    renderer.autoClear = false;
    renderer.render(scene, camera);
    renderer.autoClear = true;
  }

  return { resize, render };
}
