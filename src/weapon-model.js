import * as THREE from 'three';
import { weaponMaterial } from './weapon-materials.js';
import { CAPACITY } from './weapon-state.js';
import { installFieldPistol } from './field-pistol.js';

function addMesh(parent, geometry, material, x, y, z) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function panel(parent, material, w, h, depth, edge, x, y, z) {
  const points = [
    [-w / 2 + edge, -h / 2], [w / 2 - edge, -h / 2], [w / 2, -h / 2 + edge],
    [w / 2, h / 2 - edge], [w / 2 - edge, h / 2], [-w / 2 + edge, h / 2],
    [-w / 2, h / 2 - edge], [-w / 2, -h / 2 + edge],
  ];
  const shape = new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b)));
  shape.closePath();
  const bevel = edge * .38;
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: depth - bevel * 2, bevelEnabled: true, bevelSize: bevel,
    bevelThickness: bevel, bevelSegments: 2, steps: 1,
  });
  geometry.translate(0, 0, -depth / 2 + bevel);
  return addMesh(parent, geometry, material, x, y, z);
}

function insetText(parent, text, y, z) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#acb0a5';
  ctx.font = '700 30px monospace';
  ctx.fillText(text, 10, 42);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const ink = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  const decal = addMesh(parent, new THREE.PlaneGeometry(.138, .035), ink, .070, y, z);
  decal.rotation.y = Math.PI / 2;
}

export function createMagazineProp() {
  const magazine = new THREE.Group();
  const steel = weaponMaterial('edge'), polymer = weaponMaterial('polymer');
  const inset = weaponMaterial('soot');
  panel(magazine, steel, .083, .176, .091, .011, 0, -.064, 0);
  panel(magazine, polymer, .098, .027, .105, .007, 0, -.151, -.004);
  for (const side of [-1, 1]) {
    panel(magazine, polymer, .006, .12, .045, .0025, .044 * side, -.072, -.004);
  }
  const holes = [2, 4, 6, 8, 10, CAPACITY];
  const holeY = count => -.014 - (count - 1) * .0104;
  const plate = new THREE.Shape();
  plate.moveTo(-.036, -.135);
  plate.lineTo(.036, -.135);
  plate.lineTo(.036, .016);
  plate.lineTo(-.036, .016);
  plate.closePath();

  const brass = holes.map(count => {
    const y = holeY(count);
    const hole = new THREE.Path();
    hole.absarc(-.009, y, .0046, 0, Math.PI * 2, true);
    plate.holes.push(hole);
    const inner = new THREE.CircleGeometry(.0048, 14);
    addMesh(magazine, inner, inset, -.009, y, .0466);
    return addMesh(magazine, inner, weaponMaterial('brass'), -.009, y, .0475);
  });
  addMesh(magazine, new THREE.ExtrudeGeometry(plate, {
    depth: .0035, bevelEnabled: false, curveSegments: 12,
  }), steel, 0, 0, .0485);

  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 128;
  labelCanvas.height = 256;
  const ctx = labelCanvas.getContext('2d');
  ctx.font = 'bold 14px monospace';
  ctx.fillStyle = '#bfc2b8';
  ctx.textBaseline = 'middle';
  for (const count of holes) ctx.fillText(String(count), 68, (.016 - holeY(count)) / .151 * 256);
  const label = new THREE.CanvasTexture(labelCanvas);
  label.colorSpace = THREE.SRGBColorSpace;
  addMesh(magazine, new THREE.PlaneGeometry(.072, .151),
    new THREE.MeshBasicMaterial({ map: label, transparent: true, depthWrite: false }),
    0, -.0595, .0525);

  function setRounds(count) {
    brass.forEach((visibleBrass, i) => { visibleBrass.visible = count >= holes[i]; });
  }
  setRounds(CAPACITY);
  return { magazine, setRounds };
}

