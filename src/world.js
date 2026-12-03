import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { scene } from './core.js';
import { createPayphone } from './payphone.js';
import { CELL, areas, cellAt, cellKey, worldX, worldZ } from './stage-layout.js';
import { floors, wallsByArea, buildMaterials as m } from './stage-surfaces.js';
import { makeExpedition } from './expedition-layout.js';

export const walls = [];
const seedValue = new URL(location.href).searchParams.get('seed');
export const seed = seedValue && /^\d{1,10}$/.test(seedValue)
  ? Number(seedValue) >>> 0 : crypto.getRandomValues(new Uint32Array(1))[0];
export const runMap = makeExpedition(seed);
const layout = runMap.cells;
const half = CELL / 2;
export const worldLocation = ({ x, z }) => new THREE.Vector3(worldX(x), 0, worldZ(z));
export const playerStart = worldLocation(runMap.player);
export const phonePosition = worldLocation(runMap.phone);
export const phoneAccess = phonePosition.clone().add(new THREE.Vector3(0, 0, .57));
export const coverStations = runMap.cover.map(item => ({
  ...item, x: worldX(item.x), z: worldZ(item.z),
}));
const batches = new Map();

function handBox(w, h, d, x, y, z, material, parent = scene) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
export { handBox as box };

function architecture(w, h, d, x, y, z, material) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const uv = geo.getAttribute('uv');
  geo.translate(x, y, z);
  const positions = geo.getAttribute('position');
  const normals = geo.getAttribute('normal');
  for (let i = 0; i < positions.count; i++) {
    const nx = normals.getX(i), nz = normals.getZ(i);
    // Project vertical faces in world space so a post and adjacent wall share their texture.
    if (nx || nz) {
      uv.setXY(i, (nz * positions.getX(i) - nx * positions.getZ(i)) / CELL, positions.getY(i) / CELL);
    } else {
      uv.setXY(i, uv.getX(i) * w / CELL, uv.getY(i) * d / CELL);
    }
  }
  if (!batches.has(material)) batches.set(material, []);
  batches.get(material).push(geo);
}

const wallWidth = .15;
const trimWidth = wallWidth + .023;
const junctions = new Map();

function wallSegment(x, z, alongZ, bottom, top, material, band) {
  const span = CELL - wallWidth;
  architecture(alongZ ? wallWidth : span, top - bottom, alongZ ? span : wallWidth,
    x, (bottom + top) / 2, z, material);
  if (bottom === 0) {
    walls.push({ x, z, w: alongZ ? wallWidth : CELL + wallWidth, d: alongZ ? CELL + wallWidth : wallWidth });
    const trimSpan = CELL - trimWidth;
    architecture(alongZ ? trimWidth : trimSpan, .09, alongZ ? trimSpan : trimWidth, x, .045, z, m.rubber);
    if (band) {
      const bandWidth = wallWidth + .02;
      const bandSpan = CELL - bandWidth;
      architecture(alongZ ? bandWidth : bandSpan, .15, alongZ ? bandSpan : bandWidth, x, 1.05, z, band);
    }
  }
  for (const end of [-half, half]) {
    const px = x + (alongZ ? 0 : end), pz = z + (alongZ ? end : 0);
    const key = cellKey(Math.round(px * 2 / CELL), Math.round(pz * 2 / CELL));
    if (!junctions.has(key)) junctions.set(key, { x: px, z: pz, segments: [] });
    junctions.get(key).segments.push({ bottom, top, material, band });
  }
}

for (const cell of layout.values()) {
  const { height, floor, wall, ceiling } = areas[cell.area];
  const x = worldX(cell.x), z = worldZ(cell.z);
  architecture(CELL, .12, CELL, x, -.06, z, floors[floor]);
  architecture(CELL, .13, CELL, x, height + .065, z, m[ceiling]);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const neighbor = layout.get(cellKey(cell.x + dx, cell.z + dz));
    const bx = x + dx * half, bz = z + dz * half;
    if (!neighbor) {
      const band = cell.area === 'hall' ? m.enamel : cell.area === 'service' ? m.stripe : null;
      wallSegment(bx, bz, Boolean(dx), 0, height, wallsByArea[wall], band);
    } else {
      const lower = areas[neighbor.area].height;
      if (height > lower) wallSegment(bx, bz, Boolean(dx), lower, height, wallsByArea[wall]);
    }
  }
}

