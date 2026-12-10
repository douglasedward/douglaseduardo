import * as THREE from "three";
import gsap from "gsap";

/*
  Douglas as a vinyl figure, built from primitives.
  Change LOOK to match the real person. A real scan replaces it: put a .glb file at public/me.glb.
*/
export const LOOK = {
  skin: "#c68b67",
  hair: "#17110e",
  hoodie: "#151515",
  strings: "#efe6d4",
  pants: "#1d1d1f",
  shoes: "#f3efe7",
  sole: "#ff3b1f",
  shades: false,
  beard: false,
};

const vinyl = (color, extra = {}) =>
  new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.45,
    clearcoat: 0.5,
    clearcoatRoughness: 0.4,
    ...extra,
  });

function mesh(geo, mat, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1] } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...p);
  m.rotation.set(...r);
  m.scale.set(...s);
  return m;
}

export function buildToy() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const L = LOOK;
  const skin = vinyl(L.skin);
  const hoodie = vinyl(L.hoodie, { roughness: 0.75, clearcoat: 0.1 });
  const pants = vinyl(L.pants, { roughness: 0.8, clearcoat: 0.05 });
  const hairMat = vinyl(L.hair, { roughness: 0.55 });

  // legs: hip > knee > shoe
  const legs = {};
  for (const [name, side] of [
    ["l", 1],
    ["r", -1],
  ]) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.17, 0.58, 0);
    hip.add(
      mesh(new THREE.CapsuleGeometry(0.15, 0.1, 6, 16), pants, {
        p: [0, -0.11, 0],
      }),
    );
    const knee = new THREE.Group();
    knee.position.y = -0.23;
    hip.add(knee);
    knee.add(
      mesh(new THREE.CapsuleGeometry(0.14, 0.08, 6, 16), pants, {
        p: [0, -0.1, 0],
      }),
    );
    knee.add(
      mesh(new THREE.SphereGeometry(1, 24, 16), vinyl(L.shoes), {
        p: [0, -0.27, 0.05],
        s: [0.16, 0.11, 0.24],
      }),
    );
    knee.add(
      mesh(new THREE.SphereGeometry(1, 24, 12), vinyl(L.sole), {
        p: [0, -0.32, 0.05],
        s: [0.165, 0.05, 0.245],
      }),
    );
    body.add(hip);
    legs[name] = { hip, knee, side };
  }

  // upper body pivots at the hips
  const spine = new THREE.Group();
  spine.position.y = 0.58;
  body.add(spine);
  spine.add(
    mesh(new THREE.CapsuleGeometry(0.35, 0.24, 8, 24), hoodie, {
      p: [0, 0.3, 0],
      s: [1.12, 1, 0.88],
    }),
  );
  spine.add(
    mesh(
      new THREE.BoxGeometry(0.44, 0.16, 0.05),
      vinyl("#0c0c0c", { roughness: 0.8 }),
      { p: [0, 0.17, 0.28], r: [0.12, 0, 0] },
    ),
  );
  spine.add(
    mesh(new THREE.TorusGeometry(0.26, 0.09, 12, 32), hoodie, {
      p: [0, 0.73, -0.05],
      r: [Math.PI / 2 + 0.35, 0, 0],
    }),
  );
  for (const x of [-0.07, 0.07]) {
    spine.add(
      mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.2, 8), vinyl(L.strings), {
        p: [x, 0.55, 0.28],
        r: [0.15, 0, 0],
      }),
    );
    spine.add(
      mesh(new THREE.SphereGeometry(0.026, 10, 8), vinyl(L.strings), {
        p: [x, 0.44, 0.295],
      }),
    );
  }

  // arms: shoulder > elbow > hand
  const arms = {};
  for (const [name, side] of [
    ["l", 1],
    ["r", -1],
  ]) {
    const sh = new THREE.Group();
    sh.position.set(side * 0.39, 0.62, 0);
    sh.add(
      mesh(new THREE.CapsuleGeometry(0.11, 0.12, 6, 16), hoodie, {
        p: [0, -0.1, 0],
      }),
    );
    const el = new THREE.Group();
    el.position.y = -0.22;
    sh.add(el);
    el.add(
      mesh(new THREE.CapsuleGeometry(0.105, 0.1, 6, 16), hoodie, {
        p: [0, -0.08, 0],
      }),
    );
    el.add(
      mesh(new THREE.SphereGeometry(0.11, 18, 14), skin, { p: [0, -0.27, 0] }),
    );
    spine.add(sh);
    arms[name] = { sh, el, side };
  }

  // head
  const head = new THREE.Group();
  head.position.y = 0.76;
  spine.add(head);
  head.add(
    mesh(new THREE.SphereGeometry(0.52, 40, 28), skin, {
      p: [0, 0.46, 0],
      s: [1.06, 0.95, 0.98],
    }),
  );
  head.add(
    mesh(
      new THREE.SphereGeometry(0.55, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.42),
      hairMat,
      { p: [0, 0.47, -0.02], r: [-0.32, 0, 0], s: [1.07, 1.02, 1.02] },
    ),
  );
  head.add(
    mesh(new THREE.SphereGeometry(0.2, 24, 16), hairMat, {
      p: [0.05, 0.9, 0.2],
      r: [-0.4, 0, 0.15],
      s: [1.7, 0.62, 1],
    }),
  );
  for (const x of [-1, 1]) {
    head.add(
      mesh(new THREE.SphereGeometry(0.09, 14, 10), skin, {
        p: [x * 0.55, 0.42, 0],
        s: [0.55, 1, 0.8],
      }),
    );
    if (!L.shades) {
      head.add(
        mesh(new THREE.SphereGeometry(0.065, 16, 12), vinyl("#0b0908"), {
          p: [x * 0.18, 0.44, 0.47],
          s: [1, 1.1, 0.5],
        }),
      );
      head.add(
        mesh(
          new THREE.SphereGeometry(0.02, 8, 6),
          new THREE.MeshBasicMaterial({ color: "#ffffff" }),
          { p: [x * 0.18 + 0.022, 0.47, 0.505] },
        ),
      );
    }
    head.add(
      mesh(new THREE.CapsuleGeometry(0.02, 0.1, 4, 8), hairMat, {
        p: [x * 0.18, 0.62, 0.46],
        r: [0, 0, Math.PI / 2 + x * 0.12],
      }),
    );
  }
  head.add(
    mesh(new THREE.SphereGeometry(0.042, 12, 10), skin, { p: [0, 0.35, 0.53] }),
  );
  head.add(
    mesh(
      new THREE.TorusGeometry(0.075, 0.017, 8, 20, Math.PI),
      vinyl("#3a1a14"),
      { p: [0, 0.24, 0.48], r: [0.2, 0, Math.PI] },
    ),
  );
  if (L.shades) {
    const lens = new THREE.MeshPhysicalMaterial({
      color: "#08080a",
      metalness: 0.6,
      roughness: 0.08,
      clearcoat: 1,
    });
    for (const x of [-1, 1])
      head.add(
        mesh(new THREE.CapsuleGeometry(0.075, 0.09, 6, 16), lens, {
          p: [x * 0.185, 0.45, 0.475],
          r: [0, x * 0.28, Math.PI / 2],
          s: [1, 1, 0.45],
        }),
      );
    head.add(
      mesh(new THREE.BoxGeometry(0.1, 0.025, 0.03), lens, {
        p: [0, 0.47, 0.515],
      }),
    );
    for (const x of [-1, 1])
      head.add(
        mesh(new THREE.BoxGeometry(0.025, 0.025, 0.42), lens, {
          p: [x * 0.47, 0.46, 0.25],
          r: [0, x * 0.25, 0],
        }),
      );
  }
  if (L.beard) {
    head.add(
      mesh(
        new THREE.SphereGeometry(
          0.535,
          40,
          16,
          0,
          Math.PI * 2,
          Math.PI * 0.6,
          Math.PI * 0.32,
        ),
        hairMat,
        { p: [0, 0.46, 0.01], r: [0.28, 0, 0], s: [1.04, 0.95, 0.98] },
      ),
    );
  }

  /* ---------- poses ---------- */
  // f: forward, o: outward, e: elbow, z: elbow inward, h: hip, k: knee
  const POSES = {
    float: {
      lf: -0.15,
      lo: 2.75,
      le: -0.15,
      lz: 0.1,
      rf: -0.35,
      ro: 1.45,
      re: -0.75,
      rz: 0.5,
      lh: -1.35,
      lk: 1.85,
      rh: 0.55,
      rk: 0.6,
      hx: -0.12,
      hy: 0,
      bow: -0.08,
    },
    reach: {
      lf: -0.4,
      lo: 2.8,
      le: -0.2,
      lz: 0.2,
      rf: -0.6,
      ro: 1.3,
      re: -0.4,
      rz: 0.3,
      lh: 0.4,
      lk: 1.4,
      rh: -0.8,
      rk: 0.6,
      hx: 0.05,
      hy: 0.2,
      bow: 0.05,
    },
    star: {
      lf: 0,
      lo: 2.2,
      le: -0.1,
      lz: 0,
      rf: 0,
      ro: 2.2,
      re: -0.1,
      rz: 0,
      lh: -0.15,
      lk: 0.2,
      rh: -0.15,
      rk: 0.2,
      hx: -0.15,
      hy: 0,
      bow: -0.1,
    },
  };
  const st = { ...POSES.float };
  const look = { x: 0, y: 0 };

  function setPose(name, dur = 1.2) {
    gsap.to(st, {
      ...POSES[name],
      duration: dur,
      ease: "elastic.out(1, 0.6)",
      overwrite: true,
    });
  }

  function update(t) {
    for (const [k, a] of Object.entries(arms)) {
      const sway = Math.sin(t * 1.4 + (k === "l" ? 0 : 1.7)) * 0.12;
      a.sh.rotation.set(
        st[k + "f"] + sway * 0.5,
        0,
        a.side * (st[k + "o"] + sway),
      );
      a.el.rotation.set(st[k + "e"], 0, a.side * st[k + "z"] * 0.5);
    }
    for (const [k, l] of Object.entries(legs)) {
      const kick = Math.sin(t * 1.1 + (k === "l" ? 0 : 2.1)) * 0.12;
      l.hip.rotation.set(st[k + "h"] + kick, 0, l.side * 0.12);
      l.knee.rotation.x = st[k + "k"] - kick * 0.6;
    }
    spine.rotation.x = st.bow + Math.sin(t * 0.7) * 0.04;
    head.rotation.x = st.hx + look.y * 0.3;
    head.rotation.y = st.hy + look.x * 0.6;
    head.rotation.z = Math.sin(t * 0.9) * 0.04;
  }

  // centre the figure on its own middle so it can tumble around it
  root.position.y = -1.18;
  const pivot = new THREE.Group();
  pivot.add(root);
  return { object: pivot, setPose, update, look, poses: Object.keys(POSES) };
}
