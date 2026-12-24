import * as THREE from 'three';

/*
  The work that floats around him: twelve paintings that are alive, every one drawn live in GLSL.
  In paint: p is the point on the card (centred, short side -1..1), m the pointer in the same space, h hover 0..1.
*/
const KIT = /* glsl */ `
  uniform sampler2D uArt; uniform float uAlpha, uHover, uTime, uDrift; uniform vec2 uHalf, uPointer;
  varying vec2 vUv; varying float vShade;
  const vec3 INK = vec3(.08,.067,.06), ORANGE = vec3(1.,.29,.11), CYAN = vec3(.26,.83,.94), CREAM = vec3(.953,.933,.843), DENIM = vec3(.365,.45,.51), RED = vec3(.85,.157,.227), YELLOW = vec3(1.,.7,.1);
  float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
  float fillIn(float d){ float w = fwidth(d) + 1e-4; return 1. - smoothstep(-w, w, d); }
  // flat colour with an uneven ink line around it
  vec3 inked(vec3 base, vec3 c, float d, float line, vec2 p){ float w = line * (.7 + .7 * noise(p * 5.)); return mix(mix(base, INK, fillIn(d - w)), c, fillIn(d + w * .3)); }
`;
const live = (paint) => /* glsl */ `${KIT}
  ${paint}
  void main() {
    vec2 size = uHalf * 2.0, q = abs(vUv - 0.5) * size, k = q - (size * 0.5 - 0.045);
    if (length(max(k, 0.0)) - 0.045 > 0.0) discard;
    float s = min(uHalf.x, uHalf.y);
    vec2 p = (vUv - 0.5) * size / s, m = (uPointer - 0.5) * size / s;
    vec3 c = paint(p, m, uHover);
    float e = min(size.x * .5 - q.x, size.y * .5 - q.y);
    c = mix(INK, c, smoothstep(.018, .03, e + .012 * (noise(vUv * 22.) - .5)));
    gl_FragColor = vec4(pow(clamp(c, 0., 1.), vec3(2.2)) * vShade, uAlpha); // painted in display colours
    #include <colorspace_fragment>
  }`;

const EYE = `vec3 paint(vec2 p, vec2 m, float h){
  vec3 c = mix(INK, vec3(.17,.14,.13), step(.5, fract(p.x * 1.3 + p.y * 2.1 + noise(p * 2.) * 1.5)));
  float blink = 1. - smoothstep(.0, .09, abs(fract(uTime * .23) - .5) - .012);
  float open = mix(.62 + h * .22, .02, blink);
  float d = abs(p.y - .12 * p.x) - open * (1. - p.x * p.x / 1.25);
  c = inked(c, ORANGE, d, .07, p);
  vec2 g = clamp(m * .55 + (1. - h) * .3 * vec2(sin(uTime * .7), cos(uTime * .53) * .5), -.5, .5);
  vec2 q = p - g; float r = length(q);
  vec3 iris = mix(YELLOW, RED, smoothstep(.1, .55, r + .12 * noise(vec2(atan(q.y, q.x) * 6., 1.))));
  float slit = length(vec2(q.x * mix(4.2, 1.9, h), q.y)) - .4;
  vec3 e = inked(ORANGE, iris, r - .56, .04, p); e = mix(e, INK, fillIn(slit)); e = mix(e, CREAM, fillIn(length(q - vec2(-.2, .24)) - .08));
  return mix(c, e, fillIn(d + .03)); }`;
const BLOBS = `vec3 paint(vec2 p, vec2 m, float h){
  float f = 0.; for (int i = 0; i < 7; i++) { float k = float(i); vec2 c = vec2(sin(uTime * (.3 + k * .07) + k * 2.4) * .85, cos(uTime * (.37 + k * .05) + k * 1.7) * .8); c = mix(c, m, h * .55); f += .055 / (dot(p - c, p - c) + .012); }
  float d = (1. - f) * .16;
  vec3 c = mix(CREAM, CYAN, .8 * step(length(fract(p * 9.) - .5), .12 + .3 * smoothstep(-1., 1., -p.y)));
  c = inked(c, ORANGE, d, .035, p); c = mix(c, RED, fillIn(d + .11 + p.y * .05)); return mix(c, CREAM, fillIn(d + .28)); }`;
