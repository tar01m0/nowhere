import * as THREE from 'three';
import { weaponMaterial } from './weapon-materials.js';

function lathe(profile, material) {
  return new THREE.Mesh(new THREE.LatheGeometry(profile.map(([radius, height]) =>
    new THREE.Vector2(radius, height)), 20), material);
}

let caseGeometry;
let projectileGeometry;
export function createCartridgeProp(spent = true) {
  if (!caseGeometry) {
    const body = [[0, 0], [.009, 0], [.0105, .002], [.0105, .005],
      [.0094, .0062], [.0101, .008], [.0098, .027], [.0094, .029],
      [.0082, .029], [.0082, .020], [0, .020]];
    caseGeometry = lathe(body, weaponMaterial('brass')).geometry;
    projectileGeometry = lathe([[.0083, .025], [.0083, .034], [.0079, .040],
      [.0054, .046], [.0023, .049], [0, .049]], weaponMaterial('copper')).geometry;
  }
  const root = new THREE.Group();
  root.add(new THREE.Mesh(caseGeometry, weaponMaterial('brass')));
  const inset = new THREE.Mesh(new THREE.CircleGeometry(.0069, 16), weaponMaterial('soot'));
  inset.rotation.x = -Math.PI / 2;
  inset.position.y = .0205;
  if (spent) root.add(inset);
  else root.add(new THREE.Mesh(projectileGeometry, weaponMaterial('copper')));

  const primer = new THREE.Mesh(new THREE.CylinderGeometry(.0037, .0037, .0008, 14), weaponMaterial('steel'));
  primer.position.y = -.0004;
  root.add(primer);
  return root;
}

export function createFallingCases(scene, muzzleSide) {
  const output = new THREE.Vector3();
  const orientation = new THREE.Quaternion();
  const direction = new THREE.Vector3();
  const cases = Array.from({ length: 14 }, () => {
    const model = new THREE.Group();
    model.add(createCartridgeProp(), createCartridgeProp(false));
    model.name = 'spent-case';
    model.visible = false;
    scene.add(model);
    return { model, velocity: new THREE.Vector3(), age: 0, bounced: false };
  });
  let index = 0;

  function eject(spent = true) {
    const piece = cases[index];
    index = (index + 1) % cases.length;
    muzzleSide.getWorldPosition(output);
    muzzleSide.getWorldQuaternion(orientation);
    direction.set(.92, .65 + Math.random() * .30, -.39).applyQuaternion(orientation);
    piece.model.position.copy(output);
    piece.model.quaternion.copy(orientation);
    piece.model.visible = true;
    piece.model.children[0].visible = spent;
    piece.model.children[1].visible = !spent;
    piece.velocity.copy(direction);
    piece.age = 0;
    piece.bounced = false;
  }

  function update(dt) {
    for (const piece of cases) {
      if (!piece.model.visible) continue;
      piece.age += dt;
      piece.velocity.y -= 6.8 * dt;
      piece.model.position.addScaledVector(piece.velocity, dt);
      piece.model.rotation.x += dt * (piece.bounced ? 2 : 13);
      piece.model.rotation.z += dt * (piece.bounced ? 1 : 8);
      if (piece.model.position.y < .011) {
        piece.model.position.y = .011;
        if (!piece.bounced) {
          piece.bounced = true;
          piece.velocity.y = Math.abs(piece.velocity.y) * .23;
          piece.velocity.x *= .28;
          piece.velocity.z *= .28;
        } else {
          piece.velocity.set(0, 0, 0);
          piece.model.rotation.x = Math.PI / 2;
        }
      }
      if (piece.age > 6) piece.model.visible = false;
    }
  }

  function clear() { cases.forEach(({ model }) => { model.visible = false; }); }
  return { eject, update, clear };
}
