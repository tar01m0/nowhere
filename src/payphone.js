import * as THREE from 'three';

export function createPayphone(position, box) {
  const cabinet = new THREE.MeshStandardMaterial({ color: 0x44685a, metalness: .24, roughness: .66 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x858881, metalness: .37, roughness: .57 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x222724, roughness: .73 });
  const pale = new THREE.MeshStandardMaterial({ color: 0xa4a58b, roughness: .68 });
  const glow = new THREE.MeshStandardMaterial({ color: 0x9ac79b, emissive: 0x487758, emissiveIntensity: .6 });
  const { x, z } = position;
  box(.65, 2.15, .11, x, 1.08, z, dark);
  box(.45, .76, .24, x, 1.44, z + .16, cabinet);
  box(.32, .59, .035, x + .042, 1.449, z + .292, metal);
  box(.19, .085, .022, x + .068, 1.667, z + .317, glow);
  box(.105, .012, .025, x + .101, 1.335, z + .326, dark);

  for (let y = 0; y < 3; y++) {
    for (let col = 0; col < 3; col++) {
      box(.039, .03, .019, x + .022 + col * .051, 1.562 - y * .046, z + .319, pale);
    }
  }

  const receiver = new THREE.Group();
  receiver.position.set(x - .151, 1.46, z + .34);
  box(.054, .225, .078, 0, 0, 0, dark, receiver);
  box(.10, .077, .105, 0, .118, .015, dark, receiver);
  box(.105, .079, .107, 0, -.118, .015, dark, receiver);

  const cable = new THREE.Group();
  const wire = [
    new THREE.Vector3(x - .15, 1.34, z + .39), new THREE.Vector3(x - .23, 1.05, z + .39),
    new THREE.Vector3(x - .17, .98, z + .36), new THREE.Vector3(x - .07, 1.01, z + .34),
    new THREE.Vector3(x + .06, 1.18, z + .30),
  ];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 1; i < wire.length; i++) {
    const direction = wire[i].clone().sub(wire[i - 1]);
    const segment = new THREE.Mesh(new THREE.CylinderGeometry(.011, .011, direction.length(), 6), dark);
    segment.position.copy(wire[i]).lerp(wire[i - 1], .5);
    segment.quaternion.setFromUnitVectors(up, direction.normalize());
    cable.add(segment);
  }

  const sign = document.createElement('canvas');
  sign.width = 384;
  sign.height = 128;
  const ctx = sign.getContext('2d');
  ctx.fillStyle = '#31483e';
  ctx.fillRect(0, 0, 384, 128);
  ctx.fillStyle = '#e6f1de';
  ctx.textAlign = 'center';
  ctx.font = 'bold 50px sans-serif';
  ctx.fillText('TELEPHONE', 192, 84);
  const map = new THREE.CanvasTexture(sign);
  map.colorSpace = THREE.SRGBColorSpace;
  box(.65, .21, .075, x, 2.075, z + .096, new THREE.MeshBasicMaterial({ map }));
  const point = new THREE.PointLight(0xa2dcb0, 2.1, 3);
  point.position.set(x, 2.03, z + .43);
  return { receiver, cable, point };
}
