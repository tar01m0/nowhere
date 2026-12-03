import * as THREE from 'three';

let reflections;
const surfaces = new Map();

function studioReflections() {
  if (reflections) return reflections;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createLinearGradient(0, 0, 0, 128);
  gradient.addColorStop(0, '#b2b9ba');
  gradient.addColorStop(.48, '#474c50');
  gradient.addColorStop(.62, '#33342f');
  gradient.addColorStop(1, '#181b1c');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#e5e7dc';
  ctx.fillRect(22, 24, 47, 14);
  ctx.fillStyle = '#aebfcb';
  ctx.fillRect(139, 32, 31, 11);
  reflections = new THREE.CanvasTexture(canvas);
  reflections.colorSpace = THREE.SRGBColorSpace;
  reflections.mapping = THREE.EquirectangularReflectionMapping;
  return reflections;
}

function microSurface(stretched) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(128, 128);
  let seed = 6493;
  for (let y = 0; y < 128; y++) {
    const row = stretched ? Math.sin(y * 2.33) * 11 : 0;
    for (let x = 0; x < 128; x++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const grain = (seed >>> 26) - 31;
      const shade = 179 + row + grain * (stretched ? .35 : .86);
      const i = (y * 128 + x) * 4;
      pixels.data.set([shade, shade, shade, 255], i);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 5);
  return map;
}

export function weaponMaterial(name) {
  if (surfaces.has(name)) return surfaces.get(name);
  const attributes = {
    slide: [0x42484a, .38, .67, true],
    steel: [0x727b7e, .33, .77, true],
    edge: [0x505758, .48, .55, true],
    polymer: [0x252b2e, .79, .06, false],
    rubber: [0x171c1f, .88, .02, false],
    glove: [0x252827, .94, .02, false],
    pad: [0x212a25, .89, .02, false],
    brass: [0xbb8c4e, .37, .83, true],
    copper: [0x956044, .44, .64, true],
    soot: [0x24211d, .82, .04, false],
  };
  const [color, roughness, metalness, brushed] = attributes[name];
  const texture = microSurface(brushed);
  const material = new THREE.MeshStandardMaterial({
    color, roughness, metalness,
    roughnessMap: texture,
    bumpMap: texture,
    bumpScale: brushed ? .00018 : .00032,
    envMap: studioReflections(),
    envMapIntensity: brushed ? .65 : .26,
  });
  surfaces.set(name, material);
  return material;
}
