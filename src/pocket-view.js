import * as THREE from 'three';
import { CAPACITY } from './weapon-state.js';
import { createMagazineProp } from './weapon-model.js';

const COLORS = {
  lining: 0x41483d, fabric: 0x282c25, thread: 0x787a65,
  holder: 0x191e1b, steel: 0x545a58, cap: 0x272c2d,
  window: 0x272f2c, rounds: 0xbc9b5d, pouch: 0x8e7260, tape: 0xb8ad93, label: 0x4d2e28,
};

export function createPocketView(camera) {
  const root = new THREE.Group();
  root.name = 'inner-pocket';
  root.position.set(0, -.10, -.69);
  root.rotation.x = -.19;
  root.visible = false;
  camera.add(root);
  const materials = Object.fromEntries(Object.entries(COLORS).map(([name, color]) =>
    [name, new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false })]));

  function piece(parent, material, w, h, d, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), materials[material]);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function tag(text, width, x, y) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#9b9c84';
    ctx.fillRect(0, 0, 256, 64);
    ctx.strokeStyle = '#686a59';
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(7, 7, 242, 50);
    ctx.fillStyle = '#18201b';
    ctx.font = 'bold 29px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 33);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, .043), new THREE.MeshBasicMaterial({ map, fog: false, toneMapped: false }));
    mesh.position.set(x, y, .056);
    root.add(mesh);
  }

  piece(root, 'lining', .82, .55, .055, 0, 0, 0);
  for (const side of [-1, 1]) {
    const edge = piece(root, 'fabric', .11, .55, .041, side * .39, 0, .041);
    edge.rotation.z = side * -.1;
    piece(root, 'thread', .007, .49, .01, side * .337, 0, .067).rotation.z = side * -.1;
  }
  piece(root, 'fabric', .71, .16, .023, 0, -.115, .025);
  tag(CAPACITY + ' RND / MAG', .19, -.179, .169);
  tag('FIRST AID', .16, .236, .169);

  const magazines = Array.from({ length: 6 }, (_, index) => {
    const x = -.292 + (index % 3) * .098, y = .039 - Math.floor(index / 3) * .163;
    piece(root, 'holder', .077, .119, .016, x, y, .04);
    const { magazine: object, setRounds } = createMagazineProp();
    object.position.set(x, y + .045, .087);
    object.scale.setScalar(.66);
    root.add(object);
    piece(root, 'thread', .079, .006, .009, x, y - .063, .057);
    return { object, setRounds };
  });

  const aid = Array.from({ length: 3 }, (_, index) => {
    const y = .066 - index * .081, x = .221;
    piece(root, 'holder', .22, .067, .016, x, y, .041);
    const object = new THREE.Group();
    object.position.set(x, y, .061);
    root.add(object);
    piece(object, 'pouch', .185, .059, .026, 0, 0, 0);
    piece(object, 'tape', .051, .049, .007, .033, 0, .018);
    piece(object, 'label', .025, .007, .006, .033, 0, .022);
    piece(object, 'label', .007, .025, .006, .033, 0, .024);
    return object;
  });

  const telephoneCard = new THREE.Group();
  telephoneCard.position.set(.214, -.228, .058);
  root.add(telephoneCard);
  piece(root, 'holder', .186, .045, .011, .214, -.228, .041);
  piece(telephoneCard, 'tape', .168, .038, .018, 0, 0, 0);
  piece(telephoneCard, 'lining', .132, .008, .008, 0, .008, .014);

  function show(reserve, medical, hasCard) {
    root.visible = true;
    telephoneCard.visible = hasCard;
    root.scale.setScalar(Math.min(1, camera.aspect / 1.2));
    magazines.forEach(({ object, setRounds }, index) => {
      object.visible = index < reserve.length;
      setRounds(reserve[index] ?? 0);
    });
    aid.forEach((object, index) => { object.visible = index < medical; });
  }

  function hide() { root.visible = false; }
  return { show, hide };
}
