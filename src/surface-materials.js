import * as T from 'three';

const mat = (c, r = 0.8, m = 0) =>
  new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
function texture(renderer, kind) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  const base =
    kind === 'wall' ? '#b4a16c' : kind === 'floor' ? '#71654b' : '#b7b5a6';
  x.fillStyle = base;
  x.fillRect(0, 0, 512, 512);
  let seed = 821;
  const rnd = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 900; i++) {
    let u = rnd() * 512,
      v = rnd() * 512,
      r = 8 + rnd() * 70;
    let g = x.createRadialGradient(u, v, 0, u, v, r);
    g.addColorStop(0, `rgba(45,34,17,${rnd() * 0.045})`);
    g.addColorStop(1, 'rgba(45,34,17,0)');
    x.fillStyle = g;
    x.fillRect(u - r, v - r, r * 2, r * 2);
  }
  for (let i = 0; i < 120000; i++) {
    let a = rnd();
    x.fillStyle = `rgba(${a > 0.5 ? '240,231,200' : '35,28,18'},${rnd() * (kind === 'floor' ? 0.34 : 0.12)})`;
    x.fillRect(
      rnd() * 512,
      rnd() * 512,
      kind === 'floor' ? 1.5 : 1,
      kind === 'floor' ? 2.5 : 1.5,
    );
  }
  if (kind === 'wall') {
    for (let i = 0; i < 512; i += 64) {
      x.fillStyle = '#6a593820';
      x.fillRect(i, 0, 2, 512);
      for (let j = 0; j < 512; j += 64) {
        x.strokeStyle = '#685a332c';
        x.lineWidth = 1.2;
        for (let k of [-1, 1]) {
          x.beginPath();
          x.moveTo(i + 32, j + 60);
          x.bezierCurveTo(
            i + 32 + k * 25,
            j + 45,
            i + 32 + k * 24,
            j + 20,
            i + 32,
            j + 4,
          );
          x.stroke();
        }
        x.fillStyle = '#e4d6a52a';
        x.fillRect(i + 31, j + 5, 2, 53);
      }
    }
  }
  if (kind === 'ceiling') {
    x.strokeStyle = '#56564b';
    x.lineWidth = 5;
    x.strokeRect(0, 0, 512, 512);
    x.strokeStyle = '#d2cfc0';
    x.lineWidth = 2;
    x.strokeRect(5, 5, 502, 502);
  }
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}
function material(renderer, kind, repeatX, repeatY) {
  let map = texture(renderer, kind);
  map.repeat.set(repeatX, repeatY);
  let bump = map.clone();
  bump.colorSpace = T.NoColorSpace;
  const roughnessMap = map.clone();
  roughnessMap.colorSpace = T.NoColorSpace;
  return new T.MeshStandardMaterial({
    map,
    bumpMap: bump,
    bumpScale: kind === 'floor' ? 0.008 : 0.003,
    roughnessMap,
    roughness: 1,
    metalness: 0,
  });
}
export function createSurfaceMaterials(renderer) {
  return {
    wall: material(renderer, 'wall', 2, 1),
    floor: material(renderer, 'floor', 24, 24),
    ceil: material(renderer, 'ceiling', 40, 40),
  };
}

export { mat };