export function createWeaponModel(camera, hands = true) {
  const root = new THREE.Group();
  camera.add(root);
  const slide = new THREE.Group();
  root.add(slide);
  const shell = weaponMaterial('slide'), steel = weaponMaterial('steel');
  const edge = weaponMaterial('edge'), polymer = weaponMaterial('polymer');
  const rubber = weaponMaterial('rubber'), glove = weaponMaterial('glove'), pad = weaponMaterial('pad');

  panel(slide, shell, .129, .103, .421, .016, 0, .033, -.123);
  panel(slide, edge, .095, .016, .347, .005, 0, .084, -.091);
  panel(root, polymer, .124, .069, .375, .013, 0, -.052, -.072);
  panel(root, rubber, .098, .026, .149, .006, 0, -.086, -.268);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const cut = panel(slide, rubber, .0038, .040, .0077, .0015,
        side * .065, .026, -.010 + i * .0115);
      cut.rotation.x = -.18;
    }
    panel(root, edge, .011, .023, .053, .003, side * .065, -.042, .04);
    panel(slide, shell, .027, .026, .035, .004, side * .037, .099, .067);
  }
  panel(slide, shell, .024, .029, .034, .004, 0, .093, -.306);
  panel(slide, new THREE.MeshBasicMaterial({ color: 0xbaccc2 }), .012, .006, .005, .0016, 0, .103, -.287);
  panel(slide, steel, .005, .044, .101, .002, .066, .034, -.142);
  panel(slide, rubber, .005, .023, .073, .002, .070, .037, -.149);
  panel(root, polymer, .102, .201, .120, .015, 0, -.152, .034).rotation.x = -.29;
  for (const side of [-1, 1]) {
    const gripPlate = panel(root, rubber, .009, .137, .087, .003, side * .054, -.161, .036);
    gripPlate.rotation.x = -.29;
    for (let j = 0; j < 5; j++) {
      const groove = panel(root, edge, .004, .004, .053, .0013, side * .060, -.112 - .018 * j, .033 + .005 * j);
      groove.rotation.x = -.18;
    }
  }
  for (let i = 0; i < 6; i++) {
    panel(root, rubber, .081, .005, .009, .002, 0, -.11 - i * .016, -.030 + i * .004);
  }
  panel(root, edge, .102, .022, .125, .006, 0, -.245, .059).rotation.x = -.29;
  insetText(slide, 'NW / 12', .006, -.236);

  const cap = addMesh(slide, new THREE.CylinderGeometry(.040, .043, .075, 24), shell, 0, .027, -.337);
  cap.rotation.x = -Math.PI / 2;
  const seal = addMesh(slide, new THREE.CircleGeometry(.027, 24), rubber, 0, .027, -.3755);
  seal.rotation.y = Math.PI;
  const rim = addMesh(slide, new THREE.RingGeometry(.027, .032, 24), steel, 0, .027, -.376);
  rim.rotation.y = Math.PI;

  const { magazine, setRounds } = createMagazineProp();
  magazine.position.set(0, -.118, -.118);
  root.add(magazine);
  const originalGeometry = [...root.children];

  const supportHand = new THREE.Group();
  supportHand.position.set(-.059, -.095, .020);
  supportHand.rotation.z = -.22;
  supportHand.visible = false;
  if (hands) {
    const palm = new THREE.SphereGeometry(1, 16, 12);
    function shape(group, material, position, scale) {
      const mesh = addMesh(group, palm, material, ...position);
      mesh.scale.set(...scale);
      return mesh;
    }
    function finger(group, radius, points) {
      const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
      addMesh(group, new THREE.TubeGeometry(curve, 12, radius, 8, false), glove, 0, 0, 0);
      shape(group, glove, points.at(-1), [radius, radius, radius]);
    }
    function sleeve(group, wrist, forearm, width) {
      const start = new THREE.Vector3(...wrist);
      const end = new THREE.Vector3(...forearm);
      const axis = end.clone().sub(start);
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(width, width * 1.21, axis.length(), 14), pad);
      mesh.position.copy(start).lerp(end, .5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), axis.normalize());
      group.add(mesh);
    }
    shape(root, glove, [.008, -.183, .069], [.059, .078, .058]).rotation.x = -.33;
    sleeve(root, [.012, -.207, .106], [.170, -.355, .447], .044);
    for (let i = 0; i < 3; i++) {
      const y = -.142 - i * .023;
      finger(root, .014 - i * .0015, [
        [.044, y, .058], [.048, y - .004, .012], [.024, y - .008, -.006], [-.008, y - .01, -.004],
      ]);
    }
    finger(root, .016, [[-.039, -.182, .086], [-.049, -.154, .045], [-.047, -.126, .029]]);

    shape(supportHand, glove, [-.018, -.009, .008], [.034, .044, .023]).rotation.z = -.25;
    sleeve(supportHand, [-.029, -.032, .020], [-.111, -.203, .314], .032);
    for (let i = 0; i < 3; i++) {
      const y = .012 - i * .016;
      finger(supportHand, .009 - i * .0008, [
        [-.028, y, .012], [-.014, y - .002, -.024], [.010, y - .007, -.035], [.029, y - .012, -.026],
      ]);
    }
    finger(supportHand, .012, [[.008, -.022, .018], [.031, -.003, .004], [.030, .016, -.006]]);
    magazine.add(supportHand);
  }

  const flash = new THREE.PointLight(0xffaa55, 0, 3);
  flash.position.set(0, .012, -.44);
  root.add(flash);
  const casePort = new THREE.Object3D();
  casePort.position.set(.077, .037, -.149);
  slide.add(casePort);
  const art = installFieldPistol(root, originalGeometry, supportHand);
  function updateRounds(count) { setRounds(count); art.setRounds(count); }
  return { root, magazine, setRounds: updateRounds, flash, supportHand, slide, casePort, art };
}
