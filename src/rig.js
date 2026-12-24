import * as THREE from 'three';

/*
  The character file has no skeleton, but he is built from separate pieces.
  Pieces that move together hang from one joint; the few that span both sides are cut in two.
  Pivots are in the model's own space: y up, z the way he faces, +x his left.
*/
const JOINTS = {
  head: { at: [0, 0.75, -0.4], parts: ['HED002_4', 'Tpngue002_9', 'teeth_2002_10', 'Plane003_12', 'teeth_1002_18', 'teeth_1006_22', 'hairs002_8', 'hairs_24'] },
  ears: { at: [0, 1.85, 1.2], parts: ['EARS002_5'], on: 'head' },
  tail: { at: [0, -0.05, 0.45], parts: ['tail002_7'] },
  armL: { at: [0.85, 0.2, -0.6], parts: ['Sleeves005_19'] },
  armR: { at: [-0.85, 0.3, -0.2], parts: ['Sleeves004_2'] },
  legL: { at: [0.35, -0.1, 0.4], parts: ['Pants003_21'] },
  legR: { at: [-0.35, 0, 0.5], parts: ['Pants002_3', 'leg_lit002_11'] },
  footL: { at: [0.3, 0.15, 2.5], parts: ['Sneakers_1002_14'], on: 'legL' },
  footR: { at: [0.2, -1.5, 1], parts: ['Sneakers_1004_23'], on: 'legR' },
};
// [piece, axis, where to cut, joint above the cut, joint below it]
const CUTS = [
  ...['Sleeves_lit002_6', 'Hands002_13'].map((n) => [n, 'x', 0, 'armL', 'armR']),
  ...['Sneakers_2002_15', 'Sneakers_3002_16', 'Sneakers_1003_20'].map((n) => [n, 'y', -0.85, 'footL', 'footR']),
];

// moves the triangles below the cut into a second piece
function cut(piece, axis, value) {
  const mesh = piece.children[0];
  const { index, attributes: { position } } = mesh.geometry;
  const get = axis === 'x' ? 'getX' : 'getY';
  const above = [], below = [];
  for (let i = 0; i < index.count; i += 3) {
    const tri = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    const middle = tri.reduce((sum, v) => sum + position[get](v), 0) / 3 + piece.position[axis];
    (middle > value ? above : below).push(...tri);
  }
  const other = piece.clone();
  other.children[0].geometry = mesh.geometry.clone().setIndex(below);
  mesh.geometry.setIndex(above);
  return other;
}

export function rig(model) {
  const body = model.getObjectByName('GLTF_SceneRootNode');
  const j = {};
  const hang = (piece, joint) => { piece.position.sub(joint.userData.at); joint.add(piece); };
  // the loader leaves fixed matrices as position/rotation/scale, so pieces can be moved by position
  for (const [name, { at, parts, on }] of Object.entries(JOINTS)) {
    const joint = j[name] = new THREE.Group();
    joint.userData.at = new THREE.Vector3(...at);
    joint.position.copy(joint.userData.at);
    if (on) hang(joint, j[on]);
    else body.add(joint);
    for (const p of parts) hang(body.getObjectByName(p), joint);
  }
  for (const [name, axis, value, above, below] of CUTS) {
    const piece = body.getObjectByName(name);
    const other = cut(piece, axis, value);
    hang(piece, j[above]);
    hang(other, j[below]);
  }

  // t: seconds, look: eased pointer -1..1, vel: speed of the drifting work
  return function update(t, look, vel) {
    const wind = THREE.MathUtils.clamp(vel * 18, -0.5, 0.5);
    const lift = Math.abs(wind);

    j.head.rotation.set(look.y * 0.22 + Math.sin(t * 0.9) * 0.05 - wind * 0.25, look.x * 0.4 + Math.sin(t * 0.5) * 0.08, Math.sin(t * 0.7) * 0.05);
    // a quick double flick every few seconds
    const beat = t % 4.3;
    j.ears.rotation.x = beat < 0.5 ? -0.16 * Math.sin(beat * Math.PI * 4) ** 2 : 0;
    j.tail.rotation.set(wind * 0.6, 0, Math.sin(t * 3.2) * 0.3);

    // arms paddle, and fly open when the work rushes past
    j.armL.rotation.set(Math.sin(t * 1.3) * 0.2 - wind * 0.8, 0, 0.2 + Math.sin(t * 0.9) * 0.08 + lift * 1.1);
    j.armR.rotation.set(Math.sin(t * 1.3 + 2.4) * 0.2 - wind * 0.8, 0, -0.2 - Math.sin(t * 0.9 + 1) * 0.08 - lift * 1.1);

    // legs tread the air
    j.legL.rotation.x = Math.sin(t * 1.1) * 0.13 - wind * 0.4;
    j.legR.rotation.x = Math.sin(t * 1.1 + 2.8) * 0.13 + wind * 0.4;
    j.footL.rotation.x = Math.sin(t * 1.1 - 0.9) * 0.14;
    j.footR.rotation.x = Math.sin(t * 1.1 + 1.9) * 0.14;
  };
}