const ROAD = `vec3 paint(vec2 p, vec2 m, float h){
  float hz = .12, go = uTime * (1.4 + h * 4.) + uDrift * 26.;
  vec3 c = mix(ORANGE, RED, step(.5, p.y + .15 * noise(vec2(p.x * 3., 1.)))); c = inked(c, YELLOW, length(p - vec2(-m.x * .2, .32)) - .36, .025, p);
  float hill = p.y - hz - .2 * noise(vec2(p.x * 2. + uDrift * 1.5 + 9., 3.)); c = inked(c, DENIM, hill, .025, p);
  if (p.y < hz) { float z = .5 / (hz - p.y + .015), bend = .13 * sin(z * .35 + go * .18) * z * .35 + m.x * h * .1 * z; float x = p.x * z - bend * 1.4;
    c = mix(vec3(.16,.2,.23), vec3(.22,.27,.3), step(.5, fract(z * .35 + go * .5)));
    float rd = abs(x) - .62; c = mix(c, step(.5, fract(z * .7 + go)) > .5 ? CREAM : RED, fillIn(rd - .1)); c = mix(c, INK, fillIn(rd));
    c = mix(c, YELLOW, fillIn(abs(x) - .035) * step(.45, fract(z * .7 + go))); }
  return c; }`;
const FLAME = `vec3 paint(vec2 p, vec2 m, float h){
  vec2 q = p; q.x += (m.x * h * .5) * (p.y + 1.) * .5; float t = uTime * (1. + h);
  float n = fbm(vec2(q.x * 2.2, q.y * 1.6 - t * 1.5)); float f = (p.y + 1.25) * .62 + abs(q.x) * .75 - n * 1.45 - h * .22;
  vec3 c = mix(INK, vec3(.17,.12,.1), step(.5, fract(p.y * 5. + noise(p * 3.)))); c = mix(c, INK, fillIn(f - .06)); c = mix(c, RED, fillIn(f)); c = mix(c, ORANGE, fillIn(f + .2)); c = mix(c, YELLOW, fillIn(f + .42)); c = mix(c, CREAM, fillIn(f + .66));
  float coal = p.y + 1.3 - .28 * noise(vec2(p.x * 4., 2.)); return inked(c, DENIM * .55, coal, .03, p); }`;
const CELLS = `vec3 paint(vec2 p, vec2 m, float h){
  vec2 q = p * 2.4, g = floor(q), f = fract(q); float a = 9., b = 9.; vec2 id = vec2(0), at = vec2(0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y), i = g + o; vec2 c = o + .5 + .42 * sin(uTime * .8 + 6.28 * vec2(hash(i), hash(i + 9.))) - f; float d = length(c); if (d < a) { b = a; a = d; id = i; at = c; } else if (d < b) b = d; }
  vec2 w = (q + at) / 2.4; float near = h * smoothstep(.9, .1, length(w - m)), r = hash(id + 3.), fire = step(.93, sin(uTime * 1.6 + r * 40.));
  vec3 c = r < .3 ? CREAM : r < .55 ? DENIM : r < .8 ? YELLOW : ORANGE; c = mix(c, CYAN, max(near, fire));
  c = mix(c, c * .78, step(.0, dot(at, vec2(.7, -.7)) - .12)); c = mix(c, INK, fillIn(a - .13 - .09 * max(near, fire))); return mix(INK, c, smoothstep(.07, .1, b - a)); }`;
const TV = `vec3 paint(vec2 p, vec2 m, float h){
  vec2 u = vUv; u = .5 + (u - .5) * (1. + .16 * dot(u - .5, u - .5)); float t = floor(uTime * 12.);
  float row = floor(u.y * 22.), kick = step(.86 - h * .4, hash(vec2(row, t))) * (hash(vec2(t, row)) - .5) * (.12 + h * .4);
  kick += .05 * smoothstep(.06, .0, abs(fract(u.y - uTime * .17) - .5)); u.x += kick;
  vec2 s = vec2(.006 + abs(kick) * .25, 0.); vec3 c = vec3(texture2D(uArt, u + s).r, texture2D(uArt, u).g, texture2D(uArt, u - s).b);
  c = mix(c, vec3(hash(u * 90. + t)), .1 + .25 * step(.97, hash(vec2(t, 3.)))); return c * (.82 + .18 * step(.4, fract(vUv.y * 70.))) * (1. - .7 * dot(vUv - .5, vUv - .5)); }`;
const RIPPLE = `vec3 paint(vec2 p, vec2 m, float h){
  float a = length(p - vec2(sin(uTime * .4) * .5, cos(uTime * .31) * .4)), b = length(p - m);
  float w = sin(a * 24. - uTime * 4.) + h * 1.6 * sin(b * 30. - uTime * 9.) * exp(-b * 1.5) + .5 * noise(p * 4.);
  vec3 c = mix(CREAM, INK, fillIn(w - .1)); return mix(c, RED, fillIn(min(a - .16, (b - .12) + (1. - h) * 9.))); }`;
