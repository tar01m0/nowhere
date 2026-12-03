import * as THREE from 'three';

const WIDTH = 6;
export const bounds = { left: -WIDTH, right: WIDTH, front: 8.5, back: -16.4 };
export const start = new THREE.Vector3(-1.53, 1.61, 6.55);
export const phone = new THREE.Vector3(2.55, 1.34, -12.83);
export const thresholds = [
  { z: 2.8, center: -.72, width: 3.15 },
  { z: -3.15, center: .63, width: 3.18 },
  { z: -9.18, center: -.38, width: 3.04 },
];
export const figureStart = new THREE.Vector3(.46, 0, -11.9);
const HEIGHT = 2.67;
const WALL_DEPTH = .23;
const materialsRoot = (import.meta.env?.BASE_URL ?? './public/') + 'still-line/';

function makeCarpet() {
  const surface = document.createElement('canvas');
  surface.width = surface.height = 256;
  const c = surface.getContext('2d');
  c.fillStyle = '#68604a';
  c.fillRect(0, 0, 256, 256);
  let seed = 421;
  for (let i = 0; i < 33000; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    c.fillStyle = seed & 0x100000 ? '#c3b09026' : '#302d222f';
    c.fillRect(seed & 255, (seed >>> 9) & 255, 1.05, 1 + (seed >>> 30));
  }
  for (const x of [0, 128]) for (const y of [0, 128]) {
    c.strokeStyle = '#302a2025';
    c.strokeRect(x + 1, y + 1, 127, 127);
  }
  const texture = new THREE.CanvasTexture(surface);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function makeCeiling() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#9f9b85';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 260; i++) {
    const x = (i * 53) % 127, y = (i * 79 + Math.floor(i / 3) * 31) % 127;
    ctx.fillStyle = '#736e598a';
    ctx.fillRect(x, y, 1, 1);
  }
  ctx.strokeStyle = '#585544';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 126, 126);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function scaledBox(w, h, d, tile = 1.25) {
  const geometry = new THREE.BoxGeometry(w, h, d);
  const uv = geometry.getAttribute('uv');
  const sides = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let side = 0; side < sides.length; side++) {
    const [x, y] = sides[side];
    for (let i = side * 4; i < side * 4 + 4; i++) uv.setXY(i, uv.getX(i) * x / tile, uv.getY(i) * y / tile);
  }
  return geometry;
}