// Adjacent walls meet at one shared post, so no two textured faces lie on the same plane.
for (const { x, z, segments } of junctions.values()) {
  const levels = [...new Set(segments.flatMap(({ bottom, top }) => [bottom, top]))].sort((a, b) => a - b);
  for (let i = 1; i < levels.length; i++) {
    const low = levels[i - 1], high = levels[i];
    const segment = segments.find(({ bottom, top }) => bottom <= low && top >= high);
    if (segment) architecture(wallWidth, high - low, wallWidth, x, (low + high) / 2, z, segment.material);
  }
  if (segments.some(({ bottom }) => bottom === 0)) architecture(trimWidth, .09, trimWidth, x, .045, z, m.rubber);
  const band = segments.find(segment => segment.band)?.band;
  if (band) architecture(wallWidth + .02, .15, wallWidth + .02, x, 1.05, z, band);
}

function structure(w, h, d, column, row, material, bottom = 0, block = true) {
  const x = worldX(column), z = worldZ(row);
  architecture(w, h, d, x, bottom + h / 2, z, material);
  if (block) walls.push({ x, z, w, d });
}
for (const item of runMap.cover) {
  const material = item.room % 3 ? m.enamel : m.steel;
  structure(item.w, item.h, item.d, item.x, item.z, material);
  structure(item.w + .04, .073, item.d + .045, item.x, item.z, m.rail, item.h - .064, false);
  for (const height of [.28, .60, .92]) {
    structure(item.w * .47, .036, .022, item.x, item.z + (item.d * .5 + .014) / CELL, m.rail, height, false);
  }
}
const booth = runMap.phone;
architecture(1.44, .066, 1.74, worldX(booth.x), .035, worldZ(booth.z + .44), m.rubber);

for (const [material, pieces] of batches) {
  const geometry = mergeGeometries(pieces);
  for (const piece of pieces) piece.dispose();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  mesh.castShadow = !Object.values(floors).includes(material);
  scene.add(mesh);
}
batches.clear();

const payphone = createPayphone(phonePosition, handBox);
scene.add(payphone.receiver, payphone.cable, payphone.point);
walls.push({ x: phonePosition.x, z: phonePosition.z + .12, w: .65, d: .34 });
export function liftReceiver() {
  payphone.receiver.position.x += .18;
  payphone.receiver.position.z += .16;
  payphone.receiver.rotation.z = -.44;
}

function sign(column, row, y, width, title, subtitle, accent, yaw = 0) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 224;
  const g = canvas.getContext('2d');
  g.fillStyle = '#202624';
  g.fillRect(0, 0, 768, 224);
  g.fillStyle = accent;
  g.fillRect(0, 0, 22, 224);
  g.fillStyle = '#f0ead9';
  g.font = 'bold 78px sans-serif';
  g.fillText(title, 56, 105);
  g.fillStyle = accent;
  g.font = 'bold 43px monospace';
  g.fillText(subtitle, 57, 166);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, width * 224 / 768),
    new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  mesh.position.set(worldX(column), y, worldZ(row));
  mesh.rotation.y = yaw;
  scene.add(mesh);
}
sign(booth.x, booth.z + .05, 2.53, 1.45, '公衆電話', 'LINE 04', '#a0c9a7');
for (const room of runMap.rooms) {
  if (room.id === runMap.exitRoom) continue;
  const next = room.distance > 4 && room.id % 3 === 0;
  if (next || room.id === runMap.startRoom) {
    const side = room.id === runMap.startRoom ? '-S' : '-R';
    sign(room.x - .83, room.z - .67, 2.15, 1.10, String(room.id + 1).padStart(2, '0') + side,
      'SERVICE  /  LEVEL 0', '#c5b48a');
  }
}

export function walkable(x, z, radius = .28) {
  return layout.has(cellAt(x, z)) && !walls.some(wall =>
    Math.abs(x - wall.x) < wall.w / 2 + radius && Math.abs(z - wall.z) < wall.d / 2 + radius);
}

export function zoneAt(x, z) {
  return layout.get(cellAt(x, z))?.area ?? 'passage';
}