const CITY = `float tall(vec2 i, vec2 at, float h){ return .35 + 1.5 * hash(i) * (.65 + .35 * sin(uTime * 1.2 + hash(i + 5.) * 6.28)) + h * 1.8 * exp(-dot(i - at, i - at) * .25); }
vec3 paint(vec2 p, vec2 m, float h){
  vec3 rd = normalize(vec3(-1., -1.05, -1.)), rt = normalize(vec3(1., 0., -1.)), up = cross(rt, rd); vec2 slide = vec2(uTime * .25 + uDrift * 3.);
  vec3 ro = rt * p.x * 3.4 + up * p.y * 3.4 - rd * 9.; ro.xz -= slide; vec3 mo = rt * m.x * 3.4 + up * m.y * 3.4 - rd * 9.; mo.xz -= slide; mo += rd * (mo.y / -rd.y); vec2 at = floor(mo.xz);
  ro += rd * ((ro.y - 4.) / -rd.y); vec2 i = floor(ro.xz), s = sign(rd.xz), inv = abs(1. / rd.xz), sd = (s * (i - ro.xz) + s * .5 + .5) * inv; float t = 0.; int side = 0; vec3 c = INK;
  for (int k = 0; k < 26; k++) { float top = tall(i, at, h), next = min(sd.x, sd.y), y0 = ro.y + rd.y * t, y1 = ro.y + rd.y * next;
    if (y0 < top) { vec3 q = ro + rd * t; float u = side == 0 ? fract(q.z) : fract(q.x); c = side == 0 ? DENIM : vec3(.16,.2,.24); vec2 win = abs(fract(vec2(u * 2., q.y * 2.4)) - .5); float lit = step(.45, hash(i + floor(vec2(u * 2., q.y * 2.4)) * 3.1)); if (max(win.x, win.y) < .27) c = lit > .5 ? YELLOW : INK; c = mix(INK, c, step(.05, min(u, 1. - u))); break; }
    if (y1 < top) { vec3 q = ro + rd * ((top - ro.y) / rd.y); vec2 f = fract(q.xz); float r = hash(i + 2.); c = r < .4 ? ORANGE : r < .7 ? CREAM : CYAN; c = mix(INK, c, step(.05, min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)))); break; }
    t = next; if (sd.x < sd.y) { sd.x += inv.x; i.x += s.x; side = 0; } else { sd.y += inv.y; i.y += s.y; side = 1; } }
  return c; }`;
const TUG = `vec3 paint(vec2 p, vec2 m, float h){
  float line = sin(uTime * .6) * .25 * (1. - h) + m.x * h, w = p.x - line - .16 * sin(p.y * 4. + uTime * 2.) - .22 * (noise(vec2(p.y * 3., uTime)) - .5);
  vec2 g = p * 8.; g.x += .5 * step(1., mod(g.y, 2.)); float dot_ = length(fract(g) - .5);
  vec3 a = mix(CYAN, CREAM, step(dot_, .42 + w * .5)), b = mix(RED, ORANGE, step(dot_, .42 - w * .5)); vec3 c = mix(b, a, step(w, 0.)); c = mix(c, INK, fillIn(abs(w) - .045 - .03 * noise(p * 6.)));
  c = mix(c, INK, fillIn(abs(length(p + vec2(.62, 0.)) - .2) - .05)); return mix(c, INK, fillIn(min(abs(p.x - .62 - p.y), abs(p.x - .62 + p.y)) - .06) * step(max(abs(p.x - .62), abs(p.y)), .22)); }`;
const MOUTH = `float zig(float x){ return abs(fract(x) - .5) * 2.; }
vec3 paint(vec2 p, vec2 m, float h){
  vec3 c = mix(ORANGE, YELLOW, .9 * step(length(fract(p * 7.) - .5), .3 * smoothstep(-1., 1.2, p.y))); float gape = mix(.2 + .16 * abs(sin(uTime * 2.)) * step(.5, fract(uTime * .2)), .62 + .1 * sin(uTime * 14.), h);
  float edge = gape * (1.05 - .6 * p.x * p.x) + .2, d = abs(p.y) - edge; c = inked(c, INK, d, .05, p); c = mix(c, RED, fillIn(length((p - vec2(m.x * h * .3, -edge * .75)) * vec2(.8, 1.4)) - .42) * fillIn(d + .02));
  float tooth = edge - abs(p.y) - .38 * (1. - zig(p.x * 2.6 + (p.y > 0. ? 0. : .5))); return mix(c, inked(INK, CYAN, tooth, .025, p), fillIn(d + .02) * fillIn(tooth - .03)); }`;