export async function createScene(renderer) {
  const scene = new THREE.Scene();
  const color = new THREE.Color(0x201c13);
  scene.background = color;
  scene.fog = new THREE.FogExp2(color, .040);
  const bounds2D = [];
  const loader = new THREE.TextureLoader();
  const [wallColor, wallNormal, patina] = await Promise.all([
    loader.loadAsync(materialsRoot + 'wall-color.jpg'),
    loader.loadAsync(materialsRoot + 'wall-normal.jpg'),
    loader.loadAsync((import.meta.env?.BASE_URL ?? './public/') + 'materials/night-relay/plaster-color.jpg'),
  ]);
  const paper = document.createElement('canvas');
  paper.width = paper.height = 1024;
  const brush = paper.getContext('2d');
  brush.drawImage(wallColor.image, 0, 0, 1024, 1024);
  brush.globalCompositeOperation = 'multiply';
  brush.globalAlpha = .26;
  brush.drawImage(patina.image, 0, 0, 1024, 1024);
  brush.globalCompositeOperation = 'source-over';
  brush.globalAlpha = 1;
  for (const x of [19, 512]) {
    brush.fillStyle = '#4b403445';
    brush.fillRect(x, 0, 1, 1024);
    brush.fillStyle = '#ead8b332';
    brush.fillRect(x + 1, 0, 1, 1024);
  }
  const paperMap = new THREE.CanvasTexture(paper);
  paperMap.colorSpace = THREE.SRGBColorSpace;
  for (const map of [paperMap, wallNormal]) {
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  }
  wallColor.dispose();
  patina.dispose();
  const carpetMap = makeCarpet();
  const carpetBump = carpetMap.clone();
  carpetBump.colorSpace = THREE.NoColorSpace;
  const solid = (color, roughness = .8, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
  const wall = new THREE.MeshStandardMaterial({
    color: 0xc4b59b, map: paperMap, normalMap: wallNormal, normalScale: new THREE.Vector2(.38, .38), roughness: .97,
  });
  const carpet = new THREE.MeshStandardMaterial({ color: 0xb1a486, map: carpetMap, bumpMap: carpetBump, bumpScale: .012, roughness: 1 });
  const ceiling = new THREE.MeshStandardMaterial({ map: makeCeiling(), color: 0x9f9980, roughness: .95 });
  const brown = solid(0x514638, .89);
  const metal = solid(0x474640, .71, .18);
  const bakelite = solid(0x242923, .58);
  const blocked = (x, z, w, d) => bounds2D.push({ x, z, w, d });

  function box(w, h, d, x, y, z, material, tile = 1.25) {
    const mesh = new THREE.Mesh(scaledBox(w, h, d, tile), material);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }

  const length = bounds.front - bounds.back;
  const midZ = (bounds.front + bounds.back) / 2;
  box(WIDTH * 2, .12, length, 0, -.06, midZ, carpet, 1.26);
  box(WIDTH * 2, .14, length, 0, HEIGHT + .07, midZ, ceiling, .62);
  function partition(w, d, x, z) {
    box(w, HEIGHT, d, x, HEIGHT / 2, z, wall, 3.3);
    box(w + .016, .088, d + .018, x, .044, z, brown);
    blocked(x, z, w, d);
  }

  for (const side of [-1, 1]) partition(WALL_DEPTH, length, side * WIDTH, midZ);
  partition(WIDTH * 2, WALL_DEPTH, 0, bounds.back);
  partition(WIDTH * 2, WALL_DEPTH, 0, bounds.front);
  for (const opening of thresholds) {
    const begin = opening.center - opening.width / 2;
    const end = opening.center + opening.width / 2;
    partition(WIDTH + begin, WALL_DEPTH, (begin - WIDTH) / 2, opening.z);
    partition(WIDTH - end, WALL_DEPTH, (end + WIDTH) / 2, opening.z);
    box(opening.width, .30, WALL_DEPTH, opening.center, HEIGHT - .15, opening.z, wall, 3.3);
  }
  partition(.57, .82, 2.45, -6.90);
  partition(.65, .58, -2.6, -1.5);
  partition(.40, 2.38, 3.46, -12.09);
  box(1.50, .066, .63, -3.40, .72, -6.8, brown);
  for (const x of [-4.02, -2.78]) {
    for (const z of [-7.04, -6.57]) box(.047, .72, .047, x, .36, z, metal);
  }
  blocked(-3.4, -6.8, 1.5, .63);

  // The same fixtures repeat. Power and occlusion supply the visual landmarks.
  scene.add(new THREE.HemisphereLight(0xf2e4bb, 0x625340, .36));
  const bright = new THREE.MeshBasicMaterial({ color: 0xf3ead2 });
  const dim = new THREE.MeshBasicMaterial({ color: 0x36352d });
  for (const light of [
    [-.70, 4.28, 16.6], [-.47, .14, 9.8], [.81, -4.6, 6.4],
    [-.52, -8.4, 0], [1.39, -12.75, 9], [-2.42, -14.75, 0],
  ]) {
    const [x, z, power] = light;
    box(1.29, .069, .36, x, 2.58, z, metal);
    box(1.15, .018, .292, x, 2.535, z, power ? bright : dim);
    if (power) {
      const pool = new THREE.PointLight(0xffe8bf, power, 7.35, 2);
      pool.position.set(x, 2.48, z);
      scene.add(pool);
    }
  }
  const falloff = new THREE.SpotLight(0xebddb8, 12, 9, .81, .67, 2);
  falloff.position.set(.52, 2.49, -11.92);
  falloff.target.position.set(-.53, .8, -11.2);
  scene.add(falloff, falloff.target);

  blocked(phone.x, phone.z - .045, .56, .27);
  box(.56, 1.8, .105, phone.x, .92, phone.z -.10, metal);
  box(.42, .58, .19, phone.x, phone.y, phone.z, bakelite);
  const receiver = new THREE.Group();
  receiver.position.set(phone.x - .133, phone.y + .025, phone.z + .125);
  receiver.name = 'still-line-receiver';
  scene.add(receiver);
  function receiverPiece(w, h, d, x, y, z, material) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    receiver.add(mesh);
  }
  receiverPiece(.054, .20, .07, 0, 0, 0, metal);
  for (const y of [phone.y -.071, phone.y + .115]) {
    receiverPiece(.086, .058, .095, -.004, y - phone.y - .025, .014, bakelite);
  }
  const face = solid(0x5b6051, .56, .24);
  box(.237, .354, .023, phone.x + .061, phone.y, phone.z + .103, face);
  const signal = new THREE.MeshBasicMaterial({ color: 0x8f9056 });
  box(.117, .035, .009, phone.x + .064, phone.y + .116, phone.z + .121, signal);
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 3; i++) box(.028, .020, .014, phone.x + .030 + i*.035, phone.y + .039 - row*.031, phone.z + .121, metal);
  }

  function canStand(x, z, margin = .26) {
    return x > bounds.left + margin && x < bounds.right - margin &&
      z > bounds.back + margin && z < bounds.front - margin &&
      !bounds2D.some(w => Math.abs(x - w.x) < w.w / 2 + margin && Math.abs(z - w.z) < w.d / 2 + margin);
  }

  function canSee(a, b) {
    const distance = Math.hypot(a.x - b.x, a.z - b.z);
    const intervals = Math.ceil(distance / .1);
    for (let i = 1; i < intervals; i++) {
      if (!canStand(THREE.MathUtils.lerp(a.x, b.x, i / intervals), THREE.MathUtils.lerp(a.z, b.z, i / intervals), .025)) return false;
    }
    return true;
  }

  function liftReceiver(amount) {
    const blend = THREE.MathUtils.smoothstep(amount, 0, 1);
    receiver.position.set(phone.x - .133 + blend * .15, phone.y + .025 + blend * .057, phone.z + .125 + blend * .21);
    receiver.rotation.z = -.55 * blend;
  }
  return { scene, canStand, canSee, signal, liftReceiver };
}
