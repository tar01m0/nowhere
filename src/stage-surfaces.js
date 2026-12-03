import * as THREE from 'three';
import { renderer } from './core.js';

const loader = new THREE.TextureLoader();
const root = import.meta.env?.BASE_URL ?? './public/';
const maps = new Map();

function load(key, channel, colorSpace) {
  const name = key + '-' + channel;
  if (!maps.has(name)) {
    const texture = loader.load(root + 'materials/night-relay/' + name + '.jpg');
    texture.colorSpace = colorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    maps.set(name, texture);
  }
  return maps.get(name);
}

function scanned(key, color, roughness, normalStrength, metalness = 0) {
  return new THREE.MeshStandardMaterial({
    color, roughness, metalness,
    map: load(key, 'color', THREE.SRGBColorSpace),
    normalMap: load(key, 'normal', THREE.NoColorSpace),
    roughnessMap: load(key, 'roughness', THREE.NoColorSpace),
    normalScale: new THREE.Vector2(normalStrength, normalStrength),
  });
}

function sealTile() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d');
  g.fillStyle = '#7f8171';
  g.fillRect(0, 0, 256, 256);
  let seed = 23;
  for (let i = 0; i < 21000; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const x = seed & 255, y = (seed >>> 8) & 255;
    g.fillStyle = seed & 0x10000 ? '#c7c6a22b' : '#353a372f';
    g.fillRect(x, y, 1 + (seed >>> 30), 1);
  }
  for (let i = 0; i < 256; i += 64) {
    g.fillStyle = '#343936';
    g.fillRect(i, 0, 2, 256);
    g.fillRect(0, i, 256, 2);
    g.fillStyle = '#9b9b8070';
    g.fillRect(i + 2, 0, 1, 256);
    g.fillRect(0, i + 2, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

const tile = sealTile();
export const floors = {
  lobby: new THREE.MeshStandardMaterial({ map: tile, color: 0xbcb296, roughness: .68 }),
  hall: scanned('floor', 0x9a9b91, .81, .58),
  service: scanned('floor', 0x809498, .51, .5),
  exchange: new THREE.MeshStandardMaterial({ map: tile, color: 0xa0b3a8, roughness: .51 }),
};
export const wallsByArea = {
  lobby: scanned('plaster', 0xd0bd98, .92, .58),
  hall: scanned('plaster', 0x9fa99c, .86, .66),
  service: scanned('plaster', 0x7c989c, .84, .67),
  exchange: scanned('plaster', 0x84938a, .81, .56),
};
export const buildMaterials = {
  ceiling: scanned('plaster', 0x888a77, .94, .22),
  darkCeiling: scanned('plaster', 0x536260, .93, .33),
  steel: scanned('metal', 0x6d7c7c, .72, .38, .23),
  rail: new THREE.MeshStandardMaterial({ color: 0x30383a, roughness: .69, metalness: .37 }),
  enamel: new THREE.MeshStandardMaterial({ color: 0x596e68, roughness: .48, metalness: .25 }),
  paint: new THREE.MeshStandardMaterial({ color: 0x8a6731, roughness: .76 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x252a2a, roughness: .94 }),
  stripe: new THREE.MeshStandardMaterial({ color: 0x5b3531, roughness: .88 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x76604d, roughness: .7 }),
};

buildMaterials.ceiling.roughnessMap = null;
buildMaterials.darkCeiling.roughnessMap = null;