const HALFTONE = `vec3 paint(vec2 p, vec2 m, float h){
  float n = 46.; vec2 as = vec2(uHalf.x / uHalf.y, 1.), g = vUv * as * n; g.x += .5 * step(1., mod(g.y, 2.)); vec2 id = floor(g), f = fract(g) - .5; vec2 at = id + .5; at.x -= .5 * step(1., mod(at.y, 2.));
  vec2 u = at / n / as; vec2 c0 = (u - .5) * uHalf * 2. / min(uHalf.x, uHalf.y); float push = h * exp(-dot(c0 - m, c0 - m) * 5.); u += (c0 - m) * -.12 * push;
  vec3 t = texture2D(uArt, u).rgb; float lum = dot(t, vec3(.3, .59, .11)), wave = .06 * sin(uTime * 2. + id.x * .3 + id.y * .2);
  float r = (1. - smoothstep(.08, .5, lum)) * .5 + .1 + wave * (1. - lum) + push * .2; vec3 ink = max(t.r - t.g, t.b - t.r) > .16 ? t * 1.2 : INK; if (ink != INK) r = .62; else if (lum > .9) r = .07 + push * .3; return mix(YELLOW, ink, fillIn(length(f) - r)); }`;
const ROUTES = `vec3 paint(vec2 p, vec2 m, float h){
  vec3 c = mix(CREAM, vec3(.88,.85,.73), step(.5, hash(floor(p * 4.)))); vec2 b = p + h * .18 * (p - m) * exp(-dot(p - m, p - m) * 3.);
  for (int l = 0; l < 3; l++) { float k = float(l); vec2 q = b * 1.7 + k * 5.3 + vec2(uTime * .06 * (k - 1.), 0.), g = floor(q), f = fract(q); float flip = step(.5, hash(g + k * 17.)); if (flip > .5) f.x = 1. - f.x;
    vec2 o = length(f) < length(f - 1.) ? f : 1. - f; float d = abs(length(o) - .5), an = atan(o.y, o.x) / 1.5708, odd = mod(g.x + g.y, 2.); an = mix(an, 1. - an, abs(odd - flip)); vec3 col = l == 0 ? DENIM : l == 1 ? RED : CYAN;
    c = mix(c, INK, fillIn(d - .125)); c = mix(c, col, fillIn(d - .085)); c = mix(c, CREAM, fillIn(d - .03) * step(.6, fract(an * 2. - uTime * (1. + h * 2.)))); }
  return c; }`;

/* ---------- the set ---------- */
export const CARDS = [
  { project: 'about', name: 'About Douglas', w: 1024, h: 700, paint: EYE },
  { project: 'zerofila', name: 'ZeroFila', w: 820, h: 1000, paint: BLOBS },
  { project: 'passagensbr', name: 'PassagensBR', w: 1024, h: 760, paint: ROAD },
  { project: 'oss', name: 'dougtv', w: 1024, h: 800, paint: TV, art: ['#42d3f0', 'side', 90, 100, 860] },
  { project: 'solaris', name: 'Solaris Neuro', w: 820, h: 1000, paint: CELLS },
  { project: 'solo', name: 'Solo Propaganda', w: 1024, h: 720, paint: TUG },
  { project: 'zerofila', name: 'ZeroFila', w: 760, h: 1024, paint: FLAME },
  { project: 'contact', name: 'Get in touch', w: 1024, h: 760, paint: MOUTH },
  { project: 'oss', name: 'real-estate', w: 900, h: 1000, paint: CITY },
  { project: 'about', name: 'About Douglas', w: 820, h: 1000, paint: HALFTONE, art: ['#fff', 'three', 20, 130, 780] },
  { project: 'oss', name: 'node-rtmp-hls', w: 900, h: 900, paint: RIPPLE },
  { project: 'passagensbr', name: 'PassagensBR', w: 1024, h: 760, paint: ROUTES },
].map((def) => ({ ...def, frag: live(def.paint) }));

// the wolf's picture, for the two paintings that use it
export function artTexture({ art, w, h }) {
  if (!art) return null;
  const [ground, file, x, y, width] = art;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = ground; g.fillRect(0, 0, w, h);
  const texture = new THREE.CanvasTexture(c); // no colour space: the shader paints in display colours
  const img = new Image();
  img.onload = () => { g.drawImage(img, x, y, width, (width * img.height) / img.width); texture.needsUpdate = true; };
  img.src = `/cards/${file}.webp`;
  return texture;
}
